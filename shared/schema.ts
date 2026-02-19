import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export * from "./models/auth";

export const conferences = pgTable("conferences", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  location: text("location").notNull(),
  hotelName: text("hotel_name").notNull(),
  startDate: text("start_date").notNull(),
  endDate: text("end_date").notNull(),
  totalParticipants: integer("total_participants").notNull().default(0),
});

export const participants = pgTable("participants", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  conferenceId: varchar("conference_id").notNull(),
  userId: varchar("user_id"),
  name: text("name").notNull(),
  organization: text("organization"),
  travelMode: text("travel_mode").notNull(),
  travelDistanceKm: real("travel_distance_km").notNull(),
  hotelNights: integer("hotel_nights").notNull().default(0),
  mealsCount: integer("meals_count").notNull().default(0),
});

export const carbonEntries = pgTable("carbon_entries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  conferenceId: varchar("conference_id").notNull(),
  category: text("category").notNull(),
  description: text("description").notNull(),
  quantity: real("quantity").notNull(),
  unit: text("unit").notNull(),
  emissionFactor: real("emission_factor").notNull(),
  totalCarbonKg: real("total_carbon_kg").notNull(),
});

export const insertConferenceSchema = createInsertSchema(conferences).omit({ id: true });
export const insertParticipantSchema = createInsertSchema(participants).omit({ id: true });
export const insertCarbonEntrySchema = createInsertSchema(carbonEntries).omit({ id: true });

export type InsertConference = z.infer<typeof insertConferenceSchema>;
export type Conference = typeof conferences.$inferSelect;
export type InsertParticipant = z.infer<typeof insertParticipantSchema>;
export type Participant = typeof participants.$inferSelect;
export type InsertCarbonEntry = z.infer<typeof insertCarbonEntrySchema>;
export type CarbonEntry = typeof carbonEntries.$inferSelect;

export const TRAVEL_MODES = ["airplane", "car", "train", "bus", "motorcycle", "other"] as const;
export type TravelMode = typeof TRAVEL_MODES[number];

export const CARBON_CATEGORIES = ["transportation", "accommodation", "food", "energy", "materials", "waste"] as const;
export type CarbonCategory = typeof CARBON_CATEGORIES[number];

export const EMISSION_FACTORS: Record<string, number> = {
  airplane: 0.255,
  car: 0.171,
  train: 0.041,
  bus: 0.089,
  motorcycle: 0.103,
  other: 0.150,
  hotel_night: 21.0,
  meal: 2.5,
  electricity_kwh: 0.527,
  ac_hour: 0.9,
  paper_kg: 1.84,
  printing_page: 0.005,
  water_liter: 0.0003,
  banner_sqm: 3.5,
};

export const TRAVEL_MODE_LABELS: Record<string, string> = {
  airplane: "เครื่องบิน",
  car: "รถยนต์",
  train: "รถไฟ",
  bus: "รถบัส",
  motorcycle: "รถจักรยานยนต์",
  other: "อื่นๆ",
};

export const CATEGORY_LABELS: Record<string, string> = {
  transportation: "การเดินทาง",
  accommodation: "ที่พัก",
  food: "อาหาร",
  energy: "พลังงาน",
  materials: "วัสดุ/อุปกรณ์",
  waste: "ขยะ/ของเสีย",
};
