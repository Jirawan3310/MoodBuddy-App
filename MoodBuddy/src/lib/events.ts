export const PROFILE_UPDATED_EVENT = "profile:updated";

/** broadcast พร้อม payload บางส่วน (optional) */
export function broadcastProfileUpdated(payload?: unknown) {
  window.dispatchEvent(new CustomEvent(PROFILE_UPDATED_EVENT, { detail: payload }));
}

/** หน้าอื่น ๆ ฟังอีเวนต์นี้ได้ */
export function onProfileUpdated(handler: (e: CustomEvent) => void) {
  const wrapped = handler as EventListener;
  window.addEventListener(PROFILE_UPDATED_EVENT, wrapped);
  return () => window.removeEventListener(PROFILE_UPDATED_EVENT, wrapped);
}
