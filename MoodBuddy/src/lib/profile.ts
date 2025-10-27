import supabase from "@/lib/supabaseClient";
import type { PostgrestError } from "@supabase/supabase-js";
import { broadcastProfileUpdated } from "./events";

/* ---------- Types ---------- */
export type ProfileRow = {
  id: string;
  display_name: string | null;
  avatar_emoji: string | null;
  avatar_url: string | null;
  theme_id: string | null;
  theme_colors: string[] | null;
  created_at: string | null;
  updated_at: string | null;
};

export function isPostgrestError(e: unknown): e is PostgrestError {
  return typeof e === "object" && e !== null && "message" in e && "code" in e;
}

/** ตรวจสอบชื่อว่าง (case-insensitive) */
export async function isDisplayNameAvailable(name: string): Promise<boolean> {
  const safe = name.trim();
  if (safe.length < 2 || safe.length > 30) return false;

  const { data: auth } = await supabase.auth.getUser();
  const myId = auth.user?.id ?? "";

  // หาแถวที่มีชื่อนี้ (ไม่เอาแถวของตัวเอง)
  const { data, error } = await supabase
    .from("profiles")
    .select("id, display_name")
    .ilike("display_name", safe)   // case-insensitive
    .neq("id", myId)
    .limit(1);

  if (error) {
    console.error("check availability error:", error);
    // ถ้าเช็คไม่ได้ ให้ถือว่าไม่ว่างเพื่อความปลอดภัย
    return false;
  }
  return (data ?? []).length === 0;
}

/** บันทึกชื่อ (ยืนยันและ persist ลง SQL + localStorage + broadcast) */
export async function setDisplayName(newName: string): Promise<{ ok: boolean; msg?: string }> {
  const name = newName.trim();
  if (name.length < 2 || name.length > 30) {
    return { ok: false, msg: "ความยาวต้อง 2–30 ตัวอักษร" };
  }

  const { data: auth } = await supabase.auth.getUser();
  const uid = auth.user?.id;
  if (!uid) return { ok: false, msg: "ยังไม่ได้เข้าสู่ระบบ" };

  // อัปเดต DB
  const { error } = await supabase.from("profiles").upsert({
    id: uid,
    display_name: name,
  });

  if (error) {
    const dup = isPostgrestError(error) && error.code === "23505";
    return { ok: false, msg: dup ? "ชื่อนี้ถูกใช้แล้ว" : error.message };
  }

  // ซิงค์ localSettings (ให้หน้าที่อ่านจาก local ใช้ชื่อใหม่ทันที)
  try {
    const raw = localStorage.getItem("userSettings");
    const prev = raw ? JSON.parse(raw) : {};
    const avatar = prev?.avatar ?? {};
    const next = { ...prev, avatar: { ...avatar, name } };
    localStorage.setItem("userSettings", JSON.stringify(next));
    // แจ้งทุกหน้า
    window.dispatchEvent(new Event("userSettingsChanged"));
    broadcastProfileUpdated({ display_name: name });
  } catch {
    // ignore
  }

  return { ok: true };
}
