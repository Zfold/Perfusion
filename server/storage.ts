import { surgicalCases, type SurgicalCase, type InsertSurgicalCase } from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, sql } from "drizzle-orm";

export interface IStorage {
  createSurgicalCase(surgicalCase: InsertSurgicalCase): Promise<SurgicalCase>;
  getAllSurgicalCases(): Promise<SurgicalCase[]>;
  getSurgicalCaseById(id: string): Promise<SurgicalCase | undefined>;
  getSimilarCases(caseType: string, surgeon: string): Promise<SurgicalCase[]>;
  deleteSurgicalCase(id: string): Promise<void>;
  updateSurgicalCase(id: string, surgicalCase: Partial<InsertSurgicalCase>): Promise<SurgicalCase | undefined>;
}

export class DatabaseStorage implements IStorage {
  async createSurgicalCase(insertCase: InsertSurgicalCase): Promise<SurgicalCase> {
    const [surgicalCase] = await db
      .insert(surgicalCases)
      .values(insertCase)
      .returning();
    return surgicalCase;
  }

  async getAllSurgicalCases(): Promise<SurgicalCase[]> {
    return await db
      .select()
      .from(surgicalCases)
      .orderBy(desc(surgicalCases.createdAt));
  }

  async getSurgicalCaseById(id: string): Promise<SurgicalCase | undefined> {
    const [surgicalCase] = await db
      .select()
      .from(surgicalCases)
      .where(eq(surgicalCases.id, id));
    return surgicalCase || undefined;
  }

  async getSimilarCases(caseType: string, surgeon: string): Promise<SurgicalCase[]> {
    return await db
      .select()
      .from(surgicalCases)
      .where(and(
        sql`LOWER(${surgicalCases.caseType}) = LOWER(${caseType})`,
        eq(surgicalCases.surgeon, surgeon)
      ))
      .orderBy(desc(surgicalCases.createdAt))
      .limit(10);
  }

  async deleteSurgicalCase(id: string): Promise<void> {
    await db
      .delete(surgicalCases)
      .where(eq(surgicalCases.id, id));
  }

  async updateSurgicalCase(id: string, updateCase: Partial<InsertSurgicalCase>): Promise<SurgicalCase | undefined> {
    const [surgicalCase] = await db
      .update(surgicalCases)
      .set(updateCase)
      .where(eq(surgicalCases.id, id))
      .returning();
    return surgicalCase || undefined;
  }
}

export const storage = new DatabaseStorage();
