import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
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
import { UserPlus, ArrowLeft } from "lucide-react";
import { Link } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { TRAVEL_MODE_LABELS, EMISSION_FACTORS, insertParticipantSchema } from "@shared/schema";

const formSchema = insertParticipantSchema.extend({
  name: z.string().min(1, "กรุณากรอกชื่อ"),
  travelMode: z.string().min(1, "กรุณาเลือกวิธีเดินทาง"),
  travelDistanceKm: z.coerce.number().min(0, "ระยะทางต้องไม่ติดลบ"),
  hotelNights: z.coerce.number().int().min(0, "จำนวนคืนต้องไม่ติดลบ"),
  mealsCount: z.coerce.number().int().min(0, "จำนวนมื้อต้องไม่ติดลบ"),
});

type FormValues = z.infer<typeof formSchema>;

export default function ParticipantForm() {
  const [, navigate] = useLocation();
  const { toast } = useToast();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      organization: "",
      travelMode: "car",
      travelDistanceKm: 0,
      hotelNights: 1,
      mealsCount: 3,
      conferenceId: "",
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
      await apiRequest("POST", "/api/participants", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/participants"] });
      queryClient.invalidateQueries({ queryKey: ["/api/summary"] });
      toast({ title: "เพิ่มผู้เข้าร่วมสำเร็จ" });
      navigate("/participants");
    },
    onError: () => {
      toast({ title: "เกิดข้อผิดพลาด", variant: "destructive" });
    },
  });

  return (
    <div className="p-4 sm:p-6 max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-2">
        <Link href="/participants">
          <Button variant="ghost" size="icon" data-testid="button-back">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-form-title">เพิ่มผู้เข้าร่วม</h1>
          <p className="text-muted-foreground text-sm mt-1">
            กรอกข้อมูลผู้เข้าร่วมและรายละเอียดการเดินทาง
          </p>
        </div>
      </div>

      <Form {...form}>
        <form
          onSubmit={form.handleSubmit((data) => mutation.mutate(data))}
          className="space-y-4"
        >
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <UserPlus className="h-4 w-4" />
                ข้อมูลส่วนตัว
              </CardTitle>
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
                          <SelectItem key={key} value={key} data-testid={`option-${key}`}>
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
                    <FormDescription>ระยะทางเที่ยวเดียว (ไป-กลับจะคำนวณอัตโนมัติ)</FormDescription>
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
                  <p className="text-sm font-medium">คาร์บอนฟุตพริ้นท์โดยประมาณ</p>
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

          <div className="flex gap-3 justify-end flex-wrap">
            <Link href="/participants">
              <Button variant="outline" type="button" data-testid="button-cancel">
                ยกเลิก
              </Button>
            </Link>
            <Button type="submit" disabled={mutation.isPending} data-testid="button-submit">
              {mutation.isPending ? "กำลังบันทึก..." : "บันทึก"}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
