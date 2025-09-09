import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const surgicalCases = pgTable("surgical_cases", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  caseType: text("case_type").notNull(),
  redo: text("redo").notNull(),
  weight: text("weight").notNull(),
  height: text("height").notNull(),
  bsa: text("bsa").notNull(),
  surgeon: text("surgeon").notNull(),
  arterialCannula: text("arterial_cannula").notNull(),
  venousCannula: text("venous_cannula").notNull(),
  cardioplegiaType: text("cardioplegia_type").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertSurgicalCaseSchema = createInsertSchema(surgicalCases).omit({
  id: true,
  createdAt: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertSurgicalCase = z.infer<typeof insertSurgicalCaseSchema>;
export type SurgicalCase = typeof surgicalCases.$inferSelect;
