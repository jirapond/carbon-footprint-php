import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, Leaf, MapPin, Calendar, TrendingDown, Car, Hotel, UtensilsCrossed, Zap, Package } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts";
import type { Conference, Participant, CarbonEntry } from "@shared/schema";
import { CATEGORY_LABELS, TRAVEL_MODE_LABELS } from "@shared/schema";

const CHART_COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
  "hsl(142 50% 50%)",
];

const CATEGORY_ICONS: Record<string, typeof Leaf> = {
  transportation: Car,
  accommodation: Hotel,
  food: UtensilsCrossed,
  energy: Zap,
  materials: Package,
  waste: TrendingDown,
};

function StatCard({
  title,
  value,
  unit,
  icon: Icon,
  testId,
}: {
  title: string;
  value: string | number;
  unit?: string;
  icon: typeof Leaf;
  testId: string;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="flex items-baseline gap-1 flex-wrap" data-testid={testId}>
          <span className="text-2xl font-bold">{value}</span>
          {unit && <span className="text-sm text-muted-foreground">{unit}</span>}
        </div>
      </CardContent>
    </Card>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i}>
            <CardHeader className="pb-2">
              <Skeleton className="h-4 w-24" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-8 w-20" />
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader><Skeleton className="h-5 w-40" /></CardHeader>
          <CardContent><Skeleton className="h-64 w-full" /></CardContent>
        </Card>
        <Card>
          <CardHeader><Skeleton className="h-5 w-40" /></CardHeader>
          <CardContent><Skeleton className="h-64 w-full" /></CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { data: conference, isLoading: confLoading } = useQuery<Conference>({
    queryKey: ["/api/conference"],
  });

  const { data: participants, isLoading: partLoading } = useQuery<Participant[]>({
    queryKey: ["/api/participants"],
  });

  const { data: entries, isLoading: entLoading } = useQuery<CarbonEntry[]>({
    queryKey: ["/api/carbon-entries"],
  });

  const { data: summary, isLoading: sumLoading } = useQuery<{
    totalCarbonKg: number;
    perCapitaCarbonKg: number;
    byCategory: { category: string; totalKg: number }[];
    byTravelMode: { mode: string; count: number; totalKg: number }[];
  }>({
    queryKey: ["/api/summary"],
  });

  const isLoading = confLoading || partLoading || entLoading || sumLoading;

  if (isLoading) {
    return (
      <div className="p-4 sm:p-6 max-w-7xl mx-auto">
        <DashboardSkeleton />
      </div>
    );
  }

  const totalCarbon = summary?.totalCarbonKg ?? 0;
  const perCapita = summary?.perCapitaCarbonKg ?? 0;
  const participantCount = participants?.length ?? 0;

  const categoryData = (summary?.byCategory ?? []).map((c) => ({
    name: CATEGORY_LABELS[c.category] || c.category,
    value: Math.round(c.totalKg * 100) / 100,
  }));

  const travelData = (summary?.byTravelMode ?? []).map((t) => ({
    name: TRAVEL_MODE_LABELS[t.mode] || t.mode,
    participants: t.count,
    carbonKg: Math.round(t.totalKg * 100) / 100,
  }));

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-dashboard-title">
            แดชบอร์ด Carbon Footprint
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            {conference ? (
              <>
                {conference.name} — {conference.hotelName}, {conference.location}
              </>
            ) : (
              "กรุณาตั้งค่าการประชุมก่อน"
            )}
          </p>
        </div>
        {conference && (
          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant="outline" data-testid="badge-dates">
              <Calendar className="h-3 w-3 mr-1" />
              {conference.startDate} — {conference.endDate}
            </Badge>
            <Badge variant="outline" data-testid="badge-location">
              <MapPin className="h-3 w-3 mr-1" />
              {conference.location}
            </Badge>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="ปล่อย CO₂ ทั้งหมด"
          value={totalCarbon.toLocaleString("th-TH", { maximumFractionDigits: 1 })}
          unit="kg CO₂e"
          icon={Leaf}
          testId="stat-total-carbon"
        />
        <StatCard
          title="ต่อคน"
          value={perCapita.toLocaleString("th-TH", { maximumFractionDigits: 1 })}
          unit="kg CO₂e"
          icon={TrendingDown}
          testId="stat-per-capita"
        />
        <StatCard
          title="ผู้เข้าร่วม"
          value={participantCount}
          unit="คน"
          icon={Users}
          testId="stat-participants"
        />
        <StatCard
          title="กิจกรรม"
          value={entries?.length ?? 0}
          unit="รายการ"
          icon={Zap}
          testId="stat-entries"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">สัดส่วน CO₂ ตามประเภท</CardTitle>
          </CardHeader>
          <CardContent>
            {categoryData.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={3}
                    dataKey="value"
                    label={({ name, percent }) =>
                      `${name} ${(percent * 100).toFixed(0)}%`
                    }
                    labelLine={false}
                  >
                    {categoryData.map((_, i) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(v: number) => [`${v.toLocaleString()} kg CO₂e`, ""]}
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      borderColor: "hsl(var(--border))",
                      borderRadius: "6px",
                      color: "hsl(var(--foreground))",
                    }}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-64 text-muted-foreground text-sm">
                ยังไม่มีข้อมูลการปล่อย CO₂
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">CO₂ จากการเดินทาง (แยกตามวิธี)</CardTitle>
          </CardHeader>
          <CardContent>
            {travelData.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={travelData} barSize={32}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                  />
                  <YAxis
                    tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                    label={{
                      value: "kg CO₂e",
                      angle: -90,
                      position: "insideLeft",
                      fill: "hsl(var(--muted-foreground))",
                      fontSize: 11,
                    }}
                  />
                  <Tooltip
                    formatter={(v: number, name: string) => {
                      if (name === "carbonKg") return [`${v.toLocaleString()} kg CO₂e`, "คาร์บอน"];
                      return [v, "จำนวนคน"];
                    }}
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      borderColor: "hsl(var(--border))",
                      borderRadius: "6px",
                      color: "hsl(var(--foreground))",
                    }}
                  />
                  <Bar dataKey="carbonKg" fill="hsl(var(--chart-1))" radius={[4, 4, 0, 0]} name="carbonKg" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-64 text-muted-foreground text-sm">
                ยังไม่มีข้อมูลผู้เข้าร่วม
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {categoryData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">รายละเอียดตามประเภท</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {(summary?.byCategory ?? []).map((cat) => {
                const Icon = CATEGORY_ICONS[cat.category] || Leaf;
                const pct = totalCarbon > 0 ? ((cat.totalKg / totalCarbon) * 100).toFixed(1) : "0";
                return (
                  <div
                    key={cat.category}
                    className="flex items-center gap-3 p-3 rounded-md bg-muted/50"
                    data-testid={`category-${cat.category}`}
                  >
                    <div className="flex items-center justify-center w-9 h-9 rounded-md bg-primary/10">
                      <Icon className="h-4 w-4 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">
                        {CATEGORY_LABELS[cat.category] || cat.category}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {cat.totalKg.toLocaleString("th-TH", { maximumFractionDigits: 1 })} kg CO₂e ({pct}%)
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
