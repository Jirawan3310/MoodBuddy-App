// src/pages/ChatPage.tsx
import { useState, useEffect, useRef, useContext, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { ArrowLeft, Send, AlertTriangle, X } from "lucide-react";
import ChatBubble from "@/components/ChatBubble";
import { useNavigate, useLocation } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import supabase from "@/lib/supabaseClient";
import { NotificationContext } from "@/components/NavigativeLayout";

import type {
  PostgrestResponse,
  PostgrestSingleResponse,
  RealtimePostgresInsertPayload,
  RealtimeChannel,
} from "@supabase/supabase-js";

/* ----------------------- DB Rows ----------------------- */
type ProfileRow = {
  id: string;
  display_name: string | null;
  avatar_emoji: string | null;
  avatar_url: string | null;
};

type ParticipantRow = {
  room_id: string;
  user_id: string;
};

type MessageRow = {
  id: string;
  room_id: string;
  sender_id: string;
  text: string;
  created_at: string;
};

/* ----------------------- UI Models --------------------- */
interface ChatMessage {
  id: string;
  message: string;
  isOwn: boolean;
  timestamp: Date;
  senderName?: string;
  avatarEmoji?: string;
  avatarUrl?: string;
}

interface ChatRoom {
  id: string;
  partnerName: string;
  lastMessage: string;
  lastMessageTime: Date;
  unreadCount: number;
  partnerAvatarEmoji?: string;
  partnerAvatarUrl?: string;
}

/* ----------------------- RPC helpers ------------------- */
const rpcScalar = async <T,>(fn: string, args?: Record<string, unknown>) =>
  (await supabase.rpc(fn, args)) as PostgrestSingleResponse<T>;
const rpcList = async <T,>(fn: string, args?: Record<string, unknown>) =>
  (await supabase.rpc(fn, args)) as PostgrestResponse<T>;

const ChatPage = () => {
  const [activeChat, setActiveChat] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [chatRooms, setChatRooms] = useState<ChatRoom[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messageChannelRef = useRef<RealtimeChannel | null>(null);

  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const { setChatNotification } = useContext(NotificationContext);

  /* ---------- my avatar จาก settings ---------- */
  const getMyAvatar = useCallback(() => {
    try {
      const raw = localStorage.getItem("userSettings");
      if (!raw) return { emoji: undefined, url: undefined } as {
        emoji?: string;
        url?: string;
      };
      const s = JSON.parse(raw);
      return {
        emoji: s?.avatar?.emoji as string | undefined,
        url: s?.avatar?.url as string | undefined,
      };
    } catch {
      return { emoji: undefined, url: undefined };
    }
  }, []);
  const myAvatar = getMyAvatar();

  /* ---------- โหลดรายการห้องของฉัน ---------- */
  const loadRooms = useCallback(async () => {
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      setChatRooms([]);
      return;
    }

    const myPartsRes: PostgrestResponse<Pick<ParticipantRow, "room_id">> =
      await supabase
        .from("chat_participants")
        .select("room_id")
        .eq("user_id", auth.user.id);

    if (myPartsRes.error) {
      toast({
        title: "โหลดห้องไม่สำเร็จ",
        description: myPartsRes.error.message,
        variant: "destructive",
      });
      return;
    }

    const roomIds = (myPartsRes.data ?? []).map((p) => p.room_id);
    const rooms: ChatRoom[] = [];

    for (const rid of roomIds) {
      // หา partner (อีกหนึ่งคนในห้อง)
      const otherRes: PostgrestSingleResponse<Pick<ParticipantRow, "user_id">> =
        await supabase
          .from("chat_participants")
          .select("user_id")
          .eq("room_id", rid)
          .neq("user_id", auth.user.id)
          .maybeSingle();

      let partnerName = "เพื่อน";
      let partnerAvatarEmoji: string | undefined = "🙂";
      let partnerAvatarUrl: string | undefined;

      if (otherRes.data?.user_id) {
        const profRes: PostgrestSingleResponse<
          Pick<ProfileRow, "display_name" | "avatar_emoji" | "avatar_url">
        > = await supabase
          .from("profiles")
          .select("display_name, avatar_emoji, avatar_url")
          .eq("id", otherRes.data.user_id)
          .maybeSingle();

        if (profRes.data) {
          partnerName = profRes.data.display_name ?? partnerName;
          partnerAvatarEmoji = profRes.data.avatar_emoji ?? partnerAvatarEmoji;
          partnerAvatarUrl = profRes.data.avatar_url ?? undefined;
        }
      }

      const lastMsgRes: PostgrestSingleResponse<
        Pick<MessageRow, "text" | "created_at">
      > = await supabase
        .from("chat_messages")
        .select("text, created_at")
        .eq("room_id", rid)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      rooms.push({
        id: rid,
        partnerName,
        lastMessage: lastMsgRes.data?.text ?? "",
        lastMessageTime: lastMsgRes.data?.created_at
          ? new Date(lastMsgRes.data.created_at)
          : new Date(0),
        unreadCount: 0,
        partnerAvatarEmoji,
        partnerAvatarUrl,
      });
    }

    rooms.sort((a, b) => b.lastMessageTime.getTime() - a.lastMessageTime.getTime());
    setChatRooms(rooms);
  }, [toast]);

  /* ---------- เปิดห้อง: โหลดข้อความ + partner profile ---------- */
  const openChat = useCallback(
    async (chatId: string) => {
      setActiveChat(chatId);

      if (messageChannelRef.current) {
        supabase.removeChannel(messageChannelRef.current);
        messageChannelRef.current = null;
      }

      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return;

      // หา partner
      const otherRes: PostgrestSingleResponse<Pick<ParticipantRow, "user_id">> =
        await supabase
          .from("chat_participants")
          .select("user_id")
          .eq("room_id", chatId)
          .neq("user_id", auth.user.id)
          .maybeSingle();

      let partnerName = "เพื่อน";
      let partnerAvatarEmoji: string | undefined = "🙂";
      let partnerAvatarUrl: string | undefined;

      if (otherRes.data?.user_id) {
        const profRes: PostgrestSingleResponse<
          Pick<ProfileRow, "display_name" | "avatar_emoji" | "avatar_url">
        > = await supabase
          .from("profiles")
          .select("display_name, avatar_emoji, avatar_url")
          .eq("id", otherRes.data.user_id)
          .maybeSingle();

        if (profRes.data) {
          partnerName = profRes.data.display_name ?? partnerName;
          partnerAvatarEmoji = profRes.data.avatar_emoji ?? partnerAvatarEmoji;
          partnerAvatarUrl = profRes.data.avatar_url ?? undefined;
        }
      }

      // โหลดข้อความด้วย RPC ที่ทำไว้: list_messages(p_room_id uuid, p_limit int)
      // ❗️ หมายเหตุ: ถ้า RPC นี้ยังไม่ได้สร้าง มันจะ Error
      const rowsRes = await rpcList<MessageRow>("list_messages", {
        p_room_id: chatId,
        p_limit: 200,
      });
      if (rowsRes.error) {
        toast({
          title: "โหลดข้อความไม่สำเร็จ",
          description: rowsRes.error.message,
          variant: "destructive",
        });
        return;
      }

      const mapped: ChatMessage[] = (rowsRes.data ?? []).map((r) => {
        const isOwn = r.sender_id === auth.user!.id;
        return {
          id: r.id,
          message: r.text,
          isOwn,
          timestamp: new Date(r.created_at),
          senderName: isOwn ? undefined : partnerName,
          avatarEmoji: isOwn ? myAvatar.emoji : partnerAvatarEmoji,
          avatarUrl: isOwn ? myAvatar.url : partnerAvatarUrl,
        };
      });
      setMessages(mapped);

      // subscribe ข้อความเข้าใหม่
      messageChannelRef.current = supabase
        .channel(`room-${chatId}`)
        .on<MessageRow>(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "chat_messages",
            filter: `room_id=eq.${chatId}`,
          },
          (payload: RealtimePostgresInsertPayload<MessageRow>) => {
            const r = payload.new;
            const isOwn = r.sender_id === auth.user!.id;
            setMessages((prev) => [
              ...prev,
              {
                id: r.id,
                message: r.text,
                isOwn,
                timestamp: new Date(r.created_at),
                senderName: isOwn ? undefined : partnerName,
                avatarEmoji: isOwn ? myAvatar.emoji : partnerAvatarEmoji,
                avatarUrl: isOwn ? myAvatar.url : partnerAvatarUrl,
              },
            ]);
            setChatRooms((prev) =>
              prev.map((room) =>
                room.id === chatId
                  ? { ...room, lastMessage: r.text, lastMessageTime: new Date(r.created_at) }
                  : room
              )
            );
          }
        )
        .subscribe();
    },
    [myAvatar, toast]
  );
    
  /* ---------- สร้าง/เปิดห้องด้วย partnerId (uuid) ---------- */
  const startNewChatById = useCallback(
    async (partnerId: string) => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) {
        toast({ title: "ต้องเข้าสู่ระบบก่อน", variant: "destructive" });
        return;
      }

      // ต้องมีฟังก์ชัน RPC: public.get_or_create_direct_room(partner_id uuid)
      const { data: roomId, error: roomErr } = await rpcScalar<string>(
        "get_or_create_direct_room",
        { partner_id: partnerId }
      );
      if (roomErr || !roomId) {
        toast({
          title: "สร้าง/เปิดห้องไม่สำเร็จ",
          description: String(roomErr?.message ?? "unknown error"),
          variant: "destructive",
        });
        return;
      }

      await loadRooms();
      setActiveChat(roomId);
      setChatNotification?.(false);
      // เปิดโหลดข้อความเลย
      await openChat(roomId);
    },
    // ✅ แก้ไขที่นี่: เพิ่ม 'openChat' เข้าไปใน array
    [loadRooms, setChatNotification, toast, openChat]
  );

  /* ---------- ส่งข้อความ ---------- */
  const sendMessage = async () => {
    if (!newMessage.trim() || !activeChat) return;

    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      toast({ title: "ต้องเข้าสู่ระบบก่อน", variant: "destructive" });
      return;
    }

    const text = newMessage.trim();
    setNewMessage("");

    // ❗️ หมายเหตุ: ถ้า RPC 'send_message' ยังไม่ได้สร้าง มันจะ Error
    const { error: sendErr } = await rpcScalar<string>("send_message", {
      p_room_id: activeChat,
      p_text: text,
    });
    if (sendErr) {
      toast({
        title: "ส่งข้อความไม่สำเร็จ",
        description: sendErr.message,
        variant: "destructive",
      });
      setNewMessage(text);
      return;
    }
  };

  /* ---------- ปิดห้อง ---------- */
  const endChat = () => {
    if (!activeChat) return;
    setActiveChat(null);
    setMessages([]);
    if (messageChannelRef.current) {
      supabase.removeChannel(messageChannelRef.current);
      messageChannelRef.current = null;
    }
    toast({ title: "จบการสนทนา", description: "ห้องแชทถูกปิดแล้ว" });
  };

  /* ---------- เริ่มต้น: โหลดห้อง + รับ startNewChat จาก Community ---------- */
  useEffect(() => {
    void loadRooms();

    const s = location.state as
      | {
          startNewChat?: boolean;
          partnerId?: string; // ✅ ต้องส่ง uuid มาจริงจาก Community
          partnerName?: string;
          partnerAvatarEmoji?: string;
          partnerAvatarUrl?: string;
        }
      | undefined;

    if (s?.startNewChat && s?.partnerId) {
      setChatNotification?.(false);
      void startNewChatById(s.partnerId);
      history.replaceState({}, "");
    } else {
      setChatNotification?.(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // เราจงใจให้ทำงานแค่ครั้งแรกที่เข้าหน้านี้

  /* ---------- auto scroll ---------- */
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  /* ------------------------------ UI ------------------------------ */
  if (activeChat) {
    const currentRoom = chatRooms.find((room) => room.id === activeChat);

    return (
      <div className="min-h-screen bg-background flex flex-col">
        {/* Header */}
        <div className="bg-card border-b border-border p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => setActiveChat(null)}>
              <ArrowLeft className="w-4 h-4" />
            </Button>

            <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center overflow-hidden">
              {currentRoom?.partnerAvatarUrl ? (
                <img
                  src={currentRoom.partnerAvatarUrl}
                  alt="partner"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-base">{currentRoom?.partnerAvatarEmoji ?? "🙂"}</span>
              )}
            </div>

            <div>
              <h2 className="font-semibold text-foreground">{currentRoom?.partnerName}</h2>
              <p className="text-xs text-muted-foreground">ออนไลน์</p>
            </div>
          </div>

          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={() => toast({ title: "รายงานส่งแล้ว", variant: "destructive" })}>
              <AlertTriangle className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="sm" onClick={endChat} className="text-destructive">
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((m) => (
            <ChatBubble key={m.id} {...m} />
          ))}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="p-4 border-t border-border">
          <div className="flex gap-2">
            <Input
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="พิมพ์ข้อความ..."
              onKeyDown={(e) => e.key === "Enter" && void sendMessage()}
              className="flex-1"
            />
            <Button onClick={() => void sendMessage()} disabled={!newMessage.trim()}>
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // รายการห้อง
  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="container max-w-md mx-auto px-4 py-6">
        <h1 className="text-2xl font-bold text-foreground mb-6">Chat</h1>

        {chatRooms.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground mb-4">ยังไม่มีการสนทนา</p>
            <Button onClick={() => navigate("/community")}>ไปหาเพื่อนคุยใน Community</Button>
          </div>
        ) : (
          <div className="space-y-3">
            {chatRooms.map((room) => (
              <Card
                key={room.id}
                className="p-4 cursor-pointer hover:bg-accent/50 transition-colors"
                onClick={() => void openChat(room.id)}
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-secondary flex items-center justify-center overflow-hidden">
                    {room.partnerAvatarUrl ? (
                      <img
                        src={room.partnerAvatarUrl}
                        alt="partner"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-sm">{room.partnerAvatarEmoji ?? "🙂"}</span>
                    )}
                  </div>

                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-medium text-foreground">{room.partnerName}</h3>
                      {room.unreadCount > 0 && (
                        <span className="bg-red-500 text-white text-xs px-2 py-0.5 rounded-full">
                          {room.unreadCount}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground truncate">
                      {room.lastMessage}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {room.lastMessageTime.toLocaleTimeString("th-TH", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ChatPage;