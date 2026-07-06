import { defineRule, notSupported } from "../define";

export const rule = defineRule({
  id: "ux-loading-states",
  title: "Loading States",
  category: "ux",
  severity: "moderate",
  impact: "medium",
  effort: "medium",
  description:
    "Interfaces should show spinners or skeletons while data loads so users know the app is working.",
  recommendation:
    "Add skeleton screens or spinners to any view that fetches data after the initial render.",
  evaluate() {
    return notSupported(
      "Detecting loading states requires triggering in-app data fetches, which cannot be done reliably from a static audit. Not Yet Supported.",
    );
  },
});
