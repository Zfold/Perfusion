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
  svcEntry: text("svc_entry").notNull().default(""),
  ivcEntry: text("ivc_entry").notNull().default(""),
  femVenous: text("fem_venous").notNull().default(""),
  femArterial: text("fem_arterial").notNull().default(""),
  cardioplegiaType: text("cardioplegia_type").notNull(),
  notes: text("notes").notNull().default(""),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertSurgicalCaseSchema = createInsertSchema(surgicalCases)
  .omit({ id: true, createdAt: true })
  .extend({
    svcEntry: z.string().optional(),
    ivcEntry: z.string().optional(),
    femVenous: z.string().optional(),
    femArterial: z.string().optional(),
    notes: z.string().optional(),
  });

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertSurgicalCase = z.infer<typeof insertSurgicalCaseSchema>;
export type SurgicalCase = typeof surgicalCases.$inferSelect;
