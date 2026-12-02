import React, { useState } from "react";
import { IUser, ICourse, IPost, ISiteSettings } from "../types";
import { AdminDashboard } from "./AdminDashboard";
import { AuthorDashboard } from "./AuthorDashboard";

export interface PanelDashboardProps {
  currentUser: IUser;
  settings: ISiteSettings;
  courses: ICourse[];
  posts: IPost[];
  isDarkMode?: boolean;
  onToggleDarkMode?: () => void;
  onGoHome?: () => void;
  onLogout: () => void;
  onRefreshData: () => Promise<void> | void;
  onUpdateCurrentUser?: (user: Partial<IUser>) => void;
}

export function PanelDashboard({
  currentUser,
  settings,
  courses,
  posts,
  isDarkMode = false,
  onToggleDarkMode,
  onGoHome,
  onLogout,
  onRefreshData,
  onUpdateCurrentUser,
}: PanelDashboardProps) {
  const isAdmin = currentUser.role === "admin";
  const perms = Array.isArray(currentUser.permissions) ? currentUser.permissions : [];
  const hasPerm = (p: string) => isAdmin || perms.includes(p);

  const hasAdminOrEditorialPanel =
    isAdmin ||
    currentUser.role === "editor" ||
    hasPerm("users:manage") ||
    hasPerm("settings:manage") ||
    hasPerm("posts:edit_all") ||
    hasPerm("posts:publish") ||
    hasPerm("courses:manage") ||
    hasPerm("comments:manage");

  const [workspaceMode, setWorkspaceMode] = useState<"admin" | "author">(
    hasAdminOrEditorialPanel ? "admin" : "author"
  );

  if (!hasAdminOrEditorialPanel || workspaceMode === "author") {
    return (
      <AuthorDashboard
        currentUser={currentUser}
        settings={settings}
        courses={courses}
        posts={posts}
        isDarkMode={isDarkMode}
        onToggleDarkMode={onToggleDarkMode}
        onGoHome={onGoHome}
        onSwitchToAdmin={hasAdminOrEditorialPanel ? () => setWorkspaceMode("admin") : undefined}
        onLogout={onLogout}
        onRefreshData={onRefreshData}
        onUpdateCurrentUser={onUpdateCurrentUser}
      />
    );
  }

  return (
    <AdminDashboard
      currentUser={currentUser}
      settings={settings}
      courses={courses}
      posts={posts}
      isDarkMode={isDarkMode}
      onToggleDarkMode={onToggleDarkMode}
      onGoHome={onGoHome}
      onSwitchToAuthor={() => setWorkspaceMode("author")}
      onLogout={onLogout}
      onRefreshData={onRefreshData}
      onUpdateCurrentUser={onUpdateCurrentUser}
    />
  );
}
