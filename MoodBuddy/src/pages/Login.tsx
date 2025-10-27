// src/pages/Login.tsx
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import supabase from "@/lib/supabaseClient";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { Heart, Sparkles } from "lucide-react";
import { FaFacebook, FaTwitter, FaGoogle } from "react-icons/fa";

type OAuthProvider = "google" | "facebook" | "twitter";

/** ---------- Helpers (อ่านค่าตั้งต้นจาก local) ---------- */
type Theme = { id: string; name?: string; colors: string[] };
type AvatarInfo = { id?: string; name?: string; emoji?: string; url?: string | null };

type UserSettings = {
  avatar?: AvatarInfo;
  theme?: Theme;
};

function readUserSettings<T>(fallback: T): T {
  try {
    const raw = localStorage.getItem("userSettings");
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

/** ---------- สร้าง/อัปเดตโปรไฟล์ให้ตรง SQL (profiles) ---------- */
async function ensureProfileForUser(userId: string) {
  // อ่านค่าจาก local ไว้เป็นค่าเริ่มต้น
  const ls = readUserSettings<UserSettings>({});
  const avatarName = ls.avatar?.name ?? "User";
  const avatarEmoji = ls.avatar?.emoji ?? "🙂";
  const themeId = ls.theme?.id ?? "cozy-beige";
  const themeColors = ls.theme?.colors ?? ["#FDF6EC", "#9BC995", "#444444", "#FFE5B4"];

  // ตรวจว่ามีอยู่แล้วไหม (ไม่ critical ถ้า error)
  const { error: qerr } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", userId)
    .maybeSingle();
  if (qerr) console.warn("query profiles error:", qerr);

  // ใช้ upsert; RLS บังคับว่า id ต้องเท่ากับ auth.uid()
  const { error: uerr } = await supabase.from("profiles").upsert({
    id: userId,
    display_name: avatarName,
    avatar_emoji: avatarEmoji,
    avatar_url: null as string | null,
    theme_id: themeId,
    theme_colors: themeColors,
  });
  if (uerr) console.error("upsert profiles error:", uerr);
}

const Login = () => {
  const navigate = useNavigate();

  // form state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // ui state
  const [loading, setLoading] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  /**
   * 1) เช็ค session ตอนเข้าเพจ
   * 2) ฟัง event "auth-user-changed" ที่ AuthProvider broadcast
   */
  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getSession();
      const uid = data.session?.user?.id;
      if (uid) {
        await ensureProfileForUser(uid);
        navigate("/dashboard", { replace: true });
      }
    })();

    const onAuthUserChanged = async () => {
      const { data } = await supabase.auth.getUser();
      const uid = data.user?.id;
      if (uid) {
        await ensureProfileForUser(uid);
        navigate("/dashboard", { replace: true });
      }
    };

    window.addEventListener("auth-user-changed", onAuthUserChanged);
    return () => window.removeEventListener("auth-user-changed", onAuthUserChanged);
  }, [navigate]);

  const handleLogin = async () => {
    setErrMsg(null);
    if (!email || !password) {
      setErrMsg("กรุณากรอกอีเมลและรหัสผ่าน");
      return;
    }
    setLoading(true);

    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);

    if (error) {
      setErrMsg(error.message);
      return;
    }

    // email/password ได้ session ทันที → upsert โปรไฟล์ + broadcast ให้ทุกหน้า
    const uid = data.user?.id;
    if (uid) {
      await ensureProfileForUser(uid);
      window.dispatchEvent(new Event("auth-user-changed"));
    }

    navigate("/dashboard", { replace: true });
  };

  const handleSignUp = () => {
    navigate("/register");
  };

  const loginWithProvider = async (provider: OAuthProvider) => {
    setErrMsg(null);
    setLoading(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        // ปรับเป็น callback URL ของโปรเจ็กต์เมื่อ deploy
        redirectTo: window.location.origin,
      },
    });
    setLoading(false);
    if (error) setErrMsg(error.message);
    // สำเร็จแล้ว Supabase จะ redirect -> AuthProvider จะ broadcast -> effect ข้างบนจะ navigate ให้
  };

  return (
    <div className="min-h-screen bg-gradient-mood flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Brand */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="w-12 h-12 bg-gradient-primary rounded-full flex items-center justify-center">
              <Heart className="w-6 h-6 text-white" />
            </div>
            <Sparkles className="w-6 h-6 text-accent animate-pulse" />
          </div>
          <h1 className="text-5xl font-bold bg-gradient-primary bg-clip-text text-transparent">
            MoodBuddy
          </h1>
          <p className="text-muted-foreground mt-2 text-lg">
            บันทึกความรู้สึก เข้าใจตัวเอง
          </p>
        </div>

        <Card className="shadow-xl border border-border/30 bg-card/95 backdrop-blur-md rounded-2xl">
          <CardHeader className="space-y-1 text-center">
            <CardTitle className="text-3xl font-bold text-foreground">
              ยินดีต้อนรับกลับ
            </CardTitle>
            <CardDescription className="text-muted-foreground text-base">
              เข้าสู่พื้นที่ส่วนตัวของคุณ
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {/* error bar */}
            {errMsg && (
              <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-md p-2">
                {errMsg}
              </div>
            )}

            {/* Email/Password Login */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">อีเมล</label>
              <Input
                type="email"
                placeholder="your@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11"
                disabled={loading}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">รหัสผ่าน</label>
              <div className="relative">
                <Input
                  type={showPassword ? "text" : "password"}
                  placeholder="รหัสผ่านของคุณ"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-11 pr-20"
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-xs px-2 py-1 rounded border"
                >
                  {showPassword ? "ซ่อน" : "แสดง"}
                </button>
              </div>
            </div>

            <Button
              onClick={handleLogin}
              variant="mood"
              size="xl"
              className="w-full"
              disabled={loading}
            >
              {loading ? "กำลังเข้าสู่ระบบ..." : "เข้าสู่ระบบ"}
            </Button>

            {/* Divider */}
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-muted" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 text-muted-foreground">เข้าสู่ระบบด้วย</span>
              </div>
            </div>

            {/* Social Login */}
            <div className="grid grid-cols-2 gap-3">
              <Button
                onClick={() => loginWithProvider("facebook")}
                className="w-full bg-[#1877F2] text-white hover:bg-[#145db2]"
                disabled={loading}
              >
                <FaFacebook className="mr-2" /> Facebook
              </Button>
              <Button
                onClick={() => loginWithProvider("twitter")}
                className="w-full bg-[#1DA1F2] text-white hover:bg-[#0c85d0]"
                disabled={loading}
              >
                <FaTwitter className="mr-2" /> X (Twitter)
              </Button>
              <Button
                onClick={() => loginWithProvider("google")}
                className="w-full bg-[#DB4437] text-white hover:bg-[#c23321]"
                disabled={loading}
              >
                <FaGoogle className="mr-2" /> Google
              </Button>
            </div>

            {/* Signup redirect */}
            <div className="mt-6 text-center">
              <p className="text-sm text-muted-foreground">
                ยังไม่มีบัญชี?{" "}
                <span
                  className="text-primary hover:underline cursor-pointer"
                  onClick={handleSignUp}
                >
                  สมัครสมาชิก
                </span>
              </p>
            </div>

            <p className="text-xs text-center text-muted-foreground mt-6">
              การใช้งานแอปนี้ หมายถึงคุณยอมรับ{" "}
              <span className="text-primary hover:underline cursor-pointer">
                ข้อกำหนดการใช้งาน
              </span>{" "}
              และ{" "}
              <span className="text-primary hover:underline cursor-pointer">
                นโยบายความเป็นส่วนตัว
              </span>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Login;
