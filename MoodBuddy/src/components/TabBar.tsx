// src/components/TabBar.tsx
import { useNavigate, useLocation } from "react-router-dom";
import { Heart, Users, MessageCircle, BarChart3, Settings } from "lucide-react";

const tabs = [
  { label: "Dashboard", icon: <Heart size={20} />, path: "/dashboard" },
  { label: "Community", icon: <Users size={20} />, path: "/community" },
  { label: "Chat", icon: <MessageCircle size={20} />, path: "/chat" },
  { label: "ai-chat", icon: <BarChart3 size={20} />, path: "/analytics" },
  { label: "Setting", icon: <Settings size={20} />, path: "/setting" },
];

const TabBar = () => {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-background border-t border-muted z-50 flex justify-around py-2 backdrop-blur-lg">
      {tabs.map((tab) => {
        const isActive = location.pathname === tab.path;

        return (
          <button
            key={tab.path}
            onClick={() => navigate(tab.path)}
            className={`flex flex-col items-center px-3 text-xs transition-colors ${
              isActive ? "text-primary" : "text-muted-foreground"
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
};

export default TabBar;
