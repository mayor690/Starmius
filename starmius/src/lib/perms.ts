/** What a staff member can be allowed to do. The owner always has all of it, plus everything else. Safe for the browser. */

export type Perm = "orders" | "catalogue" | "banners";

export const PERMS: { id: Perm; label: string; hint: string }[] = [
  { id: "orders", label: "Orders and payments", hint: "See orders, confirm payments that match, and move orders through delivery." },
  { id: "catalogue", label: "Catalogue", hint: "Add and edit products and categories, with pictures. Cannot delete." },
  { id: "banners", label: "Banners and ads", hint: "Edit promotions, ads and the pop-up." },
];

export const ALL_PERMS: Perm[] = PERMS.map((p) => p.id);
export const isPerm = (v: unknown): v is Perm => typeof v === "string" && (ALL_PERMS as string[]).includes(v);

/** Keeps only known permissions, once each. */
export const cleanPerms = (raw: unknown): Perm[] => (Array.isArray(raw) ? [...new Set(raw.filter(isPerm))] : []);
