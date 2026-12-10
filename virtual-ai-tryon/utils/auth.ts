/**
 * Authentication utility helpers for managing JWT sessions,
 * user profile storage, and authenticated API request headers.
 */

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin";
  createdAt?: string;
}

export interface AuthResponseData {
  token: string;
  user: AuthUser;
}

// Base backend URL configured via environment variable with local fallback
const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:5000";

// LocalStorage keys used to persist the active login session across refreshes
const TOKEN_STORAGE_KEY = "tryon_auth_token";
const USER_STORAGE_KEY = "tryon_auth_user";
const BOOT_ID_STORAGE_KEY = "tryon_server_boot_id";

// Custom browser event dispatched whenever login, logout, or profile refresh occurs
export const AUTH_UPDATED_EVENT = "tryon:auth-updated";

/**
 * Broadcasts auth state changes so UI components (like Navbar or Wishlist)
 * can immediately react without requiring a full page reload.
 */
function emitAuthUpdate(user: AuthUser | null) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(AUTH_UPDATED_EVENT, { detail: user }));
}

/**
 * Retrieves the saved JWT token from localStorage (returns null on server).
 */
export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_STORAGE_KEY);
}

/**
 * Reads and parses the cached user object from localStorage.
 * Clears corrupted JSON automatically if storage was tampered with.
 */
export function getStoredUser(): AuthUser | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(USER_STORAGE_KEY);
  if (!raw) return null;

  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    window.localStorage.removeItem(USER_STORAGE_KEY);
    return null;
  }
}

/**
 * Saves both the JWT token and user profile to localStorage and notifies listeners.
 */
export function setAuthSession(token: string, user: AuthUser) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  emitAuthUpdate(user);
}

/**
 * Clears the stored session from localStorage and notifies listeners of logout.
 */
export function logoutUser() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  window.localStorage.removeItem(USER_STORAGE_KEY);
  window.localStorage.removeItem(BOOT_ID_STORAGE_KEY);
  emitAuthUpdate(null);
}

/**
 * Checks whether the provided user (or currently stored user) has admin privileges.
 */
export function isAdminUser(user?: AuthUser | null): boolean {
  const target = user ?? getStoredUser();
  return target?.role === "admin";
}

/**
 * Builds request headers including `Authorization: Bearer <token>` when logged in.
 */
export function getAuthHeaders(
  extraHeaders: Record<string, string> = {},
): Record<string, string> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    ...extraHeaders,
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

/**
 * Safely parses JSON responses from the backend API, handling empty or plain-text errors.
 */
async function parseApiJson<T>(res: Response): Promise<{
  success?: boolean;
  message?: string;
  data?: T;
}> {
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return { message: text };
  }
}

/**
 * Fetches the current backend process bootId so sessions can stay alive across
 * page refreshes but reset when the project/server restarts.
 */
export async function fetchServerBootId(): Promise<string | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/health`, {
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = await res.json();
    return typeof data?.bootId === "string" ? data.bootId : null;
  } catch {
    return null;
  }
}

async function persistCurrentBootId() {
  if (typeof window === "undefined") return;
  const bootId = await fetchServerBootId();
  if (bootId) {
    window.localStorage.setItem(BOOT_ID_STORAGE_KEY, bootId);
  }
}

/**
 * Ensures the saved session belongs to the running backend instance.
 * Returns true if the session is valid for the current server boot, or false if cleared.
 */
export async function syncSessionWithServerBoot(): Promise<boolean> {
  if (typeof window === "undefined") return false;

  const token = getAuthToken();
  if (!token) return false;

  const currentBootId = await fetchServerBootId();
  if (!currentBootId) {
    logoutUser();
    return false;
  }

  const savedBootId = window.localStorage.getItem(BOOT_ID_STORAGE_KEY);
  if (!savedBootId || savedBootId !== currentBootId) {
    logoutUser();
    return false;
  }

  window.localStorage.setItem(BOOT_ID_STORAGE_KEY, currentBootId);
  return true;
}

/**
 * Authenticates an existing user via POST /api/auth/login and stores the session.
 */
export async function loginUser(
  email: string,
  password: string,
): Promise<AuthResponseData> {
  const res = await fetch(`${API_BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: email.trim().toLowerCase(),
      password,
    }),
  });

  const payload = await parseApiJson<AuthResponseData>(res);
  if (!res.ok || !payload.data?.token || !payload.data?.user) {
    throw new Error(payload.message || "Unable to sign in.");
  }

  setAuthSession(payload.data.token, payload.data.user);
  await persistCurrentBootId();
  return payload.data;
}

/**
 * Creates a new account via POST /api/auth/register and stores the returned session.
 */
export async function registerUser(
  name: string,
  email: string,
  password: string,
): Promise<AuthResponseData> {
  const res = await fetch(`${API_BASE_URL}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
    }),
  });

  const payload = await parseApiJson<AuthResponseData>(res);
  if (!res.ok || !payload.data?.token || !payload.data?.user) {
    throw new Error(payload.message || "Unable to create account.");
  }

  setAuthSession(payload.data.token, payload.data.user);
  await persistCurrentBootId();
  return payload.data;
}

/**
 * Validates the stored JWT against GET /api/auth/me and refreshes the cached user.
 * Automatically logs out if the backend returns 401 (expired or invalid token).
 */
export async function fetchCurrentUser(): Promise<AuthUser | null> {
  const token = getAuthToken();
  if (!token) return null;

  const res = await fetch(`${API_BASE_URL}/api/auth/me`, {
    method: "GET",
    headers: getAuthHeaders(),
  });

  if (res.status === 401) {
    logoutUser();
    return null;
  }

  const payload = await parseApiJson<{ user: AuthUser }>(res);
  if (!res.ok || !payload.data?.user) {
    return getStoredUser();
  }

  setAuthSession(token, payload.data.user);
  return payload.data.user;
}