import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Leaf, BarChart3, Users, Zap, ArrowRight } from "lucide-react";

const features = [
  {
    icon: Users,
    title: "ลงทะเบียนผู้เข้าร่วม",
    description: "ผู้เข้าร่วมสามารถกรอกข้อมูลการเดินทาง ที่พัก และอาหารเพื่อคำนวณ Carbon Footprint ของตนเอง",
  },
  {
    icon: BarChart3,
    title: "แดชบอร์ดภาพรวม",
    description: "ดูข้อมูลสรุป CO₂ จากการประชุมทั้งหมด แยกตามประเภท พร้อมกราฟแสดงผลสวยงาม",
  },
  {
    icon: Zap,
    title: "คำนวณอัตโนมัติ",
    description: "ระบบคำนวณ Emission Factor ตามมาตรฐาน IPCC ครอบคลุมการเดินทาง พลังงาน วัสดุ และของเสีย",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="border-b sticky top-0 z-50 bg-background/80 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4 p-4">
          <div className="flex items-center gap-2">
            <div className="flex items-center justify-center w-9 h-9 rounded-md bg-primary text-primary-foreground">
              <Leaf className="h-5 w-5" />
            </div>
            <span className="font-semibold" data-testid="text-brand">Conference CFP</span>
          </div>
          <a href="/api/login">
            <Button data-testid="button-login-header">เข้าสู่ระบบ</Button>
          </a>
        </div>
      </header>

      <main className="flex-1">
        <section className="py-16 sm:py-24 px-4">
          <div className="max-w-6xl mx-auto grid lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <h1 className="text-4xl sm:text-5xl font-bold font-serif leading-tight" data-testid="text-hero-title">
                คำนวณ Carbon Footprint
                <br />
                <span className="text-primary">จากการประชุมวิชาการ</span>
              </h1>
              <p className="text-lg text-muted-foreground max-w-lg">
                ระบบคำนวณปริมาณการปล่อยก๊าซเรือนกระจกจากการจัดประชุม
                ครอบคลุมทั้งการเดินทางของผู้เข้าร่วม ที่พัก อาหาร พลังงาน
                และวัสดุที่ใช้ในงาน
              </p>
              <div className="flex gap-3 flex-wrap">
                <a href="/api/login">
                  <Button size="lg" data-testid="button-get-started">
                    เริ่มใช้งาน
                    <ArrowRight className="h-4 w-4 ml-1" />
                  </Button>
                </a>
              </div>
              <div className="flex gap-4 text-sm text-muted-foreground flex-wrap">
                <span>ใช้งานฟรี</span>
                <span>ไม่ต้องติดตั้ง</span>
                <span>มาตรฐาน IPCC</span>
              </div>
            </div>

            <div className="relative hidden lg:block">
              <div className="bg-gradient-to-br from-primary/20 via-primary/10 to-transparent rounded-md p-8 aspect-square flex items-center justify-center">
                <div className="text-center space-y-4">
                  <Leaf className="h-24 w-24 text-primary mx-auto opacity-60" />
                  <p className="text-4xl font-bold text-primary">CO₂</p>
                  <p className="text-muted-foreground text-sm">Conference Carbon Footprint Calculator</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="py-16 px-4 bg-muted/30">
          <div className="max-w-6xl mx-auto space-y-10">
            <div className="text-center space-y-2">
              <h2 className="text-2xl sm:text-3xl font-bold">คุณสมบัติหลัก</h2>
              <p className="text-muted-foreground">เครื่องมือครบวงจรสำหรับการคำนวณ Carbon Footprint</p>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {features.map((f) => (
                <Card key={f.title} className="hover-elevate">
                  <CardContent className="pt-6 space-y-3">
                    <div className="flex items-center justify-center w-10 h-10 rounded-md bg-primary/10">
                      <f.icon className="h-5 w-5 text-primary" />
                    </div>
                    <h3 className="font-semibold">{f.title}</h3>
                    <p className="text-sm text-muted-foreground">{f.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t py-6 px-4 text-center text-sm text-muted-foreground">
        Conference Carbon Footprint Calculator
      </footer>
    </div>
  );
}
