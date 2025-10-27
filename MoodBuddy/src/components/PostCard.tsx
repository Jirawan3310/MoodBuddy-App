// src/components/PostCard.tsx
import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Heart, MessageCircle } from "lucide-react";
import supabase from "@/lib/supabaseClient";

/** ---------- Props ---------- */
export interface PostCardProps {
  id: string;
  content: string;
  emotion: string;
  emotionIcon: string;
  authorName: string;      // ← ใช้ชื่อผู้เขียนจาก profiles
  likes: number;
  allowChat: boolean;
  onStartChat: (postId: string) => void;
  /** Avatar ของผู้เขียนโพสต์ */
  avatarEmoji?: string;
  avatarUrl?: string;
  /** เวลาโพสต์ (ไม่บังคับ) — number (epoch ms) | ISO string | Date */
  createdAt?: number | string | Date;
}

/** ---------- Type สำหรับ payload realtime ---------- */
type CommunityPostLikeCounter = {
  id: string;
  likes: number;
};

const PostCard = ({
  id,
  content,
  emotion,
  emotionIcon,
  authorName,
  likes,
  allowChat,
  onStartChat,
  avatarEmoji,
  avatarUrl,
  createdAt,
}: PostCardProps) => {
  const [liked, setLiked] = useState(false);
  const [currentLikes, setCurrentLikes] = useState(likes);
  const [pending, setPending] = useState(false); // กันการกดรัว

  // แปลง/ฟอร์แมตเวลาแสดงผล (ถ้าไม่ได้ส่งมา จะใช้เวลาปัจจุบัน)
  const formattedTime = useMemo(() => {
    const d = createdAt ? new Date(createdAt) : new Date();
    // แสดงรูปแบบสั้น อ่านง่าย เช่น 12 มี.ค. 17:45
    return d.toLocaleString("th-TH", {
      year: "2-digit",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  }, [createdAt]);

  /** ตรวจว่า user ปัจจุบันเคยไลก์โพสต์นี้หรือยัง */
  useEffect(() => {
    let mounted = true;

    (async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return;

      const { count, error } = await supabase
        .from("community_likes")
        .select("post_id", { count: "exact", head: true })
        .eq("post_id", id)
        .eq("user_id", auth.user.id);

      if (!mounted) return;
      if (!error) setLiked((count ?? 0) > 0);
    })();

    return () => {
      mounted = false;
    };
  }, [id]);

  /** Realtime: ฟัง UPDATE likes ของโพสต์นี้ */
  useEffect(() => {
    const channel = supabase
      .channel(`post-${id}`)
      .on<CommunityPostLikeCounter>(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "community_posts",
          filter: `id=eq.${id}`,
        },
        (payload) => {
          const next = (payload.new as CommunityPostLikeCounter)?.likes;
          if (typeof next === "number") setCurrentLikes(next);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [id]);

  /** Toggle like (optimistic UI) + บันทึกลง DB */
  const handleLike = async () => {
    if (pending) return;
    setPending(true);

    const prevLiked = liked;
    const prevCount = currentLikes;
    const nextLiked = !prevLiked;
    const nextCount = prevCount + (prevLiked ? -1 : 1);

    // optimistic
    setLiked(nextLiked);
    setCurrentLikes(nextCount);

    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      setLiked(prevLiked);
      setCurrentLikes(prevCount);
      setPending(false);
      alert("โปรดเข้าสู่ระบบก่อนกดถูกใจ");
      return;
    }

    try {
      if (!prevLiked) {
        // เพิ่ม like
        const { error: e1 } = await supabase
          .from("community_likes")
          .upsert({ post_id: id, user_id: auth.user.id }, { onConflict: "post_id,user_id" });
        if (e1) throw e1;

        const { error: e2 } = await supabase
          .from("community_posts")
          .update({ likes: nextCount })
          .eq("id", id);
        if (e2) throw e2;
      } else {
        // ลบ like
        const { error: e1 } = await supabase
          .from("community_likes")
          .delete()
          .eq("post_id", id)
          .eq("user_id", auth.user.id);
        if (e1) throw e1;

        const { error: e2 } = await supabase
          .from("community_posts")
          .update({ likes: nextCount })
          .eq("id", id);
        if (e2) throw e2;
      }
    } catch (err) {
      console.error("like error:", err);
      // revert เมื่อ error
      setLiked(prevLiked);
      setCurrentLikes(prevCount);
      alert("ไม่สามารถอัปเดตถูกใจได้ กรุณาลองใหม่อีกครั้ง");
    } finally {
      setPending(false);
    }
  };

  /** สีพื้นหลังตามอารมณ์ */
  const getEmotionColor = () => {
    switch (emotion) {
      case "happy": return "bg-emotion-happy";
      case "sad": return "bg-emotion-sad";
      case "angry": return "bg-emotion-angry";
      case "calm": return "bg-emotion-calm";
      case "excited": return "bg-emotion-excited";
      case "tired": return "bg-emotion-tired";
      default: return "bg-card";
    }
  };

  // เลือก avatar ที่จะแสดง
  const showUrl = avatarUrl;
  const showEmoji = avatarEmoji ?? emotionIcon ?? "🙂";

  return (
    <Card className={`relative p-4 ${getEmotionColor()} bg-opacity-20 border-border/50 shadow-sm hover:shadow-md transition-shadow`}>
      {/* เวลาที่มุมขวาบน */}
      <div className="absolute top-2 right-3 text-[11px] leading-none text-muted-foreground">
        {formattedTime}
      </div>

      {/* Header: Avatar + ชื่อผู้เขียน + อารมณ์ */}
      <div className="flex items-start gap-3 mb-3">
        <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center overflow-hidden">
          {showUrl ? (
            <img src={showUrl} alt="avatar" className="w-full h-full object-cover" />
          ) : (
            <span className="text-lg">{showEmoji}</span>
          )}
        </div>
        <div className="flex-1">
          <h4 className="font-medium text-foreground">{authorName}</h4>
          <span className="text-xs text-muted-foreground">อารมณ์: {emotion}</span>
        </div>
      </div>

      {/* Content */}
      <p className="text-foreground mb-4 leading-relaxed">{content}</p>

      {/* Actions */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleLike}
            disabled={pending}
            className={`flex items-center gap-1 ${liked ? "text-destructive" : "text-muted-foreground"}`}
          >
            <Heart className={`w-4 h-4 ${liked ? "fill-current" : ""}`} />
            <span className="text-sm">{currentLikes}</span>
          </Button>
        </div>

        {allowChat && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => onStartChat(id)}
            className="flex items-center gap-1"
          >
            <MessageCircle className="w-4 h-4" />
            <span className="text-sm">เริ่มแชท</span>
          </Button>
        )}
      </div>
    </Card>
  );
};

export default PostCard;
