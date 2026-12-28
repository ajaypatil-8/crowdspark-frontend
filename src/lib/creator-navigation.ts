import type { UserResponse } from "@/lib/api";

export const CREATOR_ENTRY = "/dashboard/become-creator";
export function creatorDestination(user: UserResponse | null): string {
  if (user?.roles.includes("ADMIN")) return "/admin";
  if (user?.roles.includes("CREATOR") && (user.kycStatus === "APPROVED" || user.kycVerified)) return "/dashboard/my-campaigns";
  return CREATOR_ENTRY;
}
export function loginHref(next: string): string {
  return `/login?next=${encodeURIComponent(safeNext(next))}`;
}
// Restrict redirects to known in-app destinations. Never accept an external URL.
export function safeNext(value: string | null | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || /[\\\x00-\x20]/.test(value)) return "/dashboard";
  try {
    const base = new URL("https://crowdspark.invalid");
    const u = new URL(value, base);
    if (u.origin !== base.origin) return "/dashboard";
    if (u.pathname === "/dashboard" || u.pathname.startsWith("/dashboard/")) return u.pathname + u.search;
  } catch { /* invalid input */ }
  return "/dashboard";
}
export function afterLogin(): string {
  if (typeof window === "undefined") return "/dashboard";
  const next = new URLSearchParams(window.location.search).get("next");
  return safeNext(next);
}
export function rememberOAuthDestination(): void {
  try { sessionStorage.setItem("cs_oauth_next", afterLogin()); } catch { /* optional */ }
}
export function consumeOAuthDestination(): string {
  try { const next = sessionStorage.getItem("cs_oauth_next"); sessionStorage.removeItem("cs_oauth_next"); return safeNext(next); } catch { return "/dashboard"; }
}
