/** Memory of which overlay a visitor already closed. Browser only. */

export const OVERLAY_PREFIX = "starmius:popup:";

/** Forget every closed overlay, so the visitor sees it again. Called right after a sign-in. */
export function clearOverlayMemory(): void {
  for (const store of [safe(() => localStorage), safe(() => sessionStorage)]) {
    if (!store) continue;
    try {
      for (const k of Object.keys(store)) if (k.startsWith(OVERLAY_PREFIX)) store.removeItem(k);
    } catch { /* storage unavailable */ }
  }
}

function safe<T>(get: () => T): T | null {
  try { return get(); } catch { return null; }
}
