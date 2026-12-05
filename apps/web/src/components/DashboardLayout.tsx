import React from "react";
import { NavLink, Outlet, useNavigate, useLocation } from "react-router-dom";
import {
  Users,
  Radio,
  FileText,
  Megaphone,
  BarChart3,
  LogOut,
  LayoutDashboard,
  MessageSquare,
  ShoppingBag,
  GitBranch,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { formatLabel } from "../lib/formatLabel";
import { Wordmark } from "./Wordmark";

interface NavItem {
  name: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  soon?: boolean;
}

interface NavGroup {
  heading?: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    items: [{ name: "Overview", to: "/dashboard", icon: LayoutDashboard }],
  },
  {
    heading: "Engage",
    items: [
      { name: "Conversations", to: "/conversations", icon: MessageSquare },
      { name: "Contacts", to: "/contacts", icon: Users },
    ],
  },
  {
    heading: "Automate",
    items: [
      { name: "Campaigns", to: "/campaigns", icon: Megaphone },
      { name: "Journeys", to: "/journeys", icon: GitBranch },
      { name: "Templates", to: "/templates", icon: FileText },
    ],
  },
  {
    heading: "Connect",
    items: [
      { name: "Channels", to: "/channels", icon: Radio },
      { name: "Stores", to: "/stores", icon: ShoppingBag },
    ],
  },
  {
    heading: "Insights",
    items: [{ name: "Usage", to: "/usage", icon: BarChart3 }],
  },
];

const NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((group) => group.items);

export const DashboardLayout: React.FC = () => {
  const { user, workspace, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const currentNavItem = NAV_ITEMS.find(
    (item) =>
      location.pathname === item.to || location.pathname.startsWith(`${item.to}/`)
  );

  const emailPrefix = user?.email?.split("@")[0]?.trim();
  const userInitial = emailPrefix ? emailPrefix.charAt(0).toUpperCase() : "U";

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-crm-bg text-crm-text">
      {/* Left Navigation Shell */}
      <aside className="w-64 flex-shrink-0 flex flex-col bg-crm-surface border-r border-crm-border select-none">
        {/* Wordmark & Workspace Header */}
        <div className="px-4 pt-4 pb-3.5 border-b border-crm-border space-y-3">
          <div>
            <Wordmark tone="dark" className="text-lg" />
          </div>

          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-crm-accentSubtle border border-crm-accentBorder flex items-center justify-center text-crm-accent font-semibold text-sm font-heading flex-shrink-0">
              {workspace?.name ? workspace.name.charAt(0).toUpperCase() : "N"}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-crm-text truncate font-heading">
                {workspace?.name || "NextCRM Workspace"}
              </div>
              {workspace?.role && (
                <div className="text-caption text-crm-textSecondary truncate">
                  {formatLabel(workspace.role)}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Navigation Items */}
        <nav aria-label="Main navigation" className="flex-1 px-3 py-4 space-y-4 overflow-y-auto">
          {NAV_GROUPS.map((group, groupIndex) => (
            <div key={group.heading ?? `group-${groupIndex}`} className="space-y-0.5">
              {group.heading && (
                <div className="px-3 pb-1 text-caption font-medium text-crm-textMuted">
                  {group.heading}
                </div>
              )}
              {group.items.map((item) => {
                const Icon = item.icon;

                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `group relative flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crm-accent focus-visible:ring-offset-1 ${
                        isActive
                          ? "bg-crm-accentSubtle text-crm-accent"
                          : "text-crm-textSecondary hover:text-crm-text hover:bg-crm-elevated"
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <span
                            aria-hidden="true"
                            className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-full bg-crm-accent"
                          />
                        )}
                        <Icon
                          className={`w-4 h-4 flex-shrink-0 transition-colors duration-150 ${
                            isActive
                              ? "text-crm-accent"
                              : "text-crm-textSecondary group-hover:text-crm-text"
                          }`}
                        />
                        <span className="truncate">{item.name}</span>
                        {item.soon && (
                          <span
                            className={`ml-auto text-caption font-medium px-1.5 py-0.5 rounded border ${
                              isActive
                                ? "border-crm-accentBorder text-crm-accent bg-crm-surface"
                                : "border-crm-border text-crm-textMuted"
                            }`}
                          >
                            soon
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        {/* User / Session Footer */}
        <div className="p-3 border-t border-crm-border bg-crm-surface">
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <div
                aria-hidden="true"
                className="w-7 h-7 rounded-full bg-crm-accentSubtle border border-crm-accentBorder flex items-center justify-center text-caption font-medium text-crm-accent flex-shrink-0"
              >
                {userInitial}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-medium text-crm-text truncate">
                  {user?.email || "Authenticated"}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              aria-label="Log out"
              title="Log out"
              className="p-1.5 rounded-md text-crm-textSecondary hover:text-red-600 hover:bg-red-50 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crm-accent flex-shrink-0"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Workspace Area */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden bg-crm-bg">
        {/* Top Minimal Bar */}
        <header className="h-12 border-b border-crm-border px-6 flex items-center justify-between flex-shrink-0 bg-crm-surface">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs min-w-0">
            <span className="text-crm-textSecondary truncate">
              {workspace?.name || "Workspace"}
            </span>
            {currentNavItem && (
              <>
                <span className="text-crm-borderStrong" aria-hidden="true">
                  /
                </span>
                <span className="text-crm-text font-medium truncate">
                  {currentNavItem.name}
                </span>
              </>
            )}
          </nav>
        </header>

        {/* Page Content Container */}
        <div className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </div>
      </main>
    </div>
  );
};
