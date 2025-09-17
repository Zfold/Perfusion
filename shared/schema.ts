import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, index, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table for Replit Auth
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// Users table for Replit Auth
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const surgicalCases = pgTable("surgical_cases", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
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

// User case types table for dropdown management
export const userCaseTypes = pgTable("user_case_types", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  caseType: text("case_type").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  uniqueUserCaseType: sql`UNIQUE(user_id, case_type)`,
}));

// User schemas for Replit Auth
export const upsertUserSchema = createInsertSchema(users).pick({
  id: true,
  email: true,
  firstName: true,
  lastName: true,
  profileImageUrl: true,
});

export const insertSurgicalCaseSchema = createInsertSchema(surgicalCases)
  .omit({ id: true, createdAt: true, userId: true })
  .extend({
    svcEntry: z.string().optional(),
    ivcEntry: z.string().optional(),
    femVenous: z.string().optional(),
    femArterial: z.string().optional(),
    notes: z.string().optional(),
  });

// Case type schemas
export const insertUserCaseTypeSchema = createInsertSchema(userCaseTypes)
  .omit({ id: true, createdAt: true, userId: true })
  .pick({ caseType: true });

export type UpsertUser = z.infer<typeof upsertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertSurgicalCase = z.infer<typeof insertSurgicalCaseSchema>;
export type SurgicalCase = typeof surgicalCases.$inferSelect;
export type InsertUserCaseType = z.infer<typeof insertUserCaseTypeSchema>;
export type UserCaseType = typeof userCaseTypes.$inferSelect;
