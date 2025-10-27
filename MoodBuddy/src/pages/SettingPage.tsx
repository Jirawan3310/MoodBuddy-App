// src/pages/SettingsPage.tsx
import { useState, useMemo, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import supabase from "@/lib/supabaseClient";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Shuffle, Trash2, LogOut, CheckCircle2 } from "lucide-react";

import AvatarSelector, { avatars } from "@/components/AvatarSelector";
import type { AvatarInfo } from "@/components/AvatarSelector";

import { isDisplayNameAvailable, setDisplayName } from "@/lib/profile";
import { broadcastProfileUpdated } from "@/lib/events";

/* ----------------------------- Types ------------------------------ */
type Theme = { id: string; name: string; colors: string[] };

type UserSettings = {
  avatar?: AvatarInfo;
  theme?: Theme;
  allowChat?: boolean;
  notifications?: boolean;
  autoDeleteDays?: string;
  language?: string;
};

type ProfileRow = {
  id: string;
  display_name: string | null;
  avatar_emoji: string | null;
  avatar_url: string | null;
  theme_id: string | null;
  theme_colors: string[] | null;
  created_at: string | null;
  updated_at: string | null;
};

/* ----------------------------- Const ------------------------------ */
const themes: Theme[] = [
  { id: "cozy-beige", name: "Cozy Beige", colors: ["#FDF6EC", "#9BC995", "#444444", "#FFE5B4"] },
  { id: "soft-sky", name: "Soft Sky", colors: ["#CDE7F0", "#86BBD8", "#7A6C5D", "#FFCC99"] },
  { id: "lavender-calm", name: "Lavender Calm", colors: ["#F3EFFA", "#A5B4FC", "#5B5B76", "#FFD8BE"] },
  { id: "green-forest", name: "Green Forest", colors: ["#EAF4EC", "#7FB77E", "#445544", "#FFDAB9"] },
  { id: "sunrise-pink", name: "Sunrise Pink", colors: ["#FFF0F5", "#FFB6B9", "#704444", "#FFDEAD"] },
  { id: "earth-tones", name: "Earth Tones", colors: ["#FAF4E1", "#BFAE8E", "#3E3E3E", "#E6B980"] },
  { id: "aqua-clarity", name: "Aqua Clarity", colors: ["#E6F7F8", "#8DD4D2", "#335D5D", "#FFDAB3"] },
];

/* ------------------------- Local helpers -------------------------- */
function readUserSettings<T>(fallback: T): T {
  try {
    const raw = localStorage.getItem("userSettings");
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeUserSettings(next: UserSettings) {
  localStorage.setItem("userSettings", JSON.stringify(next));
  window.dispatchEvent(new Event("userSettingsChanged"));
}

/* =============================== UI ============================== */
const Settings = () => {
  const { toast } = useToast();
  const navigate = useNavigate();

  const initial = useMemo(() => readUserSettings<UserSettings>({}), []);
  const initialAvatarId = initial.avatar?.id ?? avatars[0].id;

  const [selectedAvatarId, setSelectedAvatarId] = useState<string>(initialAvatarId);
  const [selectedTheme, setSelectedTheme] = useState<Theme>(initial.theme ?? themes[0]);
  const [allowChat, setAllowChat] = useState<boolean>(initial.allowChat ?? true);
  const [notifications, setNotifications] = useState<boolean>(initial.notifications ?? true);
  const [autoDeleteDays, setAutoDeleteDays] = useState<string>(initial.autoDeleteDays ?? "7");
  const [language, setLanguage] = useState<string>(initial.language ?? "th");
  const [loggingOut, setLoggingOut] = useState(false);

  const [displayName, setDisplayNameState] = useState<string>(
    (initial.avatar?.name as string) || "User"
  );
  const [checking, setChecking] = useState(false);
  const [available, setAvailable] = useState<boolean | null>(null);

  const currentAvatar = avatars.find((a) => a.id === selectedAvatarId) ?? avatars[0];

  /* ----------------------- Load from Supabase ---------------------- */
  useEffect(() => {
    (async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return;

      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", auth.user.id)
        .maybeSingle<ProfileRow>();

      if (error) {
        console.error("load profile error:", error);
        return;
      }

      if (!data) {
        // init row
        const base = {
          id: auth.user.id,
          display_name: displayName || currentAvatar.name,
          avatar_emoji: currentAvatar.emoji,
          avatar_url: null as string | null,
          theme_id: selectedTheme.id,
          theme_colors: selectedTheme.colors,
        };
        const up = await supabase.from("profiles").upsert(base).select("id").single();
        if (up.error) console.error("init profile upsert error:", up.error);
        return;
      }

      if (typeof data.display_name === "string" && data.display_name.trim()) {
        setDisplayNameState(data.display_name.trim());
      }

      const themeFromDb =
        themes.find((t) => t.id === (data.theme_id ?? "")) ??
        (data.theme_colors
          ? { id: data.theme_id ?? "custom", name: "Custom", colors: data.theme_colors }
          : themes[0]);
      setSelectedTheme(themeFromDb);

      if (data.avatar_emoji) {
        const byEmoji = avatars.find((a) => a.emoji === data.avatar_emoji);
        if (byEmoji) setSelectedAvatarId(byEmoji.id);
      }

      // sync local
      const avatarLocal =
        avatars.find((a) => a.emoji === (data.avatar_emoji ?? "")) ??
        { ...currentAvatar, name: data.display_name ?? currentAvatar.name };
      const nextLocal: UserSettings = {
        avatar: { ...avatarLocal, name: data.display_name ?? avatarLocal.name },
        theme: themeFromDb,
        allowChat,
        notifications,
        autoDeleteDays,
        language,
      };
      writeUserSettings(nextLocal);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* -------------------- Display name: check & save ----------------- */
  const handleCheckName = async () => {
    const name = displayName.trim();
    if (name.length < 2 || name.length > 30) {
      setAvailable(false);
      toast({
        title: "ชื่อไม่เหมาะสม",
        description: "กรุณาตั้งชื่อยาว 2–30 ตัวอักษร",
        variant: "destructive",
      });
      return;
    }
    setChecking(true);
    const ok = await isDisplayNameAvailable(name);
    setAvailable(ok);
    setChecking(false);
    toast({
      title: ok ? "ชื่อว่าง ✔️" : "ชื่อถูกใช้แล้ว",
      description: ok ? "คุณสามารถใช้ชื่อนี้ได้" : "โปรดลองชื่ออื่น",
      variant: ok ? "default" : "destructive",
    });
  };

  const handleSaveName = async () => {
    const name = displayName.trim();
    const res = await setDisplayName(name);
    if (!res.ok) {
      toast({ title: "บันทึกชื่อไม่สำเร็จ", description: res.msg, variant: "destructive" });
      setAvailable(false);
      return;
    }
    setAvailable(true);
    toast({ title: "บันทึกชื่อเรียบร้อย", description: `ชื่อใหม่: ${name}` });
    // แจ้งทุกหน้า (แม้มี userSettingsChanged แล้ว แต่ย้ำอีกครั้ง)
    broadcastProfileUpdated({ display_name: name });
  };

  /* -------------------- Save avatar instantly --------------------- */
  const saveAvatarInstant = async (a: AvatarInfo) => {
    const prev = readUserSettings<UserSettings>({});
    const next: UserSettings = {
      ...prev,
      avatar: { id: a.id, name: displayName || a.name, emoji: a.emoji, category: a.category },
    };
    writeUserSettings(next);

    const { data: auth } = await supabase.auth.getUser();
    if (auth.user) {
      const { error } = await supabase.from("profiles").upsert({
        id: auth.user.id,
        avatar_emoji: a.emoji,
        avatar_url: null,
      });
      if (error) console.error("upsert avatar error:", error);
    }
  };

  const handleAvatarChange = (a: AvatarInfo) => {
    setSelectedAvatarId(a.id);
    void saveAvatarInstant(a);
    toast({ title: "ตั้งค่า Avatar แล้ว", description: `กำลังใช้งาน: ${a.name}` });
  };

  const randomizeAvatar = () => {
    const pick = avatars[Math.floor(Math.random() * avatars.length)];
    setSelectedAvatarId(pick.id);
    void saveAvatarInstant(pick);
    toast({ title: "Avatar ใหม่!", description: `กำลังใช้งาน: ${pick.name}` });
  };

  /* -------------------------- Save all (theme etc.) --------------- */
  const saveSettings = async () => {
    const prev = readUserSettings<UserSettings>({});
    const pickedAvatar =
      avatars.find((x) => x.id === selectedAvatarId) ?? avatars[0];

    const next: UserSettings = {
      ...prev,
      avatar: { ...pickedAvatar, name: displayName.trim() || pickedAvatar.name },
      theme: selectedTheme,
      allowChat,
      notifications,
      autoDeleteDays,
      language,
    };
    writeUserSettings(next);

    const { data: auth } = await supabase.auth.getUser();
    if (auth.user) {
      const { error } = await supabase.from("profiles").upsert({
        id: auth.user.id,
        display_name: displayName.trim() || pickedAvatar.name,
        avatar_emoji: pickedAvatar.emoji,
        avatar_url: null,
        theme_id: selectedTheme.id,
        theme_colors: selectedTheme.colors,
      });
      if (error) {
        toast({
          title: "บันทึกโปรไฟล์ไม่สำเร็จ",
          description: error.message,
          variant: "destructive",
        });
        return;
      }
    }

    toast({ title: "บันทึกสำเร็จ", description: "การตั้งค่าถูกบันทึกแล้ว" });
    broadcastProfileUpdated({ theme_id: selectedTheme.id });
  };

  /* ----------------------- Misc actions --------------------------- */
  const clearData = () => {
    localStorage.removeItem("communityPosts");
    localStorage.removeItem("chatHistory");
    toast({
      title: "ล้างข้อมูลสำเร็จ",
      description: "โพสต์และแชทเก่าถูกลบแล้ว",
      variant: "destructive",
    });
  };

  const resetSettings = () => {
    const a = avatars[0];
    setSelectedAvatarId(a.id);
    setSelectedTheme(themes[0]);
    setAllowChat(true);
    setNotifications(true);
    setAutoDeleteDays("7");
    setLanguage("th");
    setDisplayNameState("User");
    const next: UserSettings = {
      avatar: { ...a, name: "User" },
      theme: themes[0],
      allowChat: true,
      notifications: true,
      autoDeleteDays: "7",
      language: "th",
    };
    writeUserSettings(next);
    toast({ title: "รีเซ็ตสำเร็จ", description: `Avatar ถูกตั้งเป็นค่าเริ่มต้น (${a.name})` });
    broadcastProfileUpdated({ reset: true });
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await supabase.auth.signOut();
      for (const ch of supabase.getChannels()) supabase.removeChannel(ch);
    } catch (e) {
      console.error("signOut error:", e);
    } finally {
      localStorage.removeItem("userToken");
      localStorage.removeItem("userProfile");
      toast({ title: "ออกจากระบบแล้ว", description: "คุณได้ออกจากระบบเรียบร้อย" });
      navigate("/login", { replace: true });
      setLoggingOut(false);
    }
  };

  /* ------------------------------ UI ----------------------------- */
  const nameHint =
    available === null
      ? "ยาว 2–30 ตัวอักษร • ต้องไม่ซ้ำกับผู้อื่น"
      : available
      ? "ชื่อนี้สามารถใช้ได้"
      : "ชื่อนี้ถูกใช้แล้ว";

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="container max-w-md mx-auto px-4 py-6">
        <h1 className="text-2xl font-bold text-foreground mb-6">Settings</h1>

        <div className="space-y-6">
          {/* Profile */}
          <Card className="p-6">
            <h2 className="text-lg font-semibold mb-2">โปรไฟล์</h2>

            <div className="space-y-2 mb-4">
              <Label htmlFor="display-name">ชื่อแสดงผล</Label>
              <div className="flex gap-2">
                <Input
                  id="display-name"
                  value={displayName}
                  onChange={(e) => {
                    setDisplayNameState(e.target.value);
                    setAvailable(null);
                  }}
                  placeholder="ตั้งชื่อที่จะแสดงต่อผู้อื่น"
                  maxLength={30}
                />
                <Button variant="outline" onClick={handleCheckName} disabled={checking}>
                  {checking ? "กำลังตรวจ..." : "ตรวจสอบ"}
                </Button>
                <Button onClick={handleSaveName} disabled={checking}>
                  บันทึกชื่อ
                </Button>
              </div>
              <div className={`text-xs ${available ? "text-green-600" : available === false ? "text-red-600" : "text-muted-foreground"}`}>
                {available && <CheckCircle2 className="inline w-4 h-4 mr-1" />}
                {nameHint}
              </div>
            </div>

            <div className="flex items-center gap-3 mb-3">
              <div className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center text-3xl">
                {avatars.find((a) => a.id === selectedAvatarId)?.emoji ?? "🙂"}
              </div>
              <div>
                <div className="font-medium">{displayName || "User"}</div>
                <div className="text-xs text-muted-foreground">กำลังใช้งาน</div>
              </div>
            </div>

            <AvatarSelector
              value={selectedAvatarId}
              onChange={handleAvatarChange}
              showPreview
              columns={6}
            />

            <Button
              variant="outline"
              onClick={randomizeAvatar}
              className="w-full flex items-center gap-2 mt-4"
            >
              <Shuffle className="w-4 h-4" />
              สุ่ม Avatar
            </Button>
          </Card>

          {/* Theme */}
          <Card className="p-6">
            <h2 className="text-lg font-semibold mb-4">เปลี่ยนธีมสี</h2>
            <div className="space-y-3">
              {themes.map((theme) => (
                <div
                  key={theme.id}
                  className={`p-3 rounded-lg border-2 cursor-pointer transition-colors ${
                    selectedTheme.id === theme.id ? "border-primary" : "border-border"
                  }`}
                  onClick={() => setSelectedTheme(theme)}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium">{theme.name}</span>
                    <div className="flex gap-1">
                      {theme.colors.map((c, i) => (
                        <div key={i} className="w-6 h-6 rounded-full border border-border" style={{ backgroundColor: c }} />
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Privacy */}
          <Card className="p-6">
            <h2 className="text-lg font-semibold mb-4">ตั้งค่าความเป็นส่วนตัว</h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label htmlFor="allow-chat">อนุญาตให้คนอื่นเริ่มแชท</Label>
                <Switch id="allow-chat" checked={allowChat} onCheckedChange={setAllowChat} />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="notifications">แจ้งเตือน</Label>
                <Switch id="notifications" checked={notifications} onCheckedChange={setNotifications} />
              </div>
              <div className="space-y-2">
                <Label>ล้างแชทอัตโนมัติ</Label>
                <Select value={autoDeleteDays} onValueChange={setAutoDeleteDays}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="7">7 วัน</SelectItem>
                    <SelectItem value="30">30 วัน</SelectItem>
                    <SelectItem value="90">90 วัน</SelectItem>
                    <SelectItem value="never">ไม่ลบ</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </Card>

          {/* Account / Language */}
          <Card className="p-6">
            <h2 className="text-lg font-semibold mb-4">ข้อมูลบัญชี</h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">ภาษา</span>
                <Select value={language} onValueChange={setLanguage}>
                  <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="th">ไทย</SelectItem>
                    <SelectItem value="en">English</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Separator />
              <div className="space-y-2">
                <Button variant="outline" onClick={saveSettings} className="w-full">บันทึกการตั้งค่า</Button>
                <Button variant="outline" onClick={clearData} className="w-full flex items-center gap-2">
                  <Trash2 className="w-4 h-4" />
                  ล้างข้อมูลโพสต์และแชท
                </Button>
                <Button variant="outline" onClick={resetSettings} className="w-full">รีเซ็ตการตั้งค่า</Button>
                <Button variant="destructive" onClick={handleLogout} className="w-full flex items-center gap-2 disabled:opacity-70" disabled={loggingOut}>
                  <LogOut className="w-4 h-4" />
                  {loggingOut ? "กำลังออกจากระบบ..." : "ออกจากระบบ"}
                </Button>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Settings;
