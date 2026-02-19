import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Plus, Trash2, FileText, Leaf } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import type { CarbonEntry } from "@shared/schema";
import { CATEGORY_LABELS, EMISSION_FACTORS } from "@shared/schema";

const UNIT_OPTIONS: Record<string, { label: string; units: { value: string; label: string; factor: number }[] }> = {
  transportation: {
    label: "การเดินทาง",
    units: [
      { value: "km_car", label: "กม. (รถยนต์)", factor: EMISSION_FACTORS.car },
      { value: "km_bus", label: "กม. (รถบัส)", factor: EMISSION_FACTORS.bus },
      { value: "km_airplane", label: "กม. (เครื่องบิน)", factor: EMISSION_FACTORS.airplane },
    ],
  },
  accommodation: {
    label: "ที่พัก",
    units: [{ value: "night", label: "คืน", factor: EMISSION_FACTORS.hotel_night }],
  },
  food: {
    label: "อาหาร",
    units: [{ value: "meal", label: "มื้อ", factor: EMISSION_FACTORS.meal }],
  },
  energy: {
    label: "พลังงาน",
    units: [
      { value: "kwh", label: "kWh (ไฟฟ้า)", factor: EMISSION_FACTORS.electricity_kwh },
      { value: "hour_ac", label: "ชม. (เครื่องปรับอากาศ)", factor: EMISSION_FACTORS.ac_hour },
    ],
  },
  materials: {
    label: "วัสดุ/อุปกรณ์",
    units: [
      { value: "kg_paper", label: "กก. (กระดาษ)", factor: EMISSION_FACTORS.paper_kg },
      { value: "page", label: "แผ่น (พิมพ์)", factor: EMISSION_FACTORS.printing_page },
      { value: "sqm_banner", label: "ตร.ม. (แบนเนอร์)", factor: EMISSION_FACTORS.banner_sqm },
    ],
  },
  waste: {
    label: "ขยะ/ของเสีย",
    units: [
      { value: "liter_water", label: "ลิตร (น้ำ)", factor: EMISSION_FACTORS.water_liter },
      { value: "kg_waste", label: "กก. (ขยะทั่วไป)", factor: 0.5 },
    ],
  },
};

const formSchema = z.object({
  category: z.string().min(1, "กรุณาเลือกประเภท"),
  description: z.string().min(1, "กรุณากรอกรายละเอียด"),
  quantity: z.coerce.number().min(0.01, "จำนวนต้องมากกว่า 0"),
  unitKey: z.string().min(1, "กรุณาเลือกหน่วย"),
});

type FormValues = z.infer<typeof formSchema>;

export default function EmissionsPage() {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);

  const { data: entries, isLoading } = useQuery<CarbonEntry[]>({
    queryKey: ["/api/carbon-entries"],
  });

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      category: "",
      description: "",
      quantity: 0,
      unitKey: "",
    },
  });

  const selectedCategory = form.watch("category");
  const selectedUnitKey = form.watch("unitKey");
  const quantity = form.watch("quantity");

  const availableUnits = selectedCategory ? UNIT_OPTIONS[selectedCategory]?.units ?? [] : [];
  const selectedUnit = availableUnits.find((u) => u.value === selectedUnitKey);
  const estimatedCo2 = (quantity || 0) * (selectedUnit?.factor ?? 0);

  const createMutation = useMutation({
    mutationFn: async (data: FormValues) => {
      const unit = availableUnits.find((u) => u.value === data.unitKey);
      const emissionFactor = unit?.factor ?? 0;
      const totalCarbonKg = data.quantity * emissionFactor;

      await apiRequest("POST", "/api/carbon-entries", {
        category: data.category,
        description: data.description,
        quantity: data.quantity,
        unit: unit?.label ?? data.unitKey,
        emissionFactor,
        totalCarbonKg,
        conferenceId: "",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/carbon-entries"] });
      queryClient.invalidateQueries({ queryKey: ["/api/summary"] });
      toast({ title: "เพิ่มกิจกรรมสำเร็จ" });
      form.reset();
      setDialogOpen(false);
    },
    onError: () => {
      toast({ title: "เกิดข้อผิดพลาด", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/carbon-entries/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/carbon-entries"] });
      queryClient.invalidateQueries({ queryKey: ["/api/summary"] });
      toast({ title: "ลบรายการสำเร็จ" });
    },
    onError: () => {
      toast({ title: "เกิดข้อผิดพลาด", variant: "destructive" });
    },
  });

  const totalEmissions = entries?.reduce((sum, e) => sum + e.totalCarbonKg, 0) ?? 0;

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-emissions-title">
            กิจกรรมการปล่อย CO₂
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            บันทึกกิจกรรมต่างๆ ที่เกิดการปล่อยคาร์บอนจากการดำเนินงาน
          </p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-emission">
              <Plus className="h-4 w-4 mr-1" />
              เพิ่มกิจกรรม
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>เพิ่มกิจกรรมการปล่อย CO₂</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit((data) => createMutation.mutate(data))}
                className="space-y-4"
              >
                <FormField
                  control={form.control}
                  name="category"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>ประเภท</FormLabel>
                      <Select
                        onValueChange={(v) => {
                          field.onChange(v);
                          form.setValue("unitKey", "");
                        }}
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger data-testid="select-category">
                            <SelectValue placeholder="เลือกประเภท" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {Object.entries(UNIT_OPTIONS).map(([key, opt]) => (
                            <SelectItem key={key} value={key}>
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>รายละเอียด</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="เช่น ค่าไฟฟ้าห้องประชุม"
                          {...field}
                          data-testid="input-description"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {selectedCategory && (
                  <FormField
                    control={form.control}
                    name="unitKey"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>หน่วย</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-unit">
                              <SelectValue placeholder="เลือกหน่วย" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {availableUnits.map((u) => (
                              <SelectItem key={u.value} value={u.value}>
                                {u.label} ({u.factor} kg CO₂e/unit)
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}

                <FormField
                  control={form.control}
                  name="quantity"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>จำนวน</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={0}
                          step={0.01}
                          {...field}
                          data-testid="input-quantity"
                        />
                      </FormControl>
                      {selectedUnit && (
                        <FormDescription>
                          โดยประมาณ: {estimatedCo2.toFixed(2)} kg CO₂e
                        </FormDescription>
                      )}
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex gap-3 justify-end flex-wrap">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setDialogOpen(false)}
                    data-testid="button-cancel-emission"
                  >
                    ยกเลิก
                  </Button>
                  <Button type="submit" disabled={createMutation.isPending} data-testid="button-submit-emission">
                    {createMutation.isPending ? "กำลังบันทึก..." : "บันทึก"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              CO₂ จากการดำเนินงาน
            </CardTitle>
            <Leaf className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <span className="text-2xl font-bold" data-testid="stat-ops-carbon">
              {totalEmissions.toLocaleString("th-TH", { maximumFractionDigits: 1 })}
            </span>
            <span className="text-sm text-muted-foreground ml-1">kg CO₂e</span>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              จำนวนกิจกรรม
            </CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <span className="text-2xl font-bold" data-testid="stat-entries-count">
              {entries?.length ?? 0}
            </span>
            <span className="text-sm text-muted-foreground ml-1">รายการ</span>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
          <CardTitle className="text-base">รายการกิจกรรม</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : !entries || entries.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="flex items-center justify-center w-12 h-12 rounded-md bg-muted mb-4">
                <FileText className="h-6 w-6 text-muted-foreground" />
              </div>
              <p className="text-sm text-muted-foreground">ยังไม่มีรายการกิจกรรม</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ประเภท</TableHead>
                    <TableHead>รายละเอียด</TableHead>
                    <TableHead className="text-right">จำนวน</TableHead>
                    <TableHead>หน่วย</TableHead>
                    <TableHead className="text-right">CO₂ (kg)</TableHead>
                    <TableHead className="w-10"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {entries.map((entry) => (
                    <TableRow key={entry.id} data-testid={`row-entry-${entry.id}`}>
                      <TableCell>
                        <Badge variant="secondary">
                          {CATEGORY_LABELS[entry.category] || entry.category}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-medium">{entry.description}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {entry.quantity.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">{entry.unit}</TableCell>
                      <TableCell className="text-right tabular-nums font-medium">
                        {entry.totalCarbonKg.toFixed(1)}
                      </TableCell>
                      <TableCell>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => deleteMutation.mutate(entry.id)}
                          disabled={deleteMutation.isPending}
                          data-testid={`button-delete-entry-${entry.id}`}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
