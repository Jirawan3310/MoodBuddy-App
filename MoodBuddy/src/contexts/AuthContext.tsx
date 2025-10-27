import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import supabase from "@/lib/supabaseClient";
import type { SupabaseClient, RealtimeChannel } from "@supabase/supabase-js";

type AuthCtx = {
  userId: string | null;
  isAuthed: boolean;
};

const Ctx = createContext<AuthCtx>({ userId: null, isAuthed: false });

// eslint-disable-next-line react-refresh/only-export-components
export const useAuthUser = () => useContext(Ctx);
export const AUTH_EVENT = "auth-user-changed";

/** ---- ปิด realtime channels เดิมแบบ type-safe (ไม่ใช้ any) ---- */
type MaybeRealtimeClient = {
  getChannels?: () => RealtimeChannel[];
  removeChannel?: (ch: RealtimeChannel) => void;
};
function closeAllChannels(client: SupabaseClient) {
  const c = client as unknown as MaybeRealtimeClient; // ใช้ unknown แทน any
  if (typeof c.getChannels === "function" && typeof c.removeChannel === "function") {
    for (const ch of c.getChannels()) {
      c.removeChannel(ch);
    }
  }
}

/** ---- Provider ---- */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    // โหลดสถานะเริ่มต้น
    (async () => {
      const { data } = await supabase.auth.getUser();
      setUserId(data.user?.id ?? null);
    })();

    // ฟังการเปลี่ยนสถานะ (login/logout/token refresh)
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      closeAllChannels(supabase);                 // ปิด channel เก่าของ user เดิม
      setUserId(session?.user?.id ?? null);
      window.dispatchEvent(new Event(AUTH_EVENT)); // broadcast ให้ทุกหน้ารู้
    });

    return () => {
      sub.subscription.unsubscribe();
    };
  }, []);

  return (
    <Ctx.Provider value={{ userId, isAuthed: !!userId }}>
      {children}
    </Ctx.Provider>
  );
}
