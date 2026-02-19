import { eq } from "drizzle-orm";
import { db } from "./db";
import {
  conferences,
  participants,
  carbonEntries,
  type Conference,
  type InsertConference,
  type Participant,
  type InsertParticipant,
  type CarbonEntry,
  type InsertCarbonEntry,
  EMISSION_FACTORS,
} from "@shared/schema";

export interface IStorage {
  getConference(): Promise<Conference | undefined>;
  upsertConference(data: InsertConference): Promise<Conference>;

  getParticipants(conferenceId?: string): Promise<Participant[]>;
  getParticipant(id: string): Promise<Participant | undefined>;
  createParticipant(data: InsertParticipant): Promise<Participant>;
  deleteParticipant(id: string): Promise<void>;

  getCarbonEntries(conferenceId?: string): Promise<CarbonEntry[]>;
  createCarbonEntry(data: InsertCarbonEntry): Promise<CarbonEntry>;
  deleteCarbonEntry(id: string): Promise<void>;

  getSummary(): Promise<{
    totalCarbonKg: number;
    perCapitaCarbonKg: number;
    byCategory: { category: string; totalKg: number }[];
    byTravelMode: { mode: string; count: number; totalKg: number }[];
  }>;
}

export class DatabaseStorage implements IStorage {
  async getConference(): Promise<Conference | undefined> {
    const rows = await db.select().from(conferences).limit(1);
    return rows[0];
  }

  async upsertConference(data: InsertConference): Promise<Conference> {
    const existing = await this.getConference();
    if (existing) {
      const [updated] = await db
        .update(conferences)
        .set(data)
        .where(eq(conferences.id, existing.id))
        .returning();
      return updated;
    }
    const [created] = await db.insert(conferences).values(data).returning();
    return created;
  }

  async getParticipants(): Promise<Participant[]> {
    return db.select().from(participants);
  }

  async getParticipant(id: string): Promise<Participant | undefined> {
    const rows = await db.select().from(participants).where(eq(participants.id, id));
    return rows[0];
  }

  async createParticipant(data: InsertParticipant): Promise<Participant> {
    const conf = await this.getConference();
    const insertData = { ...data, conferenceId: conf?.id ?? "" };
    const [created] = await db.insert(participants).values(insertData).returning();
    return created;
  }

  async deleteParticipant(id: string): Promise<void> {
    await db.delete(participants).where(eq(participants.id, id));
  }

  async getCarbonEntries(): Promise<CarbonEntry[]> {
    return db.select().from(carbonEntries);
  }

  async createCarbonEntry(data: InsertCarbonEntry): Promise<CarbonEntry> {
    const conf = await this.getConference();
    const insertData = { ...data, conferenceId: conf?.id ?? data.conferenceId ?? "" };
    const [created] = await db.insert(carbonEntries).values(insertData).returning();
    return created;
  }

  async deleteCarbonEntry(id: string): Promise<void> {
    await db.delete(carbonEntries).where(eq(carbonEntries.id, id));
  }

  async getSummary() {
    const allParticipants = await this.getParticipants();
    const allEntries = await this.getCarbonEntries();

    let travelCarbonTotal = 0;
    let accommodationCarbonTotal = 0;
    let foodCarbonTotal = 0;

    const travelModeMap = new Map<string, { count: number; totalKg: number }>();

    for (const p of allParticipants) {
      const factor = EMISSION_FACTORS[p.travelMode] ?? 0.15;
      const travelCo2 = p.travelDistanceKm * factor;
      const hotelCo2 = p.hotelNights * EMISSION_FACTORS.hotel_night;
      const mealCo2 = p.mealsCount * EMISSION_FACTORS.meal;

      travelCarbonTotal += travelCo2;
      accommodationCarbonTotal += hotelCo2;
      foodCarbonTotal += mealCo2;

      const existing = travelModeMap.get(p.travelMode) || { count: 0, totalKg: 0 };
      existing.count += 1;
      existing.totalKg += travelCo2;
      travelModeMap.set(p.travelMode, existing);
    }

    const categoryMap = new Map<string, number>();
    if (travelCarbonTotal > 0) categoryMap.set("transportation", travelCarbonTotal);
    if (accommodationCarbonTotal > 0) categoryMap.set("accommodation", accommodationCarbonTotal);
    if (foodCarbonTotal > 0) categoryMap.set("food", foodCarbonTotal);

    for (const entry of allEntries) {
      const current = categoryMap.get(entry.category) ?? 0;
      categoryMap.set(entry.category, current + entry.totalCarbonKg);
    }

    const totalCarbonKg = Array.from(categoryMap.values()).reduce((a, b) => a + b, 0);
    const participantCount = allParticipants.length || 1;

    return {
      totalCarbonKg: Math.round(totalCarbonKg * 100) / 100,
      perCapitaCarbonKg: Math.round((totalCarbonKg / participantCount) * 100) / 100,
      byCategory: Array.from(categoryMap.entries()).map(([category, totalKg]) => ({
        category,
        totalKg: Math.round(totalKg * 100) / 100,
      })),
      byTravelMode: Array.from(travelModeMap.entries()).map(([mode, data]) => ({
        mode,
        count: data.count,
        totalKg: Math.round(data.totalKg * 100) / 100,
      })),
    };
  }

}

export const storage = new DatabaseStorage();
