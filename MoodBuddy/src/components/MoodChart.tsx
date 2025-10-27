import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BarChart3, PieChart, TrendingUp } from "lucide-react";
import { useState } from "react";
import { MoodType } from "./MoodSelector";

interface MoodEntry {
  date: string;
  mood: MoodType;
}

interface MoodChartProps {
  moodEntries: MoodEntry[];
}

type ChartType = 'bar' | 'pie' | 'trend';

const moodLabels: Record<MoodType, string> = {
  happy: 'มีความสุข',
  sad: 'เศร้า',
  angry: 'โกรธ',
  fear: 'กังวล',
  surprise: 'ประหลาดใจ',
  neutral: 'เฉยๆ'
};

const moodColors: Record<MoodType, string> = {
  happy: '#FFDD59',
  sad: '#87CEEB',
  angry: '#FF6B6B',
  fear: '#DDA0DD',
  surprise: '#FFB347',
  neutral: '#C0C0C0'
};

export const MoodChart = ({ moodEntries }: MoodChartProps) => {
  const [chartType, setChartType] = useState<ChartType>('pie');

  // Calculate mood statistics
  const moodCounts = moodEntries.reduce((acc, entry) => {
    acc[entry.mood] = (acc[entry.mood] || 0) + 1;
    return acc;
  }, {} as Record<MoodType, number>);

  const totalEntries = moodEntries.length;
  const moodPercentages = Object.entries(moodCounts).map(([mood, count]) => ({
    mood: mood as MoodType,
    count,
    percentage: totalEntries > 0 ? Math.round((count / totalEntries) * 100) : 0
  }));

  // Get last 7 days trend
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - i);
    return date.toISOString().split('T')[0];
  }).reverse();

  const weeklyTrend = last7Days.map(date => {
    const entry = moodEntries.find(e => e.date === date);
    return {
      date,
      mood: entry?.mood,
      day: new Date(date).toLocaleDateString('th-TH', { weekday: 'short' })
    };
  });

  const renderPieChart = () => (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        {moodPercentages.map(({ mood, count, percentage }) => (
          <div key={mood} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
            <div className="flex items-center gap-2">
              <div 
                className="w-4 h-4 rounded-full"
                style={{ backgroundColor: moodColors[mood] }}
              ></div>
              <span className="text-sm font-medium">{moodLabels[mood]}</span>
            </div>
            <div className="text-right">
              <div className="text-lg font-bold">{percentage}%</div>
              <div className="text-xs text-muted-foreground">({count} วัน)</div>
            </div>
          </div>
        ))}
      </div>
      {totalEntries === 0 && (
        <div className="text-center text-neutral-800-foreground py-8">
          ยังไม่มีข้อมูลอารมณ์ เริ่มบันทึกวันนี้เลย!
        </div>
      )}
    </div>
  );

  const renderBarChart = () => (
    <div className="space-y-3">
      {moodPercentages.map(({ mood, count, percentage }) => (
        <div key={mood} className="space-y-1">
          <div className="flex justify-between text-sm">
            <span className="font-medium">{moodLabels[mood]}</span>
            <span className="text-muted-foreground">{count} วัน</span>
          </div>
          <div className="h-6 bg-muted rounded-full overflow-hidden">
            <div 
              className="h-full transition-all duration-500 ease-out rounded-full"
              style={{ 
                width: `${percentage}%`,
                backgroundColor: moodColors[mood]
              }}
            ></div>
          </div>
        </div>
      ))}
      {totalEntries === 0 && (
        <div className="text-center text-muted-foreground py-8">
          ยังไม่มีข้อมูลอารมณ์ เริ่มบันทึกวันนี้เลย!
        </div>
      )}
    </div>
  );

  const renderTrendChart = () => (
    <div className="space-y-4">
      <div className="flex justify-between items-center mb-2">
        <span className="text-sm font-medium">7 วันที่ผ่านมา</span>
        <span className="text-xs text-muted-foreground">อารมณ์ตามวัน</span>
      </div>
      <div className="grid grid-cols-7 gap-1">
        {weeklyTrend.map(({ date, mood, day }, index) => (
          <div key={date} className="text-center space-y-2">
            <div className="text-xs text-muted-foreground">{day}</div>
            <div 
              className={`w-8 h-8 mx-auto rounded-full flex items-center justify-center text-lg transition-all duration-200 hover:scale-110 ${
                mood ? '' : 'bg-muted border-2 border-dashed border-muted-foreground/30'
              }`}
              style={{ 
                backgroundColor: mood ? moodColors[mood] : undefined
              }}
            >
              {mood ? (
                <span className="text-xs">
                  {mood === 'happy' ? '😊' : 
                   mood === 'sad' ? '😔' : 
                   mood === 'angry' ? '😠' : 
                   mood === 'fear' ? '😰' : 
                   mood === 'surprise' ? '😲' : '😐'}
                </span>
              ) : (
                <span className="text-xs text-muted-foreground">?</span>
              )}
            </div>
          </div>
        ))}
      </div>
      {weeklyTrend.every(day => !day.mood) && (
        <div className="text-center text-muted-foreground py-4">
          เริ่มบันทึกอารมณ์ประจำวันกันเลย!
        </div>
      )}
    </div>
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>รายงานอารมณ์</span>
          <div className="flex gap-1">
            <Button
              variant={chartType === 'pie' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setChartType('pie')}
            >
              <PieChart className="w-4 h-4" />
            </Button>
            <Button
              variant={chartType === 'bar' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setChartType('bar')}
            >
              <BarChart3 className="w-4 h-4" />
            </Button>
            <Button
              variant={chartType === 'trend' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setChartType('trend')}
            >
              <TrendingUp className="w-4 h-4" />
            </Button>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {chartType === 'pie' && renderPieChart()}
        {chartType === 'bar' && renderBarChart()}
        {chartType === 'trend' && renderTrendChart()}
      </CardContent>
    </Card>
  );
};