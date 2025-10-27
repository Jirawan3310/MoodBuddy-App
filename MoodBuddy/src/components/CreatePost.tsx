// src/components/CreatePost.tsx
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

/* ----------------------------- Types ------------------------------ */
export type CreatePostPayload =
  | string
  | {
      content: string;
      emotion: string;
      emotionIcon: string;
      allowChat?: boolean;
    };

export interface CreatePostProps {
  /** ใช้กับ CommunityPage (แนะนำ) */
  onCreate?: (payload: CreatePostPayload) => void;
  /** เผื่อความเข้ากันได้กับโค้ดเก่า */
  onPostCreated?: (payload: CreatePostPayload) => void;
}

/* --------------------------- Constants ---------------------------- */
const emotions = [
  { value: "happy", label: "มีความสุข", icon: "😊" },
  { value: "sad", label: "เศร้า", icon: "😢" },
  { value: "angry", label: "โกรธ", icon: "😠" },
  { value: "calm", label: "สงบ", icon: "😌" },
  { value: "excited", label: "ตื่นเต้น", icon: "🤗" },
  { value: "tired", label: "เหนื่อย", icon: "😴" },
] as const;

/* =============================== UI ============================== */
const CreatePost = ({ onCreate, onPostCreated }: CreatePostProps) => {
  const { toast } = useToast();
  const [content, setContent] = useState("");
  const [selectedEmotion, setSelectedEmotion] =
    useState<(typeof emotions)[number]>(emotions[0]);
  const [allowChat, setAllowChat] = useState(true);
  const [isPosting, setIsPosting] = useState(false);

  /** ส่ง payload ออกไปให้หน้าพ่อจัดการ (หรือ fallback เก็บ local ให้เข้ากับ Community ชุดใหม่) */
  const emit = (payload: CreatePostPayload) => {
    // ทางหลัก
    if (onCreate) onCreate(payload);
    if (onPostCreated) onPostCreated(payload);

    // Fallback (ไม่มี callback ใด ๆ): เก็บ local ให้ตรงกับ type Post ปัจจุบันของ Community
    if (!onCreate && !onPostCreated) {
      const post = {
        id: Date.now().toString(),
        authorId: "me", // โหมดไม่ล็อกอิน
        content: typeof payload === "string" ? payload : payload.content,
        emotion: typeof payload === "string" ? "happy" : payload.emotion,
        emotionIcon: typeof payload === "string" ? "😊" : payload.emotionIcon,
        likes: 0,
        allowChat: typeof payload === "string" ? true : payload.allowChat ?? true,
        createdAt: Date.now(),
      };
      const existing = JSON.parse(localStorage.getItem("communityPosts") || "[]");
      existing.unshift(post);
      localStorage.setItem("communityPosts", JSON.stringify(existing));
    }
  };

  const handlePost = async () => {
    const body = content.trim();

    if (body.length === 0) {
      toast({
        title: "กรุณาใส่ข้อความ",
        description: "ไม่สามารถโพสต์ข้อความเปล่าได้",
        variant: "destructive",
      });
      return;
    }
    if (body.length > 1000) {
      toast({
        title: "ข้อความยาวเกินไป",
        description: "จำกัดความยาว 1,000 ตัวอักษร",
        variant: "destructive",
      });
      return;
    }

    setIsPosting(true);
    try {
      const payload: CreatePostPayload = {
        content: body,
        emotion: selectedEmotion.value,
        emotionIcon: selectedEmotion.icon,
        allowChat,
      };
      emit(payload);

      // reset form
      setContent("");
      setSelectedEmotion(emotions[0]);
      setAllowChat(true);

      toast({ title: "โพสต์สำเร็จ 🎉", description: "เรื่องราวของคุณถูกเผยแพร่แล้ว" });
    } finally {
      setIsPosting(false);
    }
  };

  return (
    <Card className="p-6 bg-card/80 backdrop-blur-sm">
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-foreground">แบ่งปันเรื่องราวของคุณ</h3>

        <Textarea
          placeholder="เล่าเรื่องราวหรือความรู้สึกของคุณ..."
          value={content}
          onChange={(e) => setContent(e.target.value)}
          className="min-h-[120px] resize-none"
          maxLength={1000}
        />

        <div className="text-xs text-muted-foreground text-right">
          {content.length}/1000 ตัวอักษร
        </div>

        <div className="space-y-3">
          <Label className="text-sm font-medium">เลือกอารมณ์:</Label>
          <div className="grid grid-cols-3 gap-2">
            {emotions.map((emotion) => (
              <Button
                key={emotion.value}
                variant={selectedEmotion.value === emotion.value ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedEmotion(emotion)}
                className="flex items-center gap-2 text-sm"
              >
                <span>{emotion.icon}</span>
                {emotion.label}
              </Button>
            ))}
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <Switch id="allow-chat" checked={allowChat} onCheckedChange={setAllowChat} />
          <Label htmlFor="allow-chat" className="text-sm">
            อนุญาตให้คนอื่นเริ่มแชทกับฉัน
          </Label>
        </div>

        <Button
          onClick={handlePost}
          className="w-full"
          disabled={isPosting || content.trim().length === 0}
        >
          {isPosting ? "กำลังโพสต์..." : "โพสต์"}
        </Button>
      </div>
    </Card>
  );
};

export default CreatePost;
