import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Settings, Save } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Conference } from "@shared/schema";
import { insertConferenceSchema } from "@shared/schema";
import { useEffect } from "react";

const formSchema = insertConferenceSchema.extend({
  name: z.string().min(1, "กรุณากรอกชื่อการประชุม"),
  location: z.string().min(1, "กรุณากรอกสถานที่"),
  hotelName: z.string().min(1, "กรุณากรอกชื่อโรงแรม"),
  startDate: z.string().min(1, "กรุณากรอกวันเริ่มต้น"),
  endDate: z.string().min(1, "กรุณากรอกวันสิ้นสุด"),
  totalParticipants: z.coerce.number().int().min(0),
});

type FormValues = z.infer<typeof formSchema>;

export default function ConferenceSettingsPage() {
  const { toast } = useToast();
  const { data: conference, isLoading } = useQuery<Conference>({
    queryKey: ["/api/conference"],
  });

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      location: "",
      hotelName: "",
      startDate: "",
      endDate: "",
      totalParticipants: 0,
    },
  });

  useEffect(() => {
    if (conference) {
      form.reset({
        name: conference.name,
        location: conference.location,
        hotelName: conference.hotelName,
        startDate: conference.startDate,
        endDate: conference.endDate,
        totalParticipants: conference.totalParticipants,
      });
    }
  }, [conference, form]);

  const mutation = useMutation({
    mutationFn: async (data: FormValues) => {
      await apiRequest("PUT", "/api/conference", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/conference"] });
      queryClient.invalidateQueries({ queryKey: ["/api/summary"] });
      toast({ title: "บันทึกข้อมูลการประชุมสำเร็จ" });
    },
    onError: () => {
      toast({ title: "เกิดข้อผิดพลาด", variant: "destructive" });
    },
  });

  if (isLoading) {
    return (
      <div className="p-4 sm:p-6 max-w-2xl mx-auto space-y-6">
        <Skeleton className="h-8 w-48" />
        <Card>
          <CardContent className="pt-6 space-y-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold" data-testid="text-settings-title">
          ตั้งค่าการประชุม
        </h1>
        <p className="text-muted-foreground text-sm mt-1">
          กำหนดรายละเอียดของการประชุมวิชาการ
        </p>
      </div>

      <Form {...form}>
        <form
          onSubmit={form.handleSubmit((data) => mutation.mutate(data))}
          className="space-y-4"
        >
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Settings className="h-4 w-4" />
                ข้อมูลการประชุม
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>ชื่อการประชุม</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="เช่น การประชุมวิชาการแห่งชาติ ครั้งที่ 10"
                        {...field}
                        data-testid="input-conf-name"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="hotelName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>ชื่อโรงแรม/สถานที่จัดงาน</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="เช่น โรงแรมเซ็นทาราแกรนด์"
                        {...field}
                        data-testid="input-hotel"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="location"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>สถานที่ (จังหวัด)</FormLabel>
                    <FormControl>
                      <Input placeholder="เช่น กรุงเทพมหานคร" {...field} data-testid="input-location" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="startDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>วันเริ่มต้น</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} data-testid="input-start-date" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="endDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>วันสิ้นสุด</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} data-testid="input-end-date" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="totalParticipants"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>จำนวนผู้เข้าร่วมเป้าหมาย</FormLabel>
                    <FormControl>
                      <Input type="number" min={0} {...field} data-testid="input-total-participants" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <div className="flex justify-end">
            <Button type="submit" disabled={mutation.isPending} data-testid="button-save-settings">
              <Save className="h-4 w-4 mr-1" />
              {mutation.isPending ? "กำลังบันทึก..." : "บันทึกการตั้งค่า"}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
