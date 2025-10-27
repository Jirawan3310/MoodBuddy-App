// src/pages/Dashboard.tsx
import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { QuickCheckin } from "@/components/QuickCheckin";
import { AIInspiration } from "@/components/AIInspiration";
import { MoodCalendar } from "@/components/MoodCalendar";
import { MoodChart } from "@/components/MoodChart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { MoodType } from "@/components/MoodSelector";
import { moodOptions } from "@/components/MoodSelector";
import { Sparkles, BookOpen } from "lucide-react";
import supabase from "@/lib/supabaseClient";
import type { RealtimeChannel, RealtimePostgresChangesPayload } from "@supabase/supabase-js";
import {
  loadScoped,
  saveScoped,
  AUTH_EVENT,
} from "@/lib/scopedStorage";

interface MoodEntry {
  date: string; // 'YYYY-MM-DD'
  mood: MoodType;
  note?: string;
  activities?: string[];
  timestamp: Date; // ใช้แสดง/เรียงเวลา
}

type RawMoodEntry = Omit<MoodEntry, "timestamp"> & { timestamp: string };

// แถวจากฐานข้อมูล (ให้ตรงกับ SQL Editor)
type MoodEntryRow = {
  id: string;
  user_id: string;
  entry_date: string; // 'YYYY-MM-DD'
  mood: string;
  note: string | null;
  activities: string[] | null;
  created_at: string;
  updated_at: string;
};

export const Dashboard = () => {
  const [moodEntries, setMoodEntries] = useState<MoodEntry[]>([]);
  const [isAuthed, setIsAuthed] = useState<boolean>(false);

  // เก็บ channel ใน ref เพื่อ cleanup ถูกต้องเสมอ
  const rtRef = useRef<RealtimeChannel | null>(null);

  // แปลง DB -> UI (อันนี้ OK)
  const toUI = useCallback((row: MoodEntryRow): MoodEntry => ({
    date: row.entry_date,
    mood: row.mood as MoodType,
    note: row.note ?? undefined,
    activities: row.activities ?? undefined,
    timestamp: new Date(row.updated_at ?? row.created_at),
  }), []);

  // ------- Load from Supabase (ตาม user ปัจจุบัน) -------
  const loadFromSupabase = useCallback(async () => {
    const { data: auth } = await supabase.auth.getUser();
    const uid = auth.user?.id ?? null; // ✅ นี่คือ uid ที่ถูกต้องเสมอ
    setIsAuthed(!!uid);

    if (!uid) {
      // ไม่ล็อกอิน → ใช้ของ local (scope: null คือ anonymous)
      const raw = loadScoped<RawMoodEntry[]>("moodEntries", null, []); // ✅ ใช้ 'null'
      const parsed: MoodEntry[] = raw.map((e) => ({ ...e, timestamp: new Date(e.timestamp) }));
      setMoodEntries(parsed);
      return;
    }

    // ล็อกอินแล้ว
    const { data, error } = await supabase
      .from("mood_entries")
      .select("*")
      .eq("user_id", uid) // ✅ filter ตาม user
      .order("entry_date", { ascending: false });

    if (error) {
      console.error("Load mood_entries error:", error);
      // ถ้าดึงไม่สำเร็จ ให้ fallback ไปโหลดจาก local ของ user คนนี้
      const raw = loadScoped<RawMoodEntry[]>("moodEntries", uid, []); // ✅ ใช้ uid ปัจจุบัน
      const parsed: MoodEntry[] = raw.map((e) => ({ ...e, timestamp: new Date(e.timestamp) }));
      setMoodEntries(parsed);
      return;
    }

    const parsed = (data ?? []).map(toUI);
    setMoodEntries(parsed);
    saveScoped("moodEntries", uid, parsed); // ✅ cache local แบบแยกผู้ใช้ (ใช้ uid ปัจจุบัน)
  }, [toUI]);

  // ------- Realtime subscribe เฉพาะของ user นั้น ๆ -------
  const setupRealtime = useCallback(async (uid: string | null) => {
    // ล้างของเดิมก่อน
    if (rtRef.current) {
      supabase.removeChannel(rtRef.current);
      rtRef.current = null;
    }
    if (!uid) return; // ไม่ล็อกอิน ไม่ต้อง subscribe

    const ch = supabase
      .channel("realtime-mood-entries")
      .on<MoodEntryRow>(
        "postgres_changes",
        { event: "*", schema: "public", table: "mood_entries", filter: `user_id=eq.${uid}` },
        (payload: RealtimePostgresChangesPayload<MoodEntryRow>) => {
          setMoodEntries((prev) => {
            const { eventType, new: newRow, old: oldRow } = payload;
            let next = [...prev];

            if (eventType === "DELETE" && oldRow) {
              next = next.filter((e) => e.date !== oldRow.entry_date);
            } else if ((eventType === "INSERT" || eventType === "UPDATE") && newRow) {
              const ui = toUI(newRow);
              const idx = next.findIndex((e) => e.date === ui.date);
              if (idx >= 0) next[idx] = ui;
              else next.unshift(ui);
            }

            next.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
            saveScoped("moodEntries", uid, next); // ✅ ใช้ uid ที่ subscribe อยู่
            return next;
          });
        }
      )
      .subscribe();

    rtRef.current = ch;
  }, [toUI]);

  // ------- First load + subscribe auth events -------
  useEffect(() => {
    // โหลดตาม session ปัจจุบัน
    loadFromSupabase();

    // ฟังการเปลี่ยนผู้ใช้ (Login/Logout)
    const onAuthChanged = async () => {
      // เมื่อ Auth เปลี่ยน ให้โหลดข้อมูลใหม่ทั้งหมด
      await loadFromSupabase();
      const { data } = await supabase.auth.getUser();
      // และ subscribe realtime ใหม่ด้วย uid ใหม่
      await setupRealtime(data.user?.id ?? null);
    };
    window.addEventListener(AUTH_EVENT, onAuthChanged as EventListener);

    // subscribe realtime สำหรับ user ตอน mount ครั้งแรก
    (async () => {
      const { data } = await supabase.auth.getUser();
      await setupRealtime(data.user?.id ?? null);
    })();

    // cleanup
    return () => {
      window.removeEventListener(AUTH_EVENT, onAuthChanged as EventListener);
      if (rtRef.current) {
        supabase.removeChannel(rtRef.current);
        rtRef.current = null;
      }
    };
  }, [loadFromSupabase, setupRealtime]);

  // ------- Save/Upsert -------
  const handleSaveCheckin = async (data: MoodEntry) => {
    const newEntry: MoodEntry = {
      date: data.timestamp.toISOString().split("T")[0],
      mood: data.mood,
      note: data.note,
      activities: data.activities,
      timestamp: data.timestamp,
    };

    const { data: auth } = await supabase.auth.getUser(); // ✅ ดึง user สดๆ ตอนกด save
    const uid = auth.user?.id ?? null;

    if (!uid) {
      // ยังไม่ล็อกอิน → เก็บ local (scope: null)
      setMoodEntries((prev) => {
        const filtered = prev.filter((e) => e.date !== newEntry.date);
        const next = [...filtered, newEntry].sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
        saveScoped("moodEntries", null, next); // ✅ ใช้ scope null
        return next;
      });
      return;
    }

    // upsert (ชน (user_id, entry_date) จะอัปเดต) — ให้ตรงกับสคีมา + RLS
    const { error } = await supabase
      .from("mood_entries")
      .upsert(
        {
          user_id: uid, // ✅ ใช้ uid สดๆ
          entry_date: newEntry.date,
          mood: newEntry.mood,
          note: newEntry.note ?? null,
          activities: newEntry.activities ?? null,
        },
        { onConflict: "user_id,entry_date" }
      );

    if (error) {
      console.error("Upsert mood_entries error:", error);
      // fallback เก็บ local ไว้ก่อน (scope: uid)
      setMoodEntries((prev) => {
        const filtered = prev.filter((e) => e.date !== newEntry.date);
        const next = [...filtered, newEntry].sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
        saveScoped("moodEntries", uid, next); // ✅ ใช้ uid ที่ดึงมาสดๆ
        return next;
      });
      return;
    }
  };

  // ... (โค้ด UI ส่วนที่เหลือเหมือนเดิมทั้งหมด) ...
  const today = useMemo(() => new Date(), []);
  const todayStr = useMemo(() => today.toISOString().split("T")[0], [today]);
  const todayEntry = useMemo(
    () => moodOptions && moodEntries.find((entry) => entry.date === todayStr),
    [moodEntries, todayStr]
  );
  const todayMood = useMemo(
    () => moodOptions.find((m) => m.id === todayEntry?.mood),
    [todayEntry]
  );

  const getWelcomeMessage = () => {
    const hour = today.getHours();
    if (hour < 12) return "สวัสดีตอนเช้า! ☀️";
    if (hour < 17) return "สวัสดีตอนบ่าย! 🌤️";
    return "สวัสดีตอนเย็น! 🌆";
  };

  const getStreakCount = () => {
    let streak = 0;
    const sortedEntries = [...moodEntries].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
    // ... (logic streak เหมือนเดิม)
    for (let i = 0; i < sortedEntries.length; i++) {
      const entryDate = new Date(sortedEntries[i].date);
      const expectedDate = new Date(today);
      expectedDate.setDate(today.getDate() - i);
      if (entryDate.toDateString() === expectedDate.toDateString()) {
        streak++;
      } else {
        break;
      }
    }
    return streak;
  };

  const streak = getStreakCount();

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
      {/* Welcome Section */}
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold">{getWelcomeMessage()}</h2>
        <p className="text-muted-foreground">
          {todayEntry
            ? `วันนี้คุณรู้สึก${todayMood?.name || todayEntry.mood} แล้ว`
            : "วันนี้เป็นยังไงบ้าง? มาบันทึกอารมณ์กันเลย!"}
        </p>
        {streak > 0 && (
          <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-3 py-1 rounded-full text-sm font-medium">
            <Sparkles className="w-4 h-4" />
            บันทึกต่อเนื่อง {streak} วัน!
          </div>
        )}
        {!isAuthed && (
          <div className="mt-2 text-xs text-muted-foreground">
            *คุณยังไม่ได้ล็อกอิน ข้อมูลกำลังถูกบันทึกในเครื่องคุณ (local)
          </div>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* ... (Card stats เหมือนเดิม) ... */}
        <Card className="bg-gradient-primary">
          <CardContent className="p-4 text-center text-white">
            <div className="text-2xl font-bold">{moodEntries.length}</div>
            <div className="text-sm opacity-90">วันที่บันทึก</div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-card">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold">{streak}</div>
            <div className="text-sm text-muted-foreground">วันต่อเนื่อง</div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-card">
          <CardContent className="p-4 text-center">
            <div className="text-2xl font-bold">
              {moodEntries.filter((e) => e.activities && e.activities.length > 0).length}
            </div>
            <div className="text-sm text-muted-foreground">กิจกรรมที่บันทึก</div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-6">
          {!todayEntry && <QuickCheckin onSaveCheckin={handleSaveCheckin} />}
          <AIInspiration />
        </div>

        <div className="space-y-6">
          <MoodChart moodEntries={moodEntries} />

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="w-5 h-5" />
                บันทึกล่าสุด
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {moodEntries.slice(0, 3).map((entry) => {
                  const mood = moodOptions.find((m) => m.id === entry.mood);
                  return (
                    <div
                      key={entry.date}
                      className="flex items-center gap-3 p-3 bg-muted/30 rounded-lg"
                    >
                      <div className="text-2xl">{mood?.emoji || "😐"}</div>
                      <div className="flex-1">
                        <div className="text-sm font-medium">
                          {/* ✅✅✅ นี่คือจุดที่แก้ไข ✅✅✅ */}
                          {new Date(entry.date).toLocaleDateString("th-TH", {
                            weekday: "long",
                            year: "numeric",
                            month: "long",
                            day: "numeric",
                          })}
                        </div>
                        {entry.note && (
                          <div className="text-xs text-muted-foreground line-clamp-2">
                            {entry.note}
                          </div>
                        )}
                        {entry.activities && entry.activities.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1">
                            {entry.activities.slice(0, 3).map((activity) => (
                              <span
                                key={activity}
                                className="text-xs bg-primary/20 text-primary px-2 py-1 rounded"
                              >
                                {activity}
                              </span>
                            ))}
                            {entry.activities.length > 3 && (
                              <span className="text-xs text-muted-foreground">
                                +{entry.activities.length - 3} อื่นๆ
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
                {moodEntries.length === 0 && (
                  <div className="text-center text-muted-foreground py-6">
                    ยังไม่มีบันทึก เริ่มต้นบันทึกอารมณ์วันนี้เลย!
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Calendar */}
      <MoodCalendar moodEntries={moodEntries} />
    </div>
  );
};