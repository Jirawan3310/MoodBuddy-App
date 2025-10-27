import { Button } from "@/components/ui/button";
import {
  LayoutDashboard,
  Users,
  MessageCircle,
  Bot,
  Settings,
  Heart,
} from "lucide-react";

// 🔹 ไม่ export type ออกไป — ใช้ literal type ใน props ตรง ๆ
interface NavigativeBarProps {
  currentPage: "dashboard" | "community" | "chat" | "ai-chat" | "setting";
  onPageChange: (page: "dashboard" | "community" | "chat" | "ai-chat" | "setting") => void;
  chatHasNotification?: boolean; // จุดแดง
  unreadCount?: number;          // จำนวนค้างอ่าน (แสดงเลข)
}

const navigationItems = [
  {
    id: "dashboard" as const,
    label: "Dashboard",
    icon: LayoutDashboard,
    color: "text-primary",
  },
  {
    id: "community" as const,
    label: "Community",
    icon: Users,
    color: "text-wellness-sad",
  },
  {
    id: "chat" as const,
    label: "Chat",
    icon: MessageCircle,
    color: "text-wellness-happy",
  },
  {
    id: "ai-chat" as const,
    label: "AI Chat",
    icon: Bot,
    color: "text-wellness-fear",
  },
  {
    id: "setting" as const,
    label: "Setting",
    icon: Settings,
    color: "text-muted-foreground",
  },
];

const NavigativeBar = ({
  currentPage,
  onPageChange,
  chatHasNotification = false,
  unreadCount = 0,
}: NavigativeBarProps) => {
  return (
    <div className="sticky top-0 z-50 bg-background/95 backdrop-blur-md border-b border-border">
      <div className="max-w-4xl mx-auto px-4">
        <div className="flex items-center justify-between py-4">
          <div className="flex items-center gap-2">
            <Heart className="w-14 h-14 text-primary animate-pulse-soft" />
            <h1 className="text-xl font-bold bg-gradient-hero bg-clip-text text-mint">
              MoodBuddy
            </h1>
          </div>

          <nav className="flex gap-2">
            {navigationItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentPage === item.id;

              // เงื่อนไข badge: เฉพาะปุ่ม Chat
              const isChat = item.id === "chat";
              const showBadge = isChat && (chatHasNotification || unreadCount > 0);

              const badgeIsNumber = unreadCount > 0;

              return (
                <div className="relative" key={item.id}>
                  <Button
                    variant={isActive ? "default" : "ghost"}
                    size="sm"
                    onClick={() => onPageChange(item.id)}
                    className={`flex items-center gap-2 transition-all duration-200 ${
                      isActive
                        ? "bg-primary text-primary-foreground shadow-md"
                        : "hover:bg-muted hover:scale-105"
                    }`}
                  >
                    <Icon
                      className={`w-8 h-8 ${
                        isActive ? "text-current" : item.color
                      }`}
                    />
                    <span className="hidden md:inline text-sm">
                      {item.label}
                    </span>
                  </Button>

                  {/* 🔴 Badge สีแดง (เลขถ้ามี, ไม่มีก็จุดแดง) */}
                  {showBadge && (
                    <span
                      className={`absolute -top-1 -right-1 rounded-full bg-red-500 text-white shadow ring-2 ring-background
                                  ${badgeIsNumber ? "min-w-5 h-5 px-1 text-[10px] leading-5 text-center" : "h-2 w-2 animate-ping"}`}
                      aria-label="มีการแจ้งเตือน"
                    >
                      {badgeIsNumber ? (unreadCount > 99 ? "99+" : unreadCount) : ""}
                    </span>
                  )}
                </div>
              );
            })}
          </nav>
        </div>
      </div>
    </div>
  );
};

export default NavigativeBar;
