import { useEffect, useRef, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { NAV_CONFIG, ROLE_LABELS } from "../../constants/navigation.js";
import { useAuth } from "../../features/auth/useAuth.js";
import AppIcon from "../common/AppIcon.jsx";

// Sidebar accepts open/onClose (mobile drawer), collapsed/onToggle (desktop collapse).
function Sidebar({ open, onClose, collapsed, onToggle }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const asideRef = useRef(null);
  const [isMobile, setIsMobile] = useState(() =>
    window.matchMedia("(max-width: 767px)").matches,
  );
  const items = NAV_CONFIG[user?.role] || [];
  const roleLabel = ROLE_LABELS[user?.role] || "Staff";

  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 767px)");
    const handleMediaChange = () => setIsMobile(mediaQuery.matches);
    handleMediaChange();
    mediaQuery.addEventListener("change", handleMediaChange);
    return () => mediaQuery.removeEventListener("change", handleMediaChange);
  }, []);

  useEffect(() => {
    if (open && isMobile) {
      asideRef.current?.querySelector("nav a[href]")?.focus();
    }
  }, [open, isMobile]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && open && isMobile) {
        event.preventDefault();
        onClose(true);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isMobile, onClose, open]);

  const handleLogout = () => {
    logout();
    onClose();
    navigate("/login", { replace: true });
  };

  const renderItem = (item) => {
    if (!item.ready) {
      return (
        <div
          key={item.path}
          title={collapsed ? item.label + " (coming soon)" : "Coming soon"}
          className="flex min-h-11 items-center gap-3 rounded-md px-3 py-2 text-sm text-slate-400"
        >
          <AppIcon name={item.icon} />
          {!collapsed && <span className="truncate">{item.label}</span>}
        </div>
      );
    }

    return (
      <NavLink
        key={item.path}
        to={item.path}
        end={Boolean(item.end)}
        onClick={onClose}
        title={collapsed ? item.label : undefined}
        className={({ isActive }) =>
          `relative flex min-h-11 items-center gap-3 rounded-md px-3 py-2 text-sm font-semibold transition-colors ${
            isActive
              ? "bg-brand-sky text-accent"
              : "text-brand-muted hover:bg-slate-50 hover:text-brand-navy"
          }`
        }
      >
        {({ isActive }) => (
          <>
            {isActive && (
              <span className="absolute bottom-2 left-0 top-2 w-1 rounded-r-full bg-accent" />
            )}
            <AppIcon name={item.icon} />
            {!collapsed && <span className="truncate">{item.label}</span>}
          </>
        )}
      </NavLink>
    );
  };

  return (
    <>
      {/* Mobile backdrop */}
      {open && (
        <button
          type="button"
          aria-label="Close navigation menu"
          className="fixed inset-0 z-30 bg-slate-900/30 md:hidden"
          onClick={() => onClose(true)}
        />
      )}
      <aside
        ref={asideRef}
        inert={isMobile && !open}
        className={`fixed inset-y-0 left-0 z-40 flex flex-col border-r border-[#e0eaf5] bg-white px-3 py-4 transition-all duration-200 ease-in-out
          ${open ? "translate-x-0" : "-translate-x-full"}
          md:static md:translate-x-0 md:self-stretch
          ${collapsed ? "md:w-[68px]" : "md:w-56"}
          w-56
        `}
      >
        {/* Toggle button — collapses/expands on desktop, closes drawer on mobile */}
        <div className={`mb-3 flex ${collapsed ? "justify-center" : "justify-end"}`}>
          <button
            type="button"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            onClick={() => {
              onToggle();
              onClose();
            }}
            className="grid h-8 w-8 place-items-center rounded-md text-brand-muted hover:bg-slate-100 hover:text-brand-navy transition-colors"
          >
            <AppIcon name={collapsed ? "chevronRight" : "chevronLeft"} />
          </button>
        </div>

        {/* Nav links */}
        <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto">
          {items.map(renderItem)}
        </nav>

        {/* Bottom section */}
        <div className="mt-4 shrink-0 space-y-2 border-t border-slate-100 pt-4">
          {/* Settings (coming soon) */}
          <div
            title={collapsed ? "Settings (coming soon)" : "Coming soon"}
            className="flex min-h-11 items-center gap-3 rounded-md px-3 py-2 text-sm text-slate-400"
          >
            <AppIcon name="settings" />
            {!collapsed && <span>Settings</span>}
          </div>

          {/* User card */}
          {!collapsed && (
            <div className="flex items-center gap-3 rounded-lg bg-brand-light px-3 py-2.5">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-sky text-accent">
                <AppIcon name="user" />
              </span>
              <div className="min-w-0">
                <strong className="block truncate text-sm text-brand-navy">
                  {user?.name || "-"}
                </strong>
                <span className="block truncate text-xs text-brand-muted">
                  {roleLabel}
                </span>
              </div>
            </div>
          )}
          {collapsed && (
            <div
              title={user?.name || "-"}
              className="flex justify-center py-1"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-sky text-accent">
                <AppIcon name="user" />
              </span>
            </div>
          )}

          {/* Logout */}
          <button
            type="button"
            title={collapsed ? "Logout" : undefined}
            className={`flex min-h-11 w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-semibold text-brand-error hover:bg-brand-error-bg transition-colors ${collapsed ? "justify-center" : ""}`}
            onClick={handleLogout}
          >
            <AppIcon name="logout" />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
