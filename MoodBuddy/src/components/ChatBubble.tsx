import React, { useEffect, useState, useMemo } from "react";
import supabase from "@/lib/supabaseClient";

export interface ChatBubbleProps {
  id?: string;
  message: string;
  isOwn: boolean;
  timestamp: Date;
  senderName?: string;     // ใช้แสดงชื่อฝั่งซ้าย (คู่สนทนา)
  avatarEmoji?: string;    // ของคู่สนทนา (ซ้าย) - ถ้าส่งมาก็ใช้เลย
  avatarUrl?: string;      // ของคู่สนทนา (ซ้าย) - ถ้าส่งมาก็ใช้เลย
}

type ProfileRow = {
  id: string;
  display_name: string | null;
  avatar_emoji: string | null;
  avatar_url: string | null;
};

type MyAvatar = { emoji?: string; url?: string };

function readMyAvatarFromSettings(): MyAvatar {
  try {
    const raw = localStorage.getItem("userSettings");
    if (!raw) return {};
    const settings = JSON.parse(raw);
    return {
      emoji: settings?.avatar?.emoji as string | undefined,
      url: settings?.avatar?.url as string | undefined,
    };
  } catch {
    return {};
  }
}

const ChatBubble: React.FC<ChatBubbleProps> = ({
  message,
  isOwn,
  timestamp,
  senderName,
  avatarEmoji,
  avatarUrl,
}) => {
  const timeText = useMemo(() => {
    try {
      return timestamp.toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" });
    } catch {
      return "";
    }
  }, [timestamp]);

  // avatar ของ "ฉัน" (ฝั่งขวา) — โหลดจากโปรไฟล์ตัวเอง, fallback = localStorage
  const [myAvatar, setMyAvatar] = useState<MyAvatar>(() => readMyAvatarFromSettings());

  useEffect(() => {
    if (!isOwn) return;

    let mounted = true;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    const refreshFromLocal = () => setMyAvatar(readMyAvatarFromSettings());

    (async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) {
        refreshFromLocal();
        return;
      }
      const userId = auth.user.id;

      const { data } = await supabase
        .from("profiles")
        .select("avatar_emoji, avatar_url")
        .eq("id", userId)
        .maybeSingle<Pick<ProfileRow, "avatar_emoji" | "avatar_url">>();

      if (mounted) {
        if (data) {
          setMyAvatar({
            emoji: data.avatar_emoji ?? undefined,
            url: data.avatar_url ?? undefined,
          });
        } else {
          refreshFromLocal();
        }
      }

      // ฟัง realtime เมื่อโปรไฟล์ฉันอัปเดต
      channel = supabase
        .channel(`me-profile-${userId}`)
        .on<ProfileRow>(
          "postgres_changes",
          { event: "UPDATE", schema: "public", table: "profiles", filter: `id=eq.${userId}` },
          (payload) => {
            setMyAvatar({
              emoji: payload.new?.avatar_emoji ?? undefined,
              url: payload.new?.avatar_url ?? undefined,
            });
          }
        )
        .subscribe();
    })();

    return () => {
      mounted = false;
      if (channel) supabase.removeChannel(channel);
    };
  }, [isOwn]);

  // ซ้าย = คู่สนทนา / ขวา = ฉัน (สำหรับคู่สนทนา เราเชื่อข้อมูลที่ ChatPage ส่งมา)
  const leftEmoji = avatarEmoji ?? "🙂";
  const leftUrl = avatarUrl;
  const rightEmoji = myAvatar.emoji ?? "🙂";
  const rightUrl = myAvatar.url;

  return (
    <div className={`flex items-end gap-2 ${isOwn ? "justify-end" : "justify-start"}`}>
      {!isOwn && (
        <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center overflow-hidden shrink-0">
          {leftUrl ? (
            <img src={leftUrl} alt="avatar" className="w-full h-full object-cover" />
          ) : (
            <span className="text-base">{leftEmoji}</span>
          )}
        </div>
      )}

      <div className={`max-w-[75%] ${isOwn ? "text-right" : "text-left"}`}>
        {!isOwn && senderName && (
          <div className="text-xs text-muted-foreground mb-1">{senderName}</div>
        )}
        <div
          className={[
            "rounded-2xl px-3 py-2 text-sm leading-relaxed break-words whitespace-pre-wrap",
            isOwn
              ? "bg-primary text-primary-foreground rounded-br-sm"
              : "bg-muted text-foreground rounded-bl-sm",
          ].join(" ")}
        >
          {message}
        </div>
        <div className="text-[10px] text-muted-foreground mt-1">{timeText}</div>
      </div>

      {isOwn && (
        <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center overflow-hidden shrink-0">
          {rightUrl ? (
            <img src={rightUrl} alt="my avatar" className="w-full h-full object-cover" />
          ) : (
            <span className="text-base">{rightEmoji}</span>
          )}
        </div>
      )}
    </div>
  );
};

export default ChatBubble;
