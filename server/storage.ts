import { users, surgicalCases, userCaseTypes, type User, type SurgicalCase, type UpsertUser, type InsertSurgicalCase, type InsertUserCaseType, type UserCaseType } from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, sql } from "drizzle-orm";

export interface IStorage {
  // User operations for Replit Auth
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  
  // Case operations (now user-specific)
  createSurgicalCase(surgicalCase: InsertSurgicalCase, userId: string): Promise<SurgicalCase>;
  getAllSurgicalCases(userId: string): Promise<SurgicalCase[]>;
  getSurgicalCaseById(id: string, userId: string): Promise<SurgicalCase | undefined>;
  getSimilarCases(caseType: string, surgeon: string, userId: string): Promise<SurgicalCase[]>;
  deleteSurgicalCase(id: string, userId: string): Promise<void>;
  updateSurgicalCase(id: string, surgicalCase: Partial<InsertSurgicalCase>, userId: string): Promise<SurgicalCase | undefined>;
  
  // Case type operations
  getUserCaseTypes(userId: string): Promise<UserCaseType[]>;
  addUserCaseType(caseTypeData: InsertUserCaseType, userId: string): Promise<UserCaseType>;
}

export class DatabaseStorage implements IStorage {
  // User operations for Replit Auth
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // Case operations (now user-specific)
  async createSurgicalCase(insertCase: InsertSurgicalCase, userId: string): Promise<SurgicalCase> {
    const [surgicalCase] = await db
      .insert(surgicalCases)
      .values({ ...insertCase, userId })
      .returning();
    return surgicalCase;
  }

  async getAllSurgicalCases(userId: string): Promise<SurgicalCase[]> {
    return await db
      .select()
      .from(surgicalCases)
      .where(eq(surgicalCases.userId, userId))
      .orderBy(desc(surgicalCases.createdAt));
  }

  async getSurgicalCaseById(id: string, userId: string): Promise<SurgicalCase | undefined> {
    const [surgicalCase] = await db
      .select()
      .from(surgicalCases)
      .where(and(eq(surgicalCases.id, id), eq(surgicalCases.userId, userId)));
    return surgicalCase || undefined;
  }

  async getSimilarCases(caseType: string, surgeon: string, userId: string): Promise<SurgicalCase[]> {
    return await db
      .select()
      .from(surgicalCases)
      .where(and(
        eq(surgicalCases.userId, userId),
        sql`LOWER(${surgicalCases.caseType}) = LOWER(${caseType})`,
        eq(surgicalCases.surgeon, surgeon)
      ))
      .orderBy(desc(surgicalCases.createdAt))
      .limit(10);
  }

  async deleteSurgicalCase(id: string, userId: string): Promise<void> {
    await db
      .delete(surgicalCases)
      .where(and(eq(surgicalCases.id, id), eq(surgicalCases.userId, userId)));
  }

  async updateSurgicalCase(id: string, updateCase: Partial<InsertSurgicalCase>, userId: string): Promise<SurgicalCase | undefined> {
    const [surgicalCase] = await db
      .update(surgicalCases)
      .set(updateCase)
      .where(and(eq(surgicalCases.id, id), eq(surgicalCases.userId, userId)))
      .returning();
    return surgicalCase || undefined;
  }

  // Case type operations
  async getUserCaseTypes(userId: string): Promise<UserCaseType[]> {
    return await db
      .select()
      .from(userCaseTypes)
      .where(eq(userCaseTypes.userId, userId))
      .orderBy(userCaseTypes.caseType);
  }

  async addUserCaseType(caseTypeData: InsertUserCaseType, userId: string): Promise<UserCaseType> {
    const [caseType] = await db
      .insert(userCaseTypes)
      .values({ ...caseTypeData, userId })
      .onConflictDoNothing()
      .returning();
    
    // If no row was inserted due to conflict, fetch the existing one
    if (!caseType) {
      const [existing] = await db
        .select()
        .from(userCaseTypes)
        .where(and(
          eq(userCaseTypes.userId, userId),
          eq(userCaseTypes.caseType, caseTypeData.caseType)
        ));
      return existing;
    }
    
    return caseType;
  }
}

export const storage = new DatabaseStorage();
