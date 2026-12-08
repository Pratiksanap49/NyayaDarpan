import { ROLES } from "./app.js";

export const ROLE_LABELS = {
  [ROLES.CLERK]: "Clerk",
  [ROLES.STENOGRAPHER]: "Stenographer",
  [ROLES.JUDGE]: "Judge",
};

export const NAV_CONFIG = {
  [ROLES.CLERK]: [
    { label: "Dashboard", path: "/clerk", icon: "dashboard", ready: true },
    {
      label: "Pending Rojnamas",
      path: "/clerk/pending",
      icon: "remarks",
      ready: true,
    },
    { label: "Add Case", path: "/clerk/cases/new", icon: "cases", ready: true },
    {
      label: "Schedule Hearing",
      path: "/clerk/hearings/new",
      icon: "cases",
      ready: true,
    },
  ],
  [ROLES.STENOGRAPHER]: [
    { label: "Dashboard", path: "/steno", icon: "dashboard", ready: true },
    {
      label: "Clerk Remarks",
      path: "/steno/corrections",
      icon: "remarks",
      ready: true,
    },
  ],
  [ROLES.JUDGE]: [
    { label: "Dashboard", path: "/judge", icon: "dashboard", ready: true },
  ],
};
