// src/lib/scopedStorage.ts
// ช่วยให้เก็บ/อ่าน localStorage แยกตาม user ปัจจุบัน
// ไม่มี any และ type-safe ผ่าน Generic <T>

export const AUTH_EVENT = "auth-user-changed";        // ใช้ broadcast ตอน user เปลี่ยน
export const CURRENT_USER_KEY = "currentUserId";      // เก็บ uid ปัจจุบัน (หรือ "" ถ้า anon)

export function getCurrentUserId(): string | null {
  const v = localStorage.getItem(CURRENT_USER_KEY);
  return v && v.length > 0 ? v : null;
}

export const scopedKey = (base: string, userId?: string | null) =>
  `${base}:${userId ?? "anon"}`;

/** อ่านค่าจาก localStorage โดยผูกกับ userId */
export function loadScoped<T>(base: string, userId: string | null | undefined, fallback: T): T {
  try {
    const raw = localStorage.getItem(scopedKey(base, userId));
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

/** บันทึกลง localStorage โดยผูกกับ userId */
export function saveScoped(base: string, userId: string | null | undefined, data: unknown) {
  localStorage.setItem(scopedKey(base, userId), JSON.stringify(data));
}

/** ลบเฉพาะของ userId นั้น ๆ */
export function removeScoped(base: string, userId: string | null | undefined) {
  localStorage.removeItem(scopedKey(base, userId));
}
