import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { z } from "zod";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { UserPlus, Leaf } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { TRAVEL_MODE_LABELS, EMISSION_FACTORS, type Conference } from "@shared/schema";
import { Skeleton } from "@/components/ui/skeleton";

const formSchema = z.object({
  name: z.string().min(1, "กรุณากรอกชื่อ"),
  organization: z.string().optional(),
  travelMode: z.string().min(1, "กรุณาเลือกวิธีเดินทาง"),
  travelDistanceKm: z.coerce.number().min(0, "ระยะทางต้องไม่ติดลบ"),
  hotelNights: z.coerce.number().int().min(0, "จำนวนคืนต้องไม่ติดลบ"),
  mealsCount: z.coerce.number().int().min(0, "จำนวนมื้อต้องไม่ติดลบ"),
});

type FormValues = z.infer<typeof formSchema>;

export default function RegisterPage() {
  const [, navigate] = useLocation();
  const { toast } = useToast();

  const { data: conference, isLoading: confLoading } = useQuery<Conference>({
    queryKey: ["/api/conference"],
  });

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      organization: "",
      travelMode: "car",
      travelDistanceKm: 0,
      hotelNights: 1,
      mealsCount: 3,
    },
  });

  const travelMode = form.watch("travelMode");
  const distance = form.watch("travelDistanceKm");
  const nights = form.watch("hotelNights");
  const meals = form.watch("mealsCount");

  const travelCo2 = (distance || 0) * (EMISSION_FACTORS[travelMode] ?? 0.15);
  const hotelCo2 = (nights || 0) * EMISSION_FACTORS.hotel_night;
  const mealCo2 = (meals || 0) * EMISSION_FACTORS.meal;
  const totalCo2 = travelCo2 + hotelCo2 + mealCo2;

  const mutation = useMutation({
    mutationFn: async (data: FormValues) => {
      await apiRequest("POST", "/api/participants", {
        ...data,
        conferenceId: conference?.id ?? "",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/participants"] });
      queryClient.invalidateQueries({ queryKey: ["/api/summary"] });
      toast({ title: "ลงทะเบียนสำเร็จ! ขอบคุณที่เข้าร่วม" });
      navigate("/");
    },
    onError: () => {
      toast({ title: "เกิดข้อผิดพลาด กรุณาลองใหม่", variant: "destructive" });
    },
  });

  if (confLoading) {
    return (
      <div className="p-6 max-w-2xl mx-auto space-y-4">
        <Skeleton className="h-12 w-12 rounded-md mx-auto" />
        <Skeleton className="h-6 w-64 mx-auto" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!conference) {
    return (
      <div className="p-6 max-w-2xl mx-auto text-center space-y-4">
        <div className="flex items-center justify-center w-12 h-12 rounded-md bg-muted mx-auto">
          <UserPlus className="h-6 w-6 text-muted-foreground" />
        </div>
        <h2 className="text-lg font-semibold">ยังไม่มีการประชุมที่เปิดรับลงทะเบียน</h2>
        <p className="text-sm text-muted-foreground">กรุณาติดต่อผู้ดูแลระบบ</p>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 max-w-2xl mx-auto space-y-6">
      <div className="text-center space-y-2">
        <div className="flex items-center justify-center w-12 h-12 rounded-md bg-primary/10 mx-auto">
          <UserPlus className="h-6 w-6 text-primary" />
        </div>
        <h1 className="text-2xl font-bold" data-testid="text-register-title">
          ลงทะเบียนเข้าร่วมการประชุม
        </h1>
        <p className="text-muted-foreground text-sm">
          {conference.name}
        </p>
        <p className="text-muted-foreground text-xs">
          กรอกข้อมูลการเดินทางและที่พักของคุณเพื่อคำนวณ Carbon Footprint
        </p>
      </div>

      <Form {...form}>
        <form
          onSubmit={form.handleSubmit((data) => mutation.mutate(data))}
          className="space-y-4"
        >
          <Card>
            <CardHeader>
              <CardTitle className="text-base">ข้อมูลส่วนตัว</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>ชื่อ-สกุล</FormLabel>
                    <FormControl>
                      <Input placeholder="เช่น สมชาย ใจดี" {...field} data-testid="input-name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="organization"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>หน่วยงาน/สถาบัน</FormLabel>
                    <FormControl>
                      <Input placeholder="เช่น มหาวิทยาลัย ABC" {...field} data-testid="input-org" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">ข้อมูลการเดินทางและที่พัก</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="travelMode"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>วิธีการเดินทาง</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-travel-mode">
                          <SelectValue placeholder="เลือกวิธีเดินทาง" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {Object.entries(TRAVEL_MODE_LABELS).map(([key, label]) => (
                          <SelectItem key={key} value={key}>
                            {label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormDescription>
                      Emission factor: {EMISSION_FACTORS[field.value]?.toFixed(3) ?? "—"} kg CO₂/km
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="travelDistanceKm"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>ระยะทาง (กม.)</FormLabel>
                    <FormControl>
                      <Input type="number" min={0} step={1} {...field} data-testid="input-distance" />
                    </FormControl>
                    <FormDescription>ระยะทางเที่ยวเดียว</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="hotelNights"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>จำนวนคืนที่พัก</FormLabel>
                      <FormControl>
                        <Input type="number" min={0} step={1} {...field} data-testid="input-nights" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="mealsCount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>จำนวนมื้ออาหาร</FormLabel>
                      <FormControl>
                        <Input type="number" min={0} step={1} {...field} data-testid="input-meals" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </CardContent>
          </Card>

          <Card className="border-primary/20 bg-primary/5">
            <CardContent className="pt-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 flex-wrap">
                <div>
                  <p className="text-sm font-medium flex items-center gap-1">
                    <Leaf className="h-4 w-4 text-primary" />
                    คาร์บอนฟุตพริ้นท์โดยประมาณ
                  </p>
                  <div className="flex flex-col gap-0.5 mt-1 text-xs text-muted-foreground">
                    <span>การเดินทาง: {travelCo2.toFixed(1)} kg CO₂e</span>
                    <span>ที่พัก: {hotelCo2.toFixed(1)} kg CO₂e</span>
                    <span>อาหาร: {mealCo2.toFixed(1)} kg CO₂e</span>
                  </div>
                </div>
                <div className="text-right" data-testid="text-total-co2">
                  <span className="text-3xl font-bold text-primary">
                    {totalCo2.toFixed(1)}
                  </span>
                  <span className="text-sm text-muted-foreground ml-1">kg CO₂e</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Button type="submit" className="w-full" disabled={mutation.isPending} data-testid="button-submit-register">
            {mutation.isPending ? "กำลังลงทะเบียน..." : "ลงทะเบียนเข้าร่วม"}
          </Button>
        </form>
      </Form>
    </div>
  );
}
