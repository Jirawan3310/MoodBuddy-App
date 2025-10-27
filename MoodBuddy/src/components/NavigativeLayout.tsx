import { Outlet, useNavigate, useLocation } from "react-router-dom";
import { useState, createContext } from "react";
import NavigativeBar from "./NavigativeBar"; // ✅ ใช้ชื่อไฟล์ที่มีจริง

// ✅ ประกาศชนิดหน้าไว้ในไฟล์นี้ (ไม่ต้อง import จากที่อื่น)
type NavPage = "dashboard" | "community" | "chat" | "ai-chat" | "setting";

// ✅ Context ให้หน้าอื่นเรียก set ได้ (เช่น Community/Chat)
// eslint-disable-next-line react-refresh/only-export-components
export const NotificationContext = createContext<{
  setChatNotification: (val: boolean) => void; // แสดง/ซ่อนจุดแดง
  setUnreadCount: (val: number) => void;       // จำนวนข้อความค้างอ่าน
}>({
  setChatNotification: () => {},
  setUnreadCount: () => {},
});

const NavigativeLayout = () => {
  const navigate = useNavigate();
  const location = useLocation();

  // หน้าไหนไม่ให้แสดง NavigationBar
  const noNavRoutes = ["/", "/login", "/register"];
  const shouldShowNav = !noNavRoutes.includes(location.pathname);

  // map path -> NavPage
  const pathToPage = (path: string): NavPage => {
    if (path.includes("dashboard")) return "dashboard";
    if (path.includes("community")) return "community";
    if (path.includes("chat") && !path.includes("ai-chat")) return "chat";
    if (path.includes("ai-chat")) return "ai-chat";
    if (path.includes("setting")) return "setting";
    return "dashboard";
  };

  // state สำหรับ badge
  const [chatHasNotification, setChatNotification] = useState(false); // จุดแดง
  const [unreadCount, setUnreadCount] = useState(0);                  // ตัวเลข

  // เปลี่ยนหน้า + เคลียร์ badge/ตัวเลขเมื่อเข้า chat
  const handlePageChange = (page: NavPage) => {
    if (page === "chat") {
      setChatNotification(false);
      setUnreadCount(0);
    }
    navigate(`/${page}`);
  };

  return (
    <NotificationContext.Provider value={{ setChatNotification, setUnreadCount }}>
      <div className="min-h-screen pb-20">
        {shouldShowNav && (
          <div className="sticky top-0 z-50">
            <NavigativeBar
              currentPage={pathToPage(location.pathname)}
              onPageChange={handlePageChange}
              chatHasNotification={chatHasNotification}
              unreadCount={unreadCount}
            />
          </div>
        )}
        <Outlet />
      </div>
    </NotificationContext.Provider>
  );
};

export default NavigativeLayout;