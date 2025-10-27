// src/pages/Register.tsx
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import supabase from "@/lib/supabaseClient";
import { AuthError, AuthResponse, Provider } from "@supabase/supabase-js";

import { Button } from "@/components/ui/button";
import { FaFacebook, FaXTwitter } from "react-icons/fa6";
import { FcGoogle } from "react-icons/fc";
import heroImage from "@/assets/hero-image.jpg";

// ---- Types ----
type UserSettings = {
  avatar?: { name?: string; emoji?: string; url?: string | null };
  theme?: { id?: string; colors?: string[] };
};

type ProfilePayload = {
  id: string;
  display_name: string;
  avatar_emoji: string;
  avatar_url: string | null;
  theme_id: string;
  theme_colors: string[];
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

/** เติมโปรไฟล์เฉพาะเมื่อมี session */
async function seedProfileIfPossible(): Promise<void> {
  const { data, error } = await supabase.auth.getSession();
  if (error) {
    console.warn("getSession error:", error);
    return;
  }

  const uid = data?.session?.user?.id;
  if (!uid) return;

  const ls = readUserSettings<UserSettings>({});
  const payload: ProfilePayload = {
    id: uid,
    display_name: ls.avatar?.name ?? "User",
    avatar_emoji: ls.avatar?.emoji ?? "🙂",
    avatar_url: ls.avatar?.url ?? null,
    theme_id: ls.theme?.id ?? "cozy-beige",
    theme_colors: ls.theme?.colors ?? [
      "#FDF6EC",
      "#9BC995",
      "#444444",
      "#FFE5B4",
    ],
  };

  const { error: upsertErr } = await supabase
    .from("profiles")
    .upsert(payload, { onConflict: "id" });

  if (upsertErr) {
    console.warn("profiles upsert error:", upsertErr);
  }
}

const Register = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const showError = (error: AuthError) => {
    setErrMsg(`${error.message} (code: ${error.code})`);
  };

  // สมัครด้วยอีเมล/รหัสผ่าน
  const handleRegisterWithEmail = async (): Promise<void> => {
    setErrMsg(null);
    setLoading(true);

    const email = prompt("กรอกอีเมล");
    const password = prompt("กรอกรหัสผ่าน (อย่างน้อย 6 ตัว)");

    if (!email || !password) {
      setLoading(false);
      return;
    }

    if (!/.+@.+\..+/.test(email)) {
      setLoading(false);
      setErrMsg("อีเมลไม่ถูกต้อง");
      return;
    }

    if (password.length < 6) {
      setLoading(false);
      setErrMsg("รหัสผ่านต้องยาวอย่างน้อย 6 ตัว");
      return;
    }

    const { data, error }: AuthResponse = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/login`,
      },
    });

    setLoading(false);

    if (error) {
      showError(error);
      return;
    }

    if (data?.user?.id) {
      await seedProfileIfPossible();
    }

    alert("สมัครสมาชิกสำเร็จ! โปรดยืนยันอีเมลก่อนเข้าสู่ระบบ");
    navigate("/login");
  };

  // สมัครด้วย Provider (Facebook / Twitter / Google)
  const handleRegisterWithProvider = async (
    provider: Provider
  ): Promise<void> => {
    setErrMsg(null);
    setLoading(true);

    const { error }: { error: AuthError | null } =
      await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${window.location.origin}/dashboard`,
        },
      });

    setLoading(false);
    if (error) {
      showError(error);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-mood">
      <div className="relative overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-20"
          style={{ backgroundImage: `url(${heroImage})` }}
        />
        <div className="relative container mx-auto px-4 py-20">
          <div className="max-w-xl mx-auto bg-white/80 backdrop-blur-md p-10 rounded-xl shadow-lg">
            <h1 className="text-4xl font-bold text-center text-foreground mb-6">
              สมัครสมาชิก MoodBuddy
            </h1>

            {errMsg && (
              <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-md p-2 mb-4">
                {errMsg}
              </div>
            )}

            <div className="space-y-4">
              <Button
                onClick={() => handleRegisterWithProvider("facebook")}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                disabled={loading}
              >
                <FaFacebook className="mr-2" /> สมัครด้วย Facebook
              </Button>

              <Button
                onClick={() => handleRegisterWithProvider("twitter")}
                className="w-full bg-black text-white"
                disabled={loading}
              >
                <FaXTwitter className="mr-2" /> สมัครด้วย X (Twitter)
              </Button>

              <Button
                onClick={handleRegisterWithEmail}
                variant="outline"
                className="w-full"
                disabled={loading}
              >
                สมัครด้วย Email
              </Button>

              <Button
                onClick={() => handleRegisterWithProvider("google")}
                className="w-full text-white hover:bg-red-700"
                style={{ backgroundColor: "#DB4437" }}
                disabled={loading}
              >
                <FcGoogle className="mr-2" /> สมัครด้วย Google
              </Button>
            </div>

            <p className="mt-6 text-sm text-center text-muted-foreground">
              มีบัญชีอยู่แล้ว?{" "}
              <a href="/login" className="text-blue-600 hover:underline">
                เข้าสู่ระบบ
              </a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
