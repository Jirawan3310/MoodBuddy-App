import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import supabase from "@/lib/supabaseClient";

export default function AuthCallback() {
  const navigate = useNavigate();

  useEffect(() => {
    (async () => {
      // Supabase สร้าง session ให้เสร็จแล้วหลัง redirect กลับมา
      const { data } = await supabase.auth.getSession();
      navigate(data.session ? "/dashboard" : "/login", { replace: true });
    })();
  }, [navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <p>กำลังเข้าใช้งาน…</p>
    </div>
  );
}
