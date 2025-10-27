import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Calendar } from "lucide-react";
import { MoodType } from "./MoodSelector";

interface MoodEntry {
  date: string;
  mood: MoodType;
  note?: string;
}

const moodColors: Record<MoodType, string> = {
  happy: 'bg-wellness-happy',
  sad: 'bg-wellness-sad', 
  angry: 'bg-wellness-angry',
  fear: 'bg-wellness-fear',
  surprise: 'bg-wellness-surprise',
  neutral: 'bg-wellness-neutral'
};

const moodEmojis: Record<MoodType, string> = {
  happy: '😊',
  sad: '😔',
  angry: '😠',
  fear: '😰',
  surprise: '😲',
  neutral: '😐'
};

interface MoodCalendarProps {
  moodEntries: MoodEntry[];
}

export const MoodCalendar = ({ moodEntries }: MoodCalendarProps) => {
  const [currentDate, setCurrentDate] = useState(new Date());

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  // Get first day of month and number of days
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const numDays = lastDay.getDate();
  const startingDayOfWeek = firstDay.getDay();

  // Create array of days
  const days = [];
  
  // Add empty cells for days before month starts
  for (let i = 0; i < startingDayOfWeek; i++) {
    days.push(null);
  }
  
  // Add all days of the month
  for (let day = 1; day <= numDays; day++) {
    days.push(day);
  }

  const monthNames = [
    'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
    'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
  ];

  const weekDays = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];

  const getMoodForDate = (day: number): MoodEntry | undefined => {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return moodEntries.find(entry => entry.date === dateStr);
  };

  const goToPreviousMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const goToNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const isToday = (day: number) => {
    const today = new Date();
    return today.getFullYear() === year && 
           today.getMonth() === month && 
           today.getDate() === day;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5" />
            ปฏิทินอารมณ์
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={goToPreviousMonth}>
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <span className="text-lg font-semibold min-w-[140px] text-center">
              {monthNames[month]} {year}
            </span>
            <Button variant="outline" size="sm" onClick={goToNextMonth}>
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Week day headers */}
          <div className="grid grid-cols-7 gap-1">
            {weekDays.map((day) => (
              <div key={day} className="p-2 text-center text-sm font-medium text-muted-foreground">
                {day}
              </div>
            ))}
          </div>

          {/* Calendar days */}
          <div className="grid grid-cols-7 gap-1">
            {days.map((day, index) => {
              if (day === null) {
                return <div key={index} className="p-2"></div>;
              }

              const moodEntry = getMoodForDate(day);
              const isTodayDate = isToday(day);

              return (
                <div
                  key={day}
                  className={`
                    relative p-2 h-12 rounded-lg border-2 transition-all duration-200 hover:scale-105
                    ${isTodayDate ? 'border-primary border-2' : 'border-transparent'}
                    ${moodEntry ? moodColors[moodEntry.mood] : 'bg-muted/30'}
                  `}
                >
                  <div className="text-xs font-medium text-foreground">
                    {day}
                  </div>
                  {moodEntry && (
                    <div className="absolute bottom-1 right-1 text-xs">
                      {moodEmojis[moodEntry.mood]}
                    </div>
                  )}
                  {isTodayDate && (
                    <div className="absolute top-0 right-0 w-2 h-2 bg-primary rounded-full"></div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Legend */}
          <div className="flex flex-wrap gap-2 pt-4 border-t">
            <div className="text-sm font-medium text-muted-foreground mb-2 w-full">
              สีอารมณ์:
            </div>
            {Object.entries(moodColors).map(([mood, colorClass]) => (
              <div key={mood} className="flex items-center gap-1">
                <div className={`w-3 h-3 rounded-full ${colorClass}`}></div>
                <span className="text-xs text-muted-foreground">
                  {moodEmojis[mood as MoodType]}
                </span>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};