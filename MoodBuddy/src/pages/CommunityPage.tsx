// src/pages/CommunityPage.tsx
import {
  useState,
  useEffect,
  useContext,
  useCallback,
  useRef,
} from "react";
import { Button } from "@/components/ui/button";
import { RefreshCw, Plus } from "lucide-react";
import PostCard from "@/components/PostCard";
import CreatePost from "@/components/CreatePost";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { NotificationContext } from "@/components/NavigativeLayout";
import supabase from "@/lib/supabaseClient";
import type {
  RealtimeChannel,
  RealtimePostgresChangesPayload,
} from "@supabase/supabase-js";

/* ----------------------------- Types ------------------------------ */
type UserLocal = {
  id: string;
  displayName: string;
  avatarEmoji?: string;
  avatarUrl?: string;
};

type Post = {
  id: string;
  authorId: string;
  content: string;
  emotion: string;
  emotionIcon: string;
  likes: number;
  allowChat: boolean;
  createdAt: number; // epoch ms
};

type PostRow = {
  id: string;
  author_id: string;
  content: string;
  emotion: string | null;
  emotion_icon: string | null;
  likes: number;
  allow_chat: boolean | null;
  created_at: string; // ISO
};

type Profile = {
  id: string;
  display_name: string | null;
  avatar_emoji: string | null;
  avatar_url: string | null;
};

type CreatePostPayload =
  | string
  | { content: string; emotion?: string; emotionIcon?: string };

/* ------------------------- Helpers ------------------------------- */
const readCurrentUserLocal = (): UserLocal => {
  try {
    const raw = localStorage.getItem("userSettings");
    const parsed = raw ? JSON.parse(raw) : {};
    const displayName: string =
      parsed?.profileName || parsed?.avatar?.name || "Me";
    const avatarEmoji: string | undefined = parsed?.avatar?.emoji;
    const avatarUrl: string | undefined = parsed?.avatar?.url ?? undefined;
    return { id: "me", displayName, avatarEmoji, avatarUrl };
  } catch {
    return { id: "me", displayName: "Me" };
  }
};

/* ================================================================== */

const Community = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { setChatNotification } = useContext(NotificationContext);

  const [meLocal, setMeLocal] = useState<UserLocal>(() =>
    readCurrentUserLocal()
  );

  const [posts, setPosts] = useState<Post[]>([]);
  const [profiles, setProfiles] = useState<Record<string, Profile>>({});
  const [showCreatePost, setShowCreatePost] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [isAuthed, setIsAuthed] = useState<boolean>(false);
  const [myId, setMyId] = useState<string | null>(null); // ✅ 1. เพิ่ม state นี้

  // realtime channels
  const rtPostsRef = useRef<RealtimeChannel | null>(null);
  const rtMyProfileRef = useRef<RealtimeChannel | null>(null);

  /** DB -> UI */
  const toUI = useCallback(
    (row: PostRow): Post => ({
      id: row.id,
      authorId: row.author_id,
      content: row.content,
      emotion: row.emotion ?? "happy",
      emotionIcon: row.emotion_icon ?? "😊",
      likes: row.likes,
      allowChat: row.allow_chat ?? true,
      createdAt: new Date(row.created_at).getTime(),
    }),
    []
  );

  /** โหลดโปรไฟล์ของ author หลาย ๆ คน (เติมลง profiles map) */
  const loadProfilesForAuthors = useCallback(
    async (authorIds: string[]) => {
      const uniq = Array.from(new Set(authorIds));
      const missing = uniq.filter((id) => !profiles[id]);
      if (missing.length === 0) return;

      const { data, error } = await supabase
        .from("profiles")
        .select("id, display_name, avatar_emoji, avatar_url")
        .in("id", missing);

      if (error) {
        console.error("load profiles error:", error);
        return;
      }
      const map: Record<string, Profile> = {};
      for (const p of data ?? []) map[p.id] = p as Profile;
      setProfiles((prev) => ({ ...prev, ...map }));
    },
    [profiles]
  );

  /** โหลดโพสต์หลัก */
  const loadPosts = useCallback(async () => {
    const { data: auth } = await supabase.auth.getUser();
    setIsAuthed(!!auth.user);
    setMyId(auth.user?.id ?? null); // ✅ 2. ตั้งค่า myId ที่นี่

    if (!auth.user) {
      // ไม่ล็อกอิน → อ่านจาก local ถ้ามี
      const local: Post[] = JSON.parse(
        localStorage.getItem("communityPosts") || "[]"
      );
      setPosts(local.sort((a, b) => b.createdAt - a.createdAt));
      return;
    }

    const { data, error } = await supabase
      .from("community_posts")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("load community_posts error:", error);
      toast({
        title: "โหลดโพสต์ไม่สำเร็จ",
        description: error.message,
        variant: "destructive",
      });
      return;
    }

    const rows = (data ?? []) as PostRow[];
    setPosts(rows.map(toUI));
    await loadProfilesForAuthors(rows.map((r) => r.author_id));
  }, [toUI, toast, loadProfilesForAuthors]);

  /** สร้างโพสต์ใหม่ */
  const createPost = useCallback(
    async (content: string, emotion: string, emotionIcon: string) => {
      const { data: auth } = await supabase.auth.getUser();

      if (!auth.user) {
        // เก็บ local
        const newPost: Post = {
          id: `me_${Date.now()}`,
          authorId: "me",
          content,
          emotion,
          emotionIcon,
          likes: 0,
          allowChat: true,
          createdAt: Date.now(),
        };
        const saved: Post[] = JSON.parse(
          localStorage.getItem("communityPosts") || "[]"
        );
        localStorage.setItem(
          "communityPosts",
          JSON.stringify([newPost, ...saved])
        );
        setPosts((prev) => [newPost, ...prev]);
        return;
      }

      const { error } = await supabase.from("community_posts").insert({
        author_id: auth.user.id,
        content,
        emotion,
        emotion_icon: emotionIcon,
        allow_chat: true,
        likes: 0,
      });

      if (error) {
        toast({
          title: "โพสต์ไม่สำเร็จ",
          description: error.message,
          variant: "destructive",
        });
        return;
      }

      await loadPosts(); // realtime จะมาอยู่แล้ว แต่อัปเดตทันทีเพื่อ UX
      toast({
        title: "โพสต์แล้ว",
        description: "แชร์ความรู้สึกของคุณเรียบร้อย",
      });
    },
    [toast, loadPosts]
  );

  /** รับจาก CreatePost */
  const handleCreate = useCallback(
    async (payload: CreatePostPayload) => {
      const p =
        typeof payload === "string"
          ? { content: payload, emotion: "happy", emotionIcon: "😊" }
          : {
              content: payload.content,
              emotion: payload.emotion ?? "happy",
              emotionIcon: payload.emotionIcon ?? "😊",
            };

      await createPost(p.content, p.emotion, p.emotionIcon);
      setShowCreatePost(false);
    },
    [createPost]
  );

  /** sync settings (local) */
  useEffect(() => {
    const refreshLocal = () => setMeLocal(readCurrentUserLocal());
    const onCustom = () => refreshLocal();
    const onStorage = (e: StorageEvent) =>
      e.key === "userSettings" && refreshLocal();
    const onVis = () =>
      document.visibilityState === "visible" && refreshLocal();

    refreshLocal();
    window.addEventListener("userSettingsChanged", onCustom as EventListener);
    window.addEventListener("storage", onStorage);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener(
        "userSettingsChanged",
        onCustom as EventListener
      );
      window.removeEventListener("storage", onStorage);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  /** รอบแรก + realtime */
  useEffect(() => {
    void loadPosts();

    (async () => {
      const { data: auth } = await supabase.auth.getUser();
      const myId = auth.user?.id;

      // ----- posts realtime -----
      if (rtPostsRef.current) supabase.removeChannel(rtPostsRef.current);
      const chPosts = supabase
        .channel("realtime-community-posts")
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "community_posts" },
          async (pl: RealtimePostgresChangesPayload<unknown>) => {
            // 🔧 narrow payload types ให้เป็น PostRow | null เสมอก่อนใช้งาน
            const newRow = (pl.new as PostRow) ?? null;
            const oldRow = (pl.old as PostRow) ?? null;

            setPosts((prev) => {
              let next = [...prev];
              if (pl.eventType === "DELETE" && oldRow) {
                next = next.filter((p) => p.id !== oldRow.id);
              } else if (
                (pl.eventType === "INSERT" || pl.eventType === "UPDATE") &&
                newRow
              ) {
                const ui = toUI(newRow);
                const idx = next.findIndex((p) => p.id === ui.id);
                if (idx >= 0) next[idx] = ui;
                else next.unshift(ui);
              }
              next.sort((a, b) => b.createdAt - a.createdAt);
              return next;
            });

            // ✅ ใช้ authorId หลังจาก narrow แล้ว — จะไม่ error
            const authorId = newRow?.author_id;
            if (authorId) {
              await loadProfilesForAuthors([authorId]);
            }
          }
        )
        .subscribe();
      rtPostsRef.current = chPosts;

      // ----- subscribe โปรไฟล์ของฉัน (อัปเดตชื่อ/อวาตาร์ฉันทันที) -----
      if (rtMyProfileRef.current) supabase.removeChannel(rtMyProfileRef.current);
      if (myId) {
        const chMy = supabase
          .channel(`realtime-profile-${myId}`)
          .on<Profile>(
            "postgres_changes",
            {
              event: "UPDATE",
              schema: "public",
              table: "profiles",
              filter: `id=eq.${myId}`,
            },
            (pl) => {
              const p = (pl.new as Profile) ?? null;
              if (p) setProfiles((prev) => ({ ...prev, [p.id]: p }));
            }
          )
          .subscribe();
        rtMyProfileRef.current = chMy;
      }
    })();

    return () => {
      if (rtPostsRef.current) {
        supabase.removeChannel(rtPostsRef.current);
        rtPostsRef.current = null;
      }
      if (rtMyProfileRef.current) {
        supabase.removeChannel(rtMyProfileRef.current);
        rtMyProfileRef.current = null;
      }
    };
  }, [loadPosts, loadProfilesForAuthors, toUI]);

  const handleRefresh = () => {
    setRefreshing(true);
    setTimeout(async () => {
      await loadPosts();
      setRefreshing(false);
      toast({ title: "รีเฟรชสำเร็จ", description: "แสดงโพสต์ใหม่แล้ว" });
    }, 500);
  };

  /** เริ่มแชทกับเจ้าของโพสต์ */
  const handleStartChat = (postId: string) => {
    const post = posts.find((p) => p.id === postId);
    if (!post) return;

    // ✅ 3. เพิ่มเงื่อนไขป้องกันการแชทกับตัวเอง
    if (post.authorId === myId) {
      toast({
        title: "ไม่สามารถแชทกับตัวเองได้",
        description: "นี่คือโพสต์ของคุณเอง",
      });
      return;
    }

    const author = profiles[post.authorId];
    setChatNotification?.(true);
    navigate("/chat", {
      state: {
        startNewChat: true,
        postId,
        partnerId: post.authorId,
        partnerName: author?.display_name || "Anonymous",
        partnerAvatarEmoji: author?.avatar_emoji || meLocal.avatarEmoji,
        partnerAvatarUrl: author?.avatar_url || meLocal.avatarUrl,
      },
    });
  };

  // สำหรับ render: map post -> display data จาก profiles
  const getName = (authorId: string) =>
    profiles[authorId]?.display_name || "Anonymous";
  const getEmoji = (authorId: string) =>
    profiles[authorId]?.avatar_emoji || undefined;
  const getUrl = (authorId: string) =>
    profiles[authorId]?.avatar_url || undefined;

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="container max-w-md mx-auto px-4 py-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-foreground">Community</h1>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              disabled={refreshing}
              className="flex items-center gap-2"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
              รีเฟรช
            </Button>
            <Button
              size="sm"
              onClick={() => setShowCreatePost((s) => !s)}
              className="flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              โพสต์
            </Button>
          </div>
        </div>

        {/* Create Post Section */}
        {showCreatePost && (
          <div className="mb-6">
            <CreatePost onCreate={handleCreate} />
          </div>
        )}

        {/* Posts Feed */}
        <div className="space-y-4">
          {posts.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground">ยังไม่มีโพสต์</p>
              <Button
                variant="outline"
                onClick={() => setShowCreatePost(true)}
                className="mt-4"
              >
                สร้างโพสต์แรก
              </Button>
            </div>
          ) : (
            posts.map((post) => (
              <PostCard
                key={post.id}
                id={post.id}
                content={post.content}
                emotion={post.emotion}
                emotionIcon={post.emotionIcon}
                authorName={getName(post.authorId)} // ใช้ชื่อจาก profiles
                likes={post.likes}
                allowChat={post.allowChat}
                onStartChat={handleStartChat}
                avatarEmoji={getEmoji(post.authorId)}
                avatarUrl={getUrl(post.authorId)}
              />
            ))
          )}
        </div>

        {!isAuthed && (
          <div className="mt-4 text-xs text-muted-foreground">
            *คุณยังไม่ได้ล็อกอิน — โพสต์ที่สร้างจะถูกเก็บไว้ที่อุปกรณ์ของคุณเท่านั้น
          </div>
        )}
      </div>
    </div>
  );
};

export default Community;