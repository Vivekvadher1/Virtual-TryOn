"use client";

import { useState } from "react";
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

/**
 * Returns a guaranteed unique key for each user row even if an API record
 * uses `id` instead of `_id` or omits the ID field.
 */
function getUserRowKey(user: AdminUserRow, index: number): string {
  const id = user._id ?? (user as AdminUserRow & { id?: string }).id;
  if (id) return String(id);
  if (user.email) return `${user.email}-${index}`;
  return `user-row-${index}`;
}

/**
 * Displays all registered accounts and lets admins toggle roles (`user` / `admin`).
 */
export default function AdminUsersSection({
  apiBaseUrl,
  users,
  loadingUsers,
  currentAdminId,
  onRefreshData,
  onError,
  onSuccess,
}: AdminUsersSectionProps) {
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);

  async function handleRoleChange(
    userRow: AdminUserRow,
    userId: string,
    nextRole: "user" | "admin",
  ) {
    if (userRow.role === nextRole || !userId) return;
    onError(null);
    onSuccess(null);
    setUpdatingUserId(userId);

    try {
      const res = await fetch(`${apiBaseUrl}/api/admin/users/${userId}/role`, {
        method: "PATCH",
        headers: getAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({ role: nextRole }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json?.message || "Failed to update user role.");
      }

      onSuccess(`Updated ${userRow.email} role to "${nextRole}".`);
      await onRefreshData();
    } catch (err) {
      onError(err instanceof Error ? err.message : "Error updating user role.");
    } finally {
      setUpdatingUserId(null);
    }
  }

  return (
    <section className="admin-panel">
      <div className="admin-panel-header">
        <div>
          <h2 className="admin-panel-title">Users ({users.length})</h2>
          <p className="admin-panel-desc">
            Manage registered user roles between standard user and admin.
          </p>
        </div>
      </div>

      {loadingUsers ? (
        <LoadingSpinner label="Loading users..." />
      ) : users.length === 0 ? (
        <p className="admin-subtext">No users found.</p>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Change Role</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u, idx) => {
                const resolvedId = String(
                  u._id ?? (u as AdminUserRow & { id?: string }).id ?? "",
                );
                const isSelf = Boolean(
                  currentAdminId && resolvedId === currentAdminId,
                );

                return (
                  <tr key={getUserRowKey(u, idx)}>
                    <td>
                      <strong>{u.name}</strong>
                    </td>
                    <td>{u.email}</td>
                    <td>
                      <span
                        className={`admin-badge ${
                          u.role === "admin" ? "" : "admin-badge-user"
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td>
                      <div className="admin-row-actions">
                        <select
                          aria-label={`Change role for ${u.email}`}
                          value={u.role}
                          disabled={
                            updatingUserId === resolvedId ||
                            isSelf ||
                            !resolvedId
                          }
                          onChange={(e) =>
                            handleRoleChange(
                              u,
                              resolvedId,
                              e.target.value as "user" | "admin",
                            )
                          }
                          className="admin-select"
                        >
                          <option value="user">user</option>
                          <option value="admin">admin</option>
                        </select>
                        {isSelf && (
                          <span className="admin-hint">(Current account)</span>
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
    </section>
  );
}