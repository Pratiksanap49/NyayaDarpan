import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ROLE_LABELS } from "../../constants/navigation.js";
import { useAuth } from "../../features/auth/useAuth.js";
import Logo from "../common/Logo.jsx";
import AppIcon from "../common/AppIcon.jsx";

// Navbar accepts an onMenuClick callback (opens drawer on mobile, toggles collapse on desktop).
function Navbar({ onMenuClick, menuButtonRef }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const roleLabel = ROLE_LABELS[user?.role] || "Staff";

  useEffect(() => {
    const handlePointerDown = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate("/login", { replace: true });
  };

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-[#e1eaf4] bg-white px-5 shadow-[0_2px_7px_rgb(28_71_112_/_5%)] md:px-6">
      <div className="flex items-center gap-3">
        {/* Single toggle button visible on all breakpoints:
            mobile → opens drawer, desktop → collapses/expands sidebar */}
        <button
          type="button"
          ref={menuButtonRef}
          className="grid h-10 w-10 place-items-center rounded-md text-brand-navy hover:bg-brand-sky transition-colors"
          onClick={onMenuClick}
          aria-label="Toggle navigation menu"
        >
          <AppIcon name="menu" />
        </button>
        <Logo size="sm" subtitle />
      </div>
      <div className="flex items-center gap-4 text-brand-navy">
        <div className="hidden text-right leading-tight sm:block">
          <strong className="block text-sm">{user?.name || "-"}</strong>
          <span className="text-xs text-brand-muted">
            Court ID: {user?.courtId || "-"}
          </span>
        </div>
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            className="flex min-h-10 items-center gap-2 rounded-md px-2 text-sm font-bold hover:bg-brand-sky transition-colors"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
          >
            <AppIcon name="user" />
            <span className="hidden sm:inline">{roleLabel}</span>
            <AppIcon name="chevronDown" className="h-4 w-4 shrink-0" />
          </button>
          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 top-full z-30 mt-2 w-48 rounded-lg border border-brand-border bg-white p-2 shadow-lg"
            >
              <p className="truncate px-3 py-2 text-sm font-semibold text-brand-navy">
                {user?.name || "User"}
              </p>
              <div className="my-1 h-px bg-slate-100" />
              <button
                type="button"
                role="menuitem"
                className="w-full rounded-md px-3 py-2 text-left text-sm text-brand-error hover:bg-brand-error-bg transition-colors"
                onClick={handleLogout}
              >
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default Navbar;
