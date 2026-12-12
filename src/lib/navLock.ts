export const NAV_LOCK_EVENT = "navLockChanged";

export type NavLockDetail = { source: string; active: boolean };

/** Sperrt die App-Navigation, solange eine Test- oder Examens-Session läuft. */
export function setNavLock(source: string, active: boolean) {
  window.dispatchEvent(
    new CustomEvent<NavLockDetail>(NAV_LOCK_EVENT, { detail: { source, active } })
  );
}
