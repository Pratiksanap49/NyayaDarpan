import { ROLES } from "./app.js";

export const ROLE_LABELS = {
  [ROLES.CLERK]: "Clerk",
  [ROLES.STENOGRAPHER]: "Stenographer",
  [ROLES.JUDGE]: "Judge",
};

export const NAV_CONFIG = {
  [ROLES.CLERK]: [
    { label: "Dashboard", path: "/clerk", icon: "dashboard", end: true, ready: true },
    {
      label: "Pending Rojnamas",
      path: "/clerk/pending",
      icon: "pending",
      ready: true,
    },
    { label: "Cases", path: "/clerk/cases", icon: "cases", end: true, ready: true },
    { label: "Add Case", path: "/clerk/cases/new", icon: "addCase", ready: true },
    {
      label: "Schedule Hearing",
      path: "/clerk/hearings/new",
      icon: "schedule",
      ready: true,
    },
  ],
  [ROLES.STENOGRAPHER]: [
    { label: "Dashboard", path: "/steno", icon: "dashboard", end: true, ready: true },
    { label: "Cases", path: "/steno/cases", icon: "cases", end: true, ready: true },
    {
      label: "Clerk Remarks",
      path: "/steno/corrections",
      icon: "remarks",
      ready: true,
    },
  ],
  [ROLES.JUDGE]: [
    { label: "Dashboard", path: "/judge", icon: "dashboard", end: true, ready: true },
    { label: "Cases", path: "/judge/cases", icon: "cases", end: true, ready: true },
  ],
};
