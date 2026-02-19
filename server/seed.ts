import { db } from "./db";
import { conferences, participants, carbonEntries, EMISSION_FACTORS } from "@shared/schema";
import { users } from "@shared/models/auth";
import { log } from "./index";
import bcrypt from "bcryptjs";
import { count } from "drizzle-orm";

export async function seedDatabase() {
  try {
    const [{ value: userCount }] = await db.select({ value: count() }).from(users);
    if (userCount === 0) {
      const hashedPassword = await bcrypt.hash("Stab1234", 10);
      await db.insert(users).values({
        username: "Admin",
        password: hashedPassword,
        firstName: "ผู้ดูแล",
        lastName: "ระบบ",
        role: "admin",
      });
      log("Admin user created (username: Admin)", "seed");
    }

    const existingConf = await db.select().from(conferences).limit(1);
    if (existingConf.length > 0) {
      log("Database already seeded, skipping", "seed");
      return;
    }

    log("Seeding database...", "seed");

    const [conf] = await db.insert(conferences).values({
      name: "การประชุมวิชาการระดับชาติ ด้านสิ่งแวดล้อม ครั้งที่ 5",
      location: "กรุงเทพมหานคร",
      hotelName: "โรงแรมเซ็นทาราแกรนด์",
      startDate: "2026-03-15",
      endDate: "2026-03-17",
      totalParticipants: 150,
    }).returning();

    const participantData = [
      { name: "ดร.สมชาย วิทยาการ", organization: "จุฬาลงกรณ์มหาวิทยาลัย", travelMode: "airplane", travelDistanceKm: 680, hotelNights: 2, mealsCount: 6 },
      { name: "ผศ.ดร.วิภา สุขสันต์", organization: "มหาวิทยาลัยเชียงใหม่", travelMode: "airplane", travelDistanceKm: 585, hotelNights: 2, mealsCount: 6 },
      { name: "อ.ประสิทธิ์ มั่นคง", organization: "มหาวิทยาลัยขอนแก่น", travelMode: "train", travelDistanceKm: 450, hotelNights: 2, mealsCount: 5 },
      { name: "นายธนกร ใจเย็น", organization: "สถาบันวิจัยสิ่งแวดล้อม", travelMode: "car", travelDistanceKm: 120, hotelNights: 1, mealsCount: 4 },
      { name: "นางสาวพิมพ์ใจ รักษ์โลก", organization: "กรมควบคุมมลพิษ", travelMode: "bus", travelDistanceKm: 35, hotelNights: 0, mealsCount: 3 },
    ];

    await db.insert(participants).values(
      participantData.map((p) => ({ ...p, conferenceId: conf.id }))
    );

    const entryData = [
      { category: "energy", description: "ค่าไฟฟ้าห้องประชุมใหญ่ (3 วัน)", quantity: 450, unit: "kWh (ไฟฟ้า)", emissionFactor: EMISSION_FACTORS.electricity_kwh, totalCarbonKg: 450 * EMISSION_FACTORS.electricity_kwh },
      { category: "energy", description: "เครื่องปรับอากาศห้องประชุม (24 ชม.)", quantity: 24, unit: "ชม. (เครื่องปรับอากาศ)", emissionFactor: EMISSION_FACTORS.ac_hour, totalCarbonKg: 24 * EMISSION_FACTORS.ac_hour },
      { category: "materials", description: "เอกสารประกอบการประชุม", quantity: 500, unit: "แผ่น (พิมพ์)", emissionFactor: EMISSION_FACTORS.printing_page, totalCarbonKg: 500 * EMISSION_FACTORS.printing_page },
      { category: "materials", description: "แบนเนอร์และป้ายประชาสัมพันธ์", quantity: 12, unit: "ตร.ม. (แบนเนอร์)", emissionFactor: EMISSION_FACTORS.banner_sqm, totalCarbonKg: 12 * EMISSION_FACTORS.banner_sqm },
      { category: "waste", description: "น้ำดื่มบรรจุขวด", quantity: 600, unit: "ลิตร (น้ำ)", emissionFactor: EMISSION_FACTORS.water_liter, totalCarbonKg: 600 * EMISSION_FACTORS.water_liter },
    ];

    await db.insert(carbonEntries).values(
      entryData.map((e) => ({ ...e, conferenceId: conf.id }))
    );

    log("Database seeded successfully", "seed");
  } catch (err) {
    log(`Seed error: ${err}`, "seed");
  }
}
