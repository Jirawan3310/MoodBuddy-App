import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Sparkles, RefreshCw } from "lucide-react";

interface Quote {
  text: string;
  artist: string;
  category: string;
}

const inspirationalQuotes: Quote[] = [
  {
    text: "ความสุขไม่ใช่จุดหมาย แต่เป็นการเดินทาง",
    artist: "วินเซนต์ แวน โก๊ะ",
    category: "motivation"
  },
  {
    text: "จิตรกรรมคือการเขียนบันทึกความรู้สึกด้วยสี",
    artist: "คลอด โมเนต์",
    category: "art"
  },
  {
    text: "ความเศร้าก็เป็นเพียงผนังที่กั้นระหว่างสวนสองสวน",
    artist: "คาลิล จิบราน",
    category: "healing"
  },
  {
    text: "ดนตรีคือยาที่รักษาจิตวิญญาณ",
    artist: "เกรก ออลเมน",
    category: "music"
  },
  {
    text: "ศิลปะคือการทำให้สิ่งที่มองไม่เห็นให้มองเห็นได้",
    artist: "ปอล เคลี",
    category: "art"
  },
  {
    text: "ทุกคนเป็นศิลปินในการเขียนเรื่องราวชีวิตของตนเอง",
    artist: "ฟริดา คาโล",
    category: "life"
  },
  {
    text: "ความงามอยู่ในสายตาของผู้ชม และหัวใจของผู้สร้าง",
    artist: "เลโอนาร์โด ดา วินชี",
    category: "beauty"
  },
  {
    text: "การเต้นรำคือการซ่อนภาษาแห่งจิตวิญญาณ",
    artist: "มาร์ธา เกรแฮม",
    category: "dance"
  }
];

const dailyRecommendations = [
  "ลองวาดรูปสิ่งที่คุณเห็นรอบตัว 10 นาที",
  "ฟังเพลงที่ชอบและสัมผัสจังหวะ",
  "เดินเล่นกลางแจ้งสักสั้นๆ",
  "หายใจลึกๆ 5 ครั้ง และยิ้มให้กับตัวเอง",
  "เขียนสิ่งที่ขอบคุณวันนี้ 3 อย่าง",
  "ยืดเส้นยืดสายหรือออกกำลังกายเบาๆ",
  "โทรหาคนที่รักและเล่าเรื่องดีๆ",
  "ทำกิจกรรมศิลปะง่ายๆ ที่ชอบ"
];

export const AIInspiration = () => {
  const [currentQuote, setCurrentQuote] = useState<Quote>(inspirationalQuotes[0]);
  const [currentRecommendation, setCurrentRecommendation] = useState<string>(dailyRecommendations[0]);

  useEffect(() => {
    // Set random quote and recommendation on mount
    const randomQuote = inspirationalQuotes[Math.floor(Math.random() * inspirationalQuotes.length)];
    const randomRecommendation = dailyRecommendations[Math.floor(Math.random() * dailyRecommendations.length)];
    
    setCurrentQuote(randomQuote);
    setCurrentRecommendation(randomRecommendation);
  }, []);

  const refreshInspiration = () => {
    const randomQuote = inspirationalQuotes[Math.floor(Math.random() * inspirationalQuotes.length)];
    const randomRecommendation = dailyRecommendations[Math.floor(Math.random() * dailyRecommendations.length)];
    
    setCurrentQuote(randomQuote);
    setCurrentRecommendation(randomRecommendation);
  };

  return (
    <Card className="bg-gradient-hero text-neutral-900">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 animate-pulse-soft" />
          แรงบันดาลใจประจำวัน
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-3">
          <blockquote className="text-lg font-medium italic leading-relaxed">
            "{currentQuote.text}"
          </blockquote>
          <p className="text-sm opacity-90">
            — {currentQuote.artist}
          </p>
        </div>

        <div className="border-t border-white/20 pt-4 space-y-3">
          <h4 className="font-semibold flex items-center gap-2">
            <Sparkles className="w-4 h-4" />
            คำแนะนำจาก AI
          </h4>
          <p className="text-sm leading-relaxed bg-white/10 rounded-lg p-3">
            💡 {currentRecommendation}
          </p>
        </div>

        <Button 
          variant="outline" 
          size="sm"
          onClick={refreshInspiration}
          className="w-full bg-primary border-white/30 text-white hover:bg-white/20 transition-all duration-200"
        >
          <RefreshCw className="w-4 h-4 mr-2" />
          ดูแรงบันดาลใจใหม่
        </Button>
      </CardContent>
    </Card>
  );
};