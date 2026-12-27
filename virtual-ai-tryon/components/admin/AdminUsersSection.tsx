"use client";

import { useMemo, useState } from "react";
import { getAuthHeaders } from "@/utils/auth";
import { AdminUserRow } from "@/types/admin";
import LoadingSpinner from "../ui/LoadingSpinner";

interface AdminUsersSectionProps {
  apiBaseUrl: string;
  users: AdminUserRow[];
  loadingUsers: boolean;
  currentAdminId?: string;
  onRefreshData: () => Promise<void>;
  onError: (msg: string | null) => void;
  onSuccess: (msg: string | null) => void;
}

type UserRoleFilter = "all" | "user" | "admin";

function getUserId(user: AdminUserRow): string {
  return String(user.id ?? user._id ?? "");
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);

  if (parts.length === 0) return "U";

  return parts
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

function formatJoinedDate(value?: string): string {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function AdminUsersSection({
  apiBaseUrl,
  users,
  loadingUsers,
  currentAdminId,
  onRefreshData,
  onError,
  onSuccess,
}: AdminUsersSectionProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<UserRoleFilter>("all");
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);

  const adminCount = useMemo(
    () => users.filter((user) => user.role === "admin").length,
    [users],
  );

  const standardUserCount = users.length - adminCount;

  const filteredUsers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return users.filter((user) => {
      const matchesRole = roleFilter === "all" || user.role === roleFilter;

      const matchesSearch =
        !query ||
        user.name?.toLowerCase().includes(query) ||
        user.email?.toLowerCase().includes(query);

      return matchesRole && matchesSearch;
    });
  }, [users, searchQuery, roleFilter]);

  async function handleRoleChange(
    user: AdminUserRow,
    nextRole: "user" | "admin",
  ) {
    const userId = getUserId(user);

    if (!userId || user.role === nextRole || updatingUserId) return;

    if (currentAdminId && userId === currentAdminId) {
      onError("You cannot change the role of your current admin account.");
      return;
    }

    onError(null);
    onSuccess(null);
    setUpdatingUserId(userId);

    try {
      const response = await fetch(
        `${apiBaseUrl}/api/admin/users/${encodeURIComponent(userId)}/role`,
        {
          method: "PATCH",
          headers: getAuthHeaders({
            "Content-Type": "application/json",
          }),
          body: JSON.stringify({ role: nextRole }),
        },
      );

      const payload = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          payload?.message || "Unable to update this user's role.",
        );
      }

      onSuccess(`Updated ${user.name || user.email} to ${nextRole}.`);

      await onRefreshData();
    } catch (error) {
      onError(
        error instanceof Error
          ? error.message
          : "Something went wrong while updating the user role.",
      );
    } finally {
      setUpdatingUserId(null);
    }
  }

  return (
    <section className="admin-users">
      <div className="admin-users-heading">
        <div>
          <p className="admin-users-eyebrow">Account management</p>
          <h2 className="admin-users-title">Users & permissions</h2>
          <p className="admin-users-description">
            Review registered accounts and manage access to your studio.
          </p>
        </div>

        <div className="admin-users-heading-count">
          <span className="admin-users-heading-count-value">
            {users.length.toLocaleString("en-IN")}
          </span>
          <span className="admin-users-heading-count-label">
            Registered accounts
          </span>
        </div>
      </div>

      <div className="admin-users-stats">
        <article className="admin-users-stat">
          <div className="admin-users-stat-icon admin-users-stat-icon-total">
            <span aria-hidden="true">◎</span>
          </div>
          <div>
            <p className="admin-users-stat-label">Total accounts</p>
            <p className="admin-users-stat-value">
              {users.length.toLocaleString("en-IN")}
            </p>
          </div>
        </article>

        <article className="admin-users-stat">
          <div className="admin-users-stat-icon admin-users-stat-icon-admin">
            <span aria-hidden="true">✦</span>
          </div>
          <div>
            <p className="admin-users-stat-label">Administrators</p>
            <p className="admin-users-stat-value">
              {adminCount.toLocaleString("en-IN")}
            </p>
          </div>
        </article>

        <article className="admin-users-stat">
          <div className="admin-users-stat-icon admin-users-stat-icon-user">
            <span aria-hidden="true">♙</span>
          </div>
          <div>
            <p className="admin-users-stat-label">Standard users</p>
            <p className="admin-users-stat-value">
              {standardUserCount.toLocaleString("en-IN")}
            </p>
          </div>
        </article>
      </div>

      <div className="admin-users-directory">
        <div className="admin-users-directory-header">
          <div>
            <h3 className="admin-users-directory-title">Account directory</h3>
            <p className="admin-users-directory-description">
              Search accounts and update their permission level.
            </p>
          </div>

          <span className="admin-users-result-count">
            {filteredUsers.length} of {users.length} accounts
          </span>
        </div>

        <div className="admin-users-toolbar">
          <label className="admin-users-search">
            <span className="admin-users-search-icon" aria-hidden="true">
              ⌕
            </span>
            <span className="admin-users-visually-hidden">
              Search users by name or email
            </span>
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search by name or email..."
            />
            {searchQuery && (
              <button
                type="button"
                className="admin-users-clear-search"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
              >
                ×
              </button>
            )}
          </label>

          <label className="admin-users-role-filter">
            <span>Role</span>
            <select
              value={roleFilter}
              onChange={(event) =>
                setRoleFilter(event.target.value as UserRoleFilter)
              }
              aria-label="Filter users by role"
            >
              <option value="all">All roles</option>
              <option value="admin">Administrators</option>
              <option value="user">Standard users</option>
            </select>
          </label>
        </div>

        {loadingUsers ? (
          <div className="admin-users-loading">
            <LoadingSpinner label="Loading registered accounts..." />
          </div>
        ) : users.length === 0 ? (
          <div className="admin-users-empty">
            <div className="admin-users-empty-icon" aria-hidden="true">
              ♙
            </div>
            <h3>No accounts yet</h3>
            <p>Registered accounts will appear here.</p>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="admin-users-empty">
            <div className="admin-users-empty-icon" aria-hidden="true">
              ⌕
            </div>
            <h3>No matching accounts</h3>
            <p>Try another name, email address, or role filter.</p>
            <button
              type="button"
              className="admin-users-reset-button"
              onClick={() => {
                setSearchQuery("");
                setRoleFilter("all");
              }}
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="admin-users-table-wrap">
            <table className="admin-users-table">
              <thead>
                <tr>
                  <th scope="col">Account</th>
                  <th scope="col">Email address</th>
                  <th scope="col">Joined</th>
                  <th scope="col">Current role</th>
                  <th scope="col">Permissions</th>
                </tr>
              </thead>

              <tbody>
                {filteredUsers.map((user) => {
                  const userId = getUserId(user);
                  const isCurrentAdmin = Boolean(
                    currentAdminId && userId === currentAdminId,
                  );
                  const isUpdating = updatingUserId === userId;

                  return (
                    <tr key={userId || user.email}>
                      <td>
                        <div className="admin-users-account">
                          <span className="admin-users-avatar">
                            {getInitials(user.name || user.email)}
                          </span>
                          <div className="admin-users-account-info">
                            <strong>{user.name || "Unnamed user"}</strong>
                            {isCurrentAdmin && (
                              <span className="admin-users-current-label">
                                Current account
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      <td>
                        <span className="admin-users-email">{user.email}</span>
                      </td>

                      <td>
                        <span className="admin-users-date">
                          {formatJoinedDate(user.createdAt)}
                        </span>
                      </td>

                      <td>
                        <span
                          className={`admin-users-role-badge ${
                            user.role === "admin" ? "is-admin" : "is-user"
                          }`}
                        >
                          <span className="admin-users-role-dot" />
                          {user.role === "admin" ? "Administrator" : "User"}
                        </span>
                      </td>

                      <td>
                        <div className="admin-users-permission-control">
                          <select
                            aria-label={`Change role for ${user.email}`}
                            value={user.role}
                            disabled={
                              isUpdating ||
                              isCurrentAdmin ||
                              !userId ||
                              Boolean(updatingUserId)
                            }
                            onChange={(event) =>
                              handleRoleChange(
                                user,
                                event.target.value as "user" | "admin",
                              )
                            }
                          >
                            <option value="user">Standard user</option>
                            <option value="admin">Administrator</option>
                          </select>

                          {isUpdating && (
                            <span className="admin-users-updating">
                              Saving...
                            </span>
                          )}

                          {isCurrentAdmin && (
                            <span className="admin-users-protected">
                              Protected
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="admin-users-footer">
          <span>Role changes take effect after the dashboard refreshes.</span>
          <span className="admin-users-footer-indicator">
            <span />
            Account permissions
          </span>
        </div>
      </div>
    </section>
  );
}
