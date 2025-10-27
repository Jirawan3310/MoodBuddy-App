import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";

// ✅ ให้ import MoodSelector แบบ default
import MoodSelector, { MoodType } from "@/components/MoodSelector";  // ✅ ✅

import { Badge } from "@/components/ui/badge";
import { Plus, X } from "lucide-react";
import { toast } from "sonner";

// 🎯 Tag ตัวเลือกกิจกรรม
const activityTags = [
  'งาน', 'ครอบครัว', 'เพื่อน', 'ออกกำลังกาย', 'นอน', 'อ่านหนังสือ', 
  'ดูหนัง', 'ฟังเพลง', 'ท่องเที่ยว', 'กิน', 'เรียน', 'เกม'
];

// ✅ แบบใหม่: กำหนด note / activities เป็น optional เหมือนใน Dashboard
export interface CheckinData {
  mood: MoodType;
  note?: string;
  activities?: string[];
  timestamp: Date;
}

interface QuickCheckinProps {
  onSaveCheckin: (data: CheckinData) => void;
}

export const QuickCheckin = ({ onSaveCheckin }: QuickCheckinProps) => {
  const [selectedMood, setSelectedMood] = useState<MoodType | undefined>();
  const [note, setNote] = useState("");
  const [selectedActivities, setSelectedActivities] = useState<string[]>([]);

  const handleActivityToggle = (activity: string) => {
    setSelectedActivities(prev =>
      prev.includes(activity)
        ? prev.filter(a => a !== activity)
        : [...prev, activity]
    );
  };

  const handleSave = () => {
    if (!selectedMood) {
      toast.error("กรุณาเลือกอารมณ์ของคุณ");
      return;
    }

    const checkinData: CheckinData = {
      mood: selectedMood,
      timestamp: new Date(),
      ...(note && { note }), // ใส่ note ก็ต่อเมื่อมีข้อความจริง
      ...(selectedActivities.length > 0 && { activities: selectedActivities })
    };

    onSaveCheckin(checkinData);

    // Reset form
    setSelectedMood(undefined);
    setNote("");
    setSelectedActivities([]);

    toast.success("บันทึกเรียบร้อยแล้ว! 💚");
  };

  return (
    <Card className="bg-gradient-card">
      <CardHeader>
        <CardTitle className="text-xl font-semibold text-center">Quick Check-in</CardTitle>
        <p className="text-sm text-muted-foreground text-center">
          บันทึกอารมณ์และกิจกรรมของคุณวันนี้
        </p>
      </CardHeader>
      <CardContent className="space-y-6">
        <MoodSelector 
          selectedMood={selectedMood} 
          onMoodSelect={setSelectedMood}
        />

        <div className="space-y-3">
          <h4 className="font-medium">เขียนบันทึกสั้นๆ (ไม่จำเป็น)</h4>
          <Textarea
            placeholder="วันนี้เป็นยังไงบ้าง? แบ่งปันความรู้สึกของคุณได้เลย..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="min-h-[100px] resize-none"
          />
        </div>

        <div className="space-y-3">
          <h4 className="font-medium">กิจกรรมที่ทำวันนี้</h4>
          <div className="flex flex-wrap gap-2">
            {activityTags.map((activity) => (
              <Badge
                key={activity}
                variant={selectedActivities.includes(activity) ? "default" : "outline"}
                className={`cursor-pointer transition-all duration-200 hover:scale-105 ${
                  selectedActivities.includes(activity) 
                    ? 'bg-primary text-primary-foreground' 
                    : 'hover:bg-muted'
                }`}
                onClick={() => handleActivityToggle(activity)}
              >
                {selectedActivities.includes(activity) ? (
                  <X className="w-3 h-3 mr-1" />
                ) : (
                  <Plus className="w-3 h-3 mr-1" />
                )}
                {activity}
              </Badge>
            ))}
          </div>
        </div>

        <Button 
          onClick={handleSave}
          className="w-full bg-primary hover:bg-primary/90 transition-all duration-200"
          size="lg"
        >
          บันทึกข้อมูล
        </Button>
      </CardContent>
    </Card>
  );
};
