import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Heart,
  MessageCircle,
  BarChart3,
  Users,
  Shield,
  Sparkles,
} from "lucide-react";
import heroImage from "@/assets/hero-image.jpg";

const WelcomeHero = () => {
  const navigate = useNavigate(); // ✅ ใช้สำหรับเปลี่ยนหน้า

  const features = [
    {
      icon: <Heart className="w-6 h-6" />,
      title: "บันทึกอารมณ์ประจำวัน",
      description: "เก็บความรู้สึกและสถานะใจของคุณไว้อย่างปลอดภัย",
    },
    {
      icon: <BarChart3 className="w-6 h-6" />,
      title: "วิเคราะห์และสรุปผล",
      description: "ดูภาพรวมอารมณ์ของคุณผ่านกราฟและรายงาน",
    },
    {
      icon: <MessageCircle className="w-6 h-6" />,
      title: "แชทนิรนาม",
      description: "พูดคุยกับเพื่อนใหม่โดยไม่ต้องเปิดเผยตัวตน",
    },
    {
      icon: <Users className="w-6 h-6" />,
      title: "ชุมชนสนับสนุน",
      description: "แบ่งปันและรับกำลังใจจากผู้คนที่เข้าใจ",
    },
    {
      icon: <Sparkles className="w-6 h-6" />,
      title: "AI ที่เข้าใจคุณ",
      description: "รับคำแนะนำและข้อเสนอแนะที่เหมาะกับคุณ",
    },
    {
      icon: <Shield className="w-6 h-6" />,
      title: "ปลอดภัยและเป็นส่วนตัว",
      description: "ข้อมูลของคุณจะถูกเก็บไว้อย่างปลอดภัย",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-mood">
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-20"
          style={{ backgroundImage: `url(${heroImage})` }}
        />
        <div className="relative container mx-auto px-4 py-20">
          <div className="text-center space-y-8">
            <div className="space-y-4">
              <h1 className="text-5xl md:text-7xl font-bold text-foreground">
                <span className="bg-gradient-primary bg-clip-text text-transparent">
                  MoodBuddy
                </span>
              </h1>
              <p className="text-xl md:text-2xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
                เพื่อนคู่ใจที่คอยดูแลสุขภาพจิตของคุณ<br />
                บันทึก วิเคราะห์ และแบ่งปันความรู้สึกในที่ปลอดภัย
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              {/* ✅ ปุ่มไปหน้า Login */}
              <Button
                variant="mood"
                size="xl"
                className="min-w-48"
                onClick={() => navigate("/login")}
              >
                เริ่มต้นใช้งาน
              </Button>

              <Button variant="gentle" size="xl" className="min-w-48">
                เรียนรู้เพิ่มเติม
              </Button>
            </div>

            <p className="text-sm text-muted-foreground">
              ต้องการ Login หรือ Register?
            </p>
          </div>
        </div>
      </div>

      {/* Features Grid */}
      <div className="container mx-auto px-4 py-20">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            ทำไมต้องเลือก MoodBuddy?
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            เราเข้าใจว่าการดูแลสุขภาพจิตเป็นเรื่องสำคัญ ดังนั้นเราจึงสร้างแอปที่ช่วยให้คุณ
            สามารถดูแลตัวเองได้อย่างง่ายดายและปลอดภัย
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, index) => (
            <Card
              key={index}
              className="p-6 hover:shadow-mood transition-all duration-300 border-border/50"
            >
              <div className="flex items-start space-x-4">
                <div className="flex-shrink-0 w-12 h-12 bg-gradient-primary rounded-lg flex items-center justify-center text-white">
                  {feature.icon}
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-foreground mb-2">
                    {feature.title}
                  </h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    {feature.description}
                  </p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Call to Action */}
      <div className="bg-gradient-warm py-20">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-6">
            พร้อมที่จะเริ่มต้นดูแลสุขภาพจิตของคุณแล้วหรือยัง?
          </h2>
          <p className="text-lg text-muted-foreground mb-8 max-w-2xl mx-auto">
            เข้าร่วมกับผู้คนหลายพันคนที่ใช้ MoodBuddy ในการดูแลและพัฒนาสุขภาพจิตของตัวเอง
          </p>

          {/* ✅ ปุ่มไปหน้า Login */}
          <Button
            variant="mood"
            size="xl"
            className="min-w-64"
            onClick={() => navigate("/login")}
          >
            เริ่มต้นฟรีวันนี้
          </Button>
        </div>
      </div>
    </div>
  );
};

export default WelcomeHero;
