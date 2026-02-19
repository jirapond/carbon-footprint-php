import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Users, Plus, Trash2, Plane, Car, TrainFront, Bus, Bike, HelpCircle } from "lucide-react";
import { Link } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Participant } from "@shared/schema";
import { TRAVEL_MODE_LABELS, EMISSION_FACTORS } from "@shared/schema";

const TRAVEL_ICONS: Record<string, typeof Plane> = {
  airplane: Plane,
  car: Car,
  train: TrainFront,
  bus: Bus,
  motorcycle: Bike,
  other: HelpCircle,
};

function ParticipantsSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-10 w-full" />
      {[1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-14 w-full" />
      ))}
    </div>
  );
}

export default function ParticipantsPage() {
  const { toast } = useToast();
  const { data: participants, isLoading } = useQuery<Participant[]>({
    queryKey: ["/api/participants"],
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/participants/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/participants"] });
      queryClient.invalidateQueries({ queryKey: ["/api/summary"] });
      toast({ title: "ลบผู้เข้าร่วมสำเร็จ" });
    },
    onError: () => {
      toast({ title: "เกิดข้อผิดพลาด", variant: "destructive" });
    },
  });

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-participants-title">
            ผู้เข้าร่วมการประชุม
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            จัดการรายชื่อผู้เข้าร่วมและข้อมูลการเดินทาง
          </p>
        </div>
        <Link href="/participants/new">
          <Button data-testid="button-add-participant">
            <Plus className="h-4 w-4 mr-1" />
            เพิ่มผู้เข้าร่วม
          </Button>
        </Link>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
          <CardTitle className="text-base">
            รายชื่อทั้งหมด
          </CardTitle>
          <Badge variant="secondary" data-testid="badge-count">
            {participants?.length ?? 0} คน
          </Badge>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <ParticipantsSkeleton />
          ) : !participants || participants.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="flex items-center justify-center w-12 h-12 rounded-md bg-muted mb-4">
                <Users className="h-6 w-6 text-muted-foreground" />
              </div>
              <p className="text-sm text-muted-foreground mb-4">ยังไม่มีผู้เข้าร่วม</p>
              <Link href="/participants/new">
                <Button variant="outline" data-testid="button-add-first">
                  <Plus className="h-4 w-4 mr-1" />
                  เพิ่มผู้เข้าร่วมคนแรก
                </Button>
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ชื่อ</TableHead>
                    <TableHead>หน่วยงาน</TableHead>
                    <TableHead>การเดินทาง</TableHead>
                    <TableHead className="text-right">ระยะทาง (km)</TableHead>
                    <TableHead className="text-right">คืนที่พัก</TableHead>
                    <TableHead className="text-right">มื้ออาหาร</TableHead>
                    <TableHead className="text-right">CO₂ (kg)</TableHead>
                    <TableHead className="w-10"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {participants.map((p) => {
                    const TravelIcon = TRAVEL_ICONS[p.travelMode] || HelpCircle;
                    const travelCo2 = p.travelDistanceKm * (EMISSION_FACTORS[p.travelMode] ?? 0.15);
                    const hotelCo2 = p.hotelNights * EMISSION_FACTORS.hotel_night;
                    const mealCo2 = p.mealsCount * EMISSION_FACTORS.meal;
                    const totalCo2 = travelCo2 + hotelCo2 + mealCo2;

                    return (
                      <TableRow key={p.id} data-testid={`row-participant-${p.id}`}>
                        <TableCell className="font-medium">{p.name}</TableCell>
                        <TableCell className="text-muted-foreground text-sm">
                          {p.organization || "—"}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <TravelIcon className="h-3.5 w-3.5 text-muted-foreground" />
                            <span className="text-sm">
                              {TRAVEL_MODE_LABELS[p.travelMode] || p.travelMode}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {p.travelDistanceKm.toLocaleString()}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">{p.hotelNights}</TableCell>
                        <TableCell className="text-right tabular-nums">{p.mealsCount}</TableCell>
                        <TableCell className="text-right tabular-nums font-medium">
                          {totalCo2.toFixed(1)}
                        </TableCell>
                        <TableCell>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => deleteMutation.mutate(p.id)}
                            disabled={deleteMutation.isPending}
                            data-testid={`button-delete-${p.id}`}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
