import React, { useState } from 'react';
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

// 👇 Export แบบ Type
export type MoodType =
  | 'happy'
  | 'calm'
  | 'excited'
  | 'sad'
  | 'angry'
  | 'anxious'
  | 'neutral';

export interface MoodOption {
  id: MoodType;
  name: string;
  emoji: string;
  color: string;
  description: string;
}

// eslint-disable-next-line react-refresh/only-export-components
export const moodOptions: MoodOption[] = [
  { id: 'happy', name: 'มีความสุข', emoji: '😊', color: 'mood-happy', description: 'รู้สึกดี มีความสุข พร้อมรับมือทุกสิ่ง' },
  { id: 'calm', name: 'สงบ', emoji: '😌', color: 'mood-calm', description: 'รู้สึกสงบ ผ่อนคลาย สบายใจ' },
  { id: 'excited', name: 'ตื่นเต้น', emoji: '🤩', color: 'mood-excited', description: 'ตื่นเต้น กระตือรือร้น พลังเต็มเปี่ยม' },
  { id: 'sad', name: 'เศร้า', emoji: '😢', color: 'mood-sad', description: 'รู้สึกเศร้า หดหู่ อารมณ์ไม่ดี' },
  { id: 'angry', name: 'โกรธ', emoji: '😠', color: 'mood-angry', description: 'รู้สึกโกรธ หงุดหงิด ไม่พอใจ' },
  { id: 'anxious', name: 'วิตกกังวล', emoji: '😰', color: 'mood-anxious', description: 'รู้สึกกังวล เครียด ไม่สบายใจ' },
  { id: 'neutral', name: 'เฉยๆ', emoji: '😐', color: 'mood-neutral', description: 'อารมณ์กลาง ๆ ไม่ดีไม่แย่' },
];

interface MoodSelectorProps {
  onMoodSelect: (mood: MoodType) => void;
  selectedMood?: MoodType;
}

const MoodSelector: React.FC<MoodSelectorProps> = ({ onMoodSelect, selectedMood }) => {
  const [hoveredMood, setHoveredMood] = useState<MoodType | null>(null);

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-foreground mb-2">
          วันนี้คุณรู้สึกอย่างไร?
        </h2>
        <p className="text-muted-foreground">
          เลือกอารมณ์ที่ตรงกับความรู้สึกของคุณมากที่สุด
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {moodOptions.map((mood) => (
          <Card
            key={mood.id}
            className={`p-6 cursor-pointer transition-all duration-300 border-2
              ${selectedMood === mood.id 
                ? `border-${mood.color} shadow-mood` 
                : 'border-border/50 hover:border-border'}
              ${hoveredMood === mood.id ? 'scale-105' : ''}
            `}
            onMouseEnter={() => setHoveredMood(mood.id)}
            onMouseLeave={() => setHoveredMood(null)}
            onClick={() => onMoodSelect(mood.id)}
          >
            <div className="text-center space-y-3">
              <div className="text-4xl">{mood.emoji}</div>
              <h3 className="font-semibold text-foreground">{mood.name}</h3>
              {(hoveredMood === mood.id || selectedMood === mood.id) && (
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {mood.description}
                </p>
              )}
            </div>
          </Card>
        ))}
      </div>

    </div>
  );
};

// ✅ default export และ named export
export default MoodSelector;
