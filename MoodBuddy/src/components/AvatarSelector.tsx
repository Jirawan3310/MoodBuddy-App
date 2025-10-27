/* eslint-disable react-refresh/only-export-components */
import React from "react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import Avatar from "./Avatar";

export type AvatarInfo = {
  id: string;
  name: string;
  emoji: string;
  category: string;
};

// ✅ ใช้ข้อมูลที่คุณให้มา
export const avatars: AvatarInfo[] = [
  { id: "cat", name: "MoonCat", emoji: "🐱", category: "สดใส" },
  { id: "fox", name: "StarFox", emoji: "🦊", category: "สดใส" },
  { id: "owl", name: "WiseOwl", emoji: "🦉", category: "จริงจัง" },
  { id: "bear", name: "CalmBear", emoji: "🐻", category: "หม่นหมอง" },
  { id: "lion", name: "BraveLion", emoji: "🦁", category: "เข้มแข็ง" },
  { id: "monkey", name: "PlayfulMonkey", emoji: "🐵", category: "สดใส" },
  { id: "tiger", name: "StrongTiger", emoji: "🐯", category: "เข้มแข็ง" },
  { id: "unicorn", name: "DreamUnicorn", emoji: "🦄", category: "จินตนาการ" },
  { id: "alien", name: "MysticAlien", emoji: "👽", category: "แปลกใหม่" },
  { id: "ghost", name: "SpookyGhost", emoji: "👻", category: "ขี้เล่น" },
  { id: "robot", name: "RoboMind", emoji: "🤖", category: "เทคโนโลยี" },
  { id: "chicken", name: "SillyChicken", emoji: "🐔", category: "ขำๆ" },
  { id: "cow", name: "LazyCow", emoji: "🐄", category: "หม่นหมอง" },
  { id: "pig", name: "CutePig", emoji: "🐷", category: "สดใส" },
  { id: "dolphin", name: "HappyDolphin", emoji: "🐬", category: "สดใส" },
  { id: "penguin", name: "CoolPenguin", emoji: "🐧", category: "เย็นชา" },
  { id: "frog", name: "ChillFrog", emoji: "🐸", category: "หม่นหมอง" },
  { id: "dog", name: "FriendlyDog", emoji: "🐶", category: "สดใส" },
  { id: "duck", name: "FunnyDuck", emoji: "🦆", category: "ขี้เล่น" },
  { id: "eagle", name: "SharpEagle", emoji: "🦅", category: "จริงจัง" },
  { id: "whale", name: "WiseWhale", emoji: "🐋", category: "จริงจัง" },
  { id: "dragon", name: "FieryDragon", emoji: "🐉", category: "เข้มแข็ง" },
  { id: "snail", name: "SlowSnail", emoji: "🐌", category: "หม่นหมอง" },
  { id: "bee", name: "BusyBee", emoji: "🐝", category: "ขยัน" },
  { id: "crocodile", name: "SneakyCroc", emoji: "🐊", category: "ลึกลับ" },
  { id: "elephant", name: "GentleElephant", emoji: "🐘", category: "นุ่มนวล" },
  { id: "camel", name: "SteadyCamel", emoji: "🐫", category: "อดทน" },
  { id: "kangaroo", name: "BouncyKangaroo", emoji: "🦘", category: "ขี้เล่น" },
  { id: "bat", name: "NightBat", emoji: "🦇", category: "ลึกลับ" },
  { id: "crab", name: "Crabby", emoji: "🦀", category: "ขี้หงุดหงิด" },
  { id: "octopus", name: "SmartOctopus", emoji: "🐙", category: "ฉลาด" },
  { id: "parrot", name: "TalkParrot", emoji: "🦜", category: "ช่างพูด" },
  { id: "goat", name: "ZenGoat", emoji: "🐐", category: "สุขุม" },
  { id: "deer", name: "GentleDeer", emoji: "🦌", category: "อบอุ่น" },
  { id: "raccoon", name: "CleverRaccoon", emoji: "🦝", category: "เจ้าเล่ห์" },
  { id: "sloth", name: "SleepySloth", emoji: "🦥", category: "ขี้เกียจ" },
  { id: "meerkat", name: "WatchfulMeerkat", emoji: "🦫", category: "ระแวดระวัง" },
  { id: "turkey", name: "GoofyTurkey", emoji: "🦃", category: "ตลก" },
  { id: "shrimp", name: "TinyShrimp", emoji: "🦐", category: "น่ารัก" },
  { id: "lobster", name: "StrongLobster", emoji: "🦞", category: "เข้มแข็ง" },
  { id: "flamingo", name: "ChicFlamingo", emoji: "🦩", category: "มีสไตล์" },
  { id: "hedgehog", name: "QuietHedgehog", emoji: "🦔", category: "เก็บตัว" },
  { id: "bison", name: "BoldBison", emoji: "🦬", category: "เด็ดเดี่ยว" },
  { id: "peacock", name: "ShowyPeacock", emoji: "🦚", category: "โดดเด่น" },
  { id: "blackCat", name: "MysticCat", emoji: "🐈‍⬛", category: "ลึกลับ" },
  { id: "zebra", name: "UniqueZebra", emoji: "🦓", category: "ไม่เหมือนใคร" },
  { id: "hippo", name: "ChillHippo", emoji: "🦛", category: "หม่นหมอง" },
  { id: "rhino", name: "ToughRhino", emoji: "🦏", category: "แข็งแรง" },
  { id: "mouse", name: "CuteMouse", emoji: "🐭", category: "น่ารัก" },
];

type Props = {
  value?: string;                    // id ที่เลือกอยู่
  onChange: (avt: AvatarInfo) => void;
  showPreview?: boolean;             // แสดงตัวอย่างใหญ่ด้านบน
  columns?: number;                  // จำนวนคอลัมน์ในกริด
};

const AvatarSelector: React.FC<Props> = ({
  value,
  onChange,
  showPreview = true,
  columns = 6,
}) => {
  const selected = avatars.find(a => a.id === value) ?? avatars[0];

  return (
    <div className="space-y-4">
      {showPreview && (
        <div className="flex flex-col items-center gap-3">
          <Avatar emoji={selected.emoji} size={84} />
          <div className="text-sm text-foreground font-medium">{selected.name}</div>
          <div className="text-xs text-muted-foreground">หมวด: {selected.category}</div>
        </div>
      )}

      <div
        className="grid gap-2"
        style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
      >
        {avatars.map((a) => {
          const isActive = a.id === selected.id;
          return (
            <Tooltip key={a.id}>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant={isActive ? "default" : "outline"}
                  size="sm"
                  className={`h-12 text-2xl ${isActive ? "ring-2 ring-primary" : ""}`}
                  onClick={() => onChange(a)}
                >
                  {a.emoji}
                </Button>
              </TooltipTrigger>
              <TooltipContent side="top" className="text-xs">
                <div className="font-medium">{a.name}</div>
                <div className="text-muted-foreground">หมวด: {a.category}</div>
              </TooltipContent>
            </Tooltip>
          );
        })}
      </div>
    </div>
  );
};

export default AvatarSelector;
