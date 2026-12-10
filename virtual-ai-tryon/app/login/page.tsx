"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FiEye, FiEyeOff } from "react-icons/fi";
import {
  AuthUser,
  fetchCurrentUser,
  getStoredUser,
  loginUser,
  logoutUser,
  registerUser,
  syncSessionWithServerBoot,
} from "@/utils/auth";

type AuthMode = "login" | "register";

export default function LoginPage() {
  const router = useRouter();

  // Tracks whether the form is in "Sign In" or "Sign Up" mode
  const [mode, setMode] = useState<AuthMode>("login");

  // Controls whether the password input shows plain text or masked dots
  const [showPassword, setShowPassword] = useState(false);

  // Controlled form input states
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Request status and session state
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeUser, setActiveUser] = useState<AuthUser | null>(null);
  const [redirectTo, setRedirectTo] = useState<string | null>(null);

  /**
   * Clears all controlled input fields and resets password visibility.
   */
  function clearFormFields() {
    setName("");
    setEmail("");
    setPassword("");
    setShowPassword(false);
  }

  // On mount: read optional ?redirect=/path query param, verify server bootId,
  // and keep the user signed in across normal page refreshes.
  useEffect(() => {
    clearFormFields();

    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const nextPath = params.get("redirect");
      // Only allow internal relative redirects to prevent open-redirect issues
      if (nextPath && nextPath.startsWith("/")) {
        setRedirectTo(nextPath);
      }
    }

    let isActive = true;

    async function initSession() {
      const hasValidBootSession = await syncSessionWithServerBoot();
      if (!isActive) return;

      if (!hasValidBootSession) {
        setActiveUser(null);
        return;
      }

      const cached = getStoredUser();
      if (cached) {
        setActiveUser(cached);
      }

      const fresh = await fetchCurrentUser();
      if (!isActive) return;
      setActiveUser(fresh);
    }

    initSession();

    return () => {
      isActive = false;
    };
  }, []);

  /**
   * Determines where to navigate after successful login/registration:
   * respects ?redirect=... if present, otherwise routes admins to /admin and users to /explore.
   */
  function getDestination(user: AuthUser): string {
    if (redirectTo) return redirectTo;
    return user.role === "admin" ? "/admin" : "/";
  }

  /**
   * Handles both Sign In and Create Account form submissions.
   */
  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const authData =
        mode === "login"
          ? await loginUser(email, password)
          : await registerUser(name, email, password);

      clearFormFields();
      setActiveUser(authData.user);
      router.push(getDestination(authData.user));
      router.refresh();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  /**
   * Switches between Sign In and Sign Up tabs while clearing previous error messages.
   */
  function handleSwitchMode(nextMode: AuthMode) {
    setMode(nextMode);
    setErrorMsg(null);
    clearFormFields();
  }

  /**
   * Logs out the currently active user directly from the session banner.
   */
  function handleSignOut() {
    logoutUser();
    setActiveUser(null);
    setErrorMsg(null);
    clearFormFields();
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        {/* Page Heading */}
        <header className="auth-header">
          <p className="auth-eyebrow">Virtual Try-On Account</p>
          <h1 className="auth-title">
            {mode === "login" ? "Welcome back" : "Create your account"}
          </h1>
          <p className="auth-subtitle">
            {mode === "login"
              ? "Sign in to access your saved looks and try-on workflow."
              : "Sign up to save outfits, sync variants, and try on styles."}
          </p>
        </header>

        {/* Active Session Banner (shown if already logged in) */}
        {activeUser && (
          <div className="auth-session-banner">
            <div className="auth-session-info">
              <p className="auth-session-name">
                Signed in as {activeUser.name}
              </p>
              <p className="auth-session-meta">
                {activeUser.email} • {activeUser.role}
              </p>
            </div>
            <div className="auth-session-actions">
              <button
                type="button"
                onClick={() => router.push(getDestination(activeUser))}
                className="auth-btn-continue"
              >
                Continue
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="auth-btn-signout"
              >
                Sign out
              </button>
            </div>
          </div>
        )}

        {/* Mode Switcher: Sign In vs Sign Up */}
        <div className="auth-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "login"}
            onClick={() => handleSwitchMode("login")}
            className={`auth-tab ${mode === "login" ? "active" : ""}`}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "register"}
            onClick={() => handleSwitchMode("register")}
            className={`auth-tab ${mode === "register" ? "active" : ""}`}
          >
            Sign Up
          </button>
        </div>

        {/* Validation / API Error Banner */}
        {errorMsg && (
          <div role="alert" className="auth-error">
            {errorMsg}
          </div>
        )}

        {/* Authentication Form */}
        <form onSubmit={handleSubmit} className="auth-form">
          {/* Full Name input is only required during Sign Up */}
          {mode === "register" && (
            <div className="auth-field">
              <label htmlFor="auth-name" className="auth-label">
                Full Name
              </label>
              <input
                id="auth-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Name"
                autoComplete="name"
                className="auth-input"
              />
            </div>
          )}

          <div className="auth-field">
            <label htmlFor="auth-email" className="auth-label">
              Email Address
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              className="auth-input"
            />
          </div>

          <div className="auth-field">
            <label htmlFor="auth-password" className="auth-label">
              Password
            </label>
            <div className="auth-password-wrapper">
              <input
                id="auth-password"
                name={`${mode}_password`}
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                autoComplete="new-password"
                className="auth-input auth-password-input"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="auth-password-toggle"
              >
                {showPassword ? <FiEyeOff /> : <FiEye />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="auth-submit-btn"
          >
            {submitting
              ? mode === "login"
                ? "Signing in..."
                : "Creating account..."
              : mode === "login"
                ? "Sign In"
                : "Create Account"}
          </button>
        </form>
      </section>
    </main>
  );
}