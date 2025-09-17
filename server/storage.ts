import { 
  users, 
  surgicalCases, 
  userCaseTypes, 
  userSurgeons,
  userArterialCannulas,
  userCardioplegiaTypes,
  userVenousCannulations,
  userMisc,
  userFiles,
  userVectorStores,
  type User, 
  type SurgicalCase, 
  type UpsertUser, 
  type InsertSurgicalCase, 
  type InsertUserCaseType, 
  type UserCaseType,
  type InsertUserSurgeon,
  type UserSurgeon,
  type InsertUserArterialCannula,
  type UserArterialCannula,
  type InsertUserCardioplegiaType,
  type UserCardioplegiaType,
  type InsertUserVenousCannulation,
  type UserVenousCannulation,
  type InsertUserMisc,
  type UserMisc,
  type InsertUserFile,
  type UserFile,
  type InsertUserVectorStore,
  type UserVectorStore
} from "@shared/schema";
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
  
  // Field type operations
  getUserCaseTypes(userId: string): Promise<UserCaseType[]>;
  addUserCaseType(caseTypeData: InsertUserCaseType, userId: string): Promise<UserCaseType>;
  getUserSurgeons(userId: string): Promise<UserSurgeon[]>;
  addUserSurgeon(surgeonData: InsertUserSurgeon, userId: string): Promise<UserSurgeon>;
  getUserArterialCannulas(userId: string): Promise<UserArterialCannula[]>;
  addUserArterialCannula(cannulaData: InsertUserArterialCannula, userId: string): Promise<UserArterialCannula>;
  getUserCardioplegiaTypes(userId: string): Promise<UserCardioplegiaType[]>;
  addUserCardioplegiaType(cardioplegiaData: InsertUserCardioplegiaType, userId: string): Promise<UserCardioplegiaType>;
  getUserVenousCannulations(userId: string): Promise<UserVenousCannulation[]>;
  addUserVenousCannulation(cannulationData: InsertUserVenousCannulation, userId: string): Promise<UserVenousCannulation>;
  getUserMisc(userId: string): Promise<UserMisc[]>;
  addUserMisc(miscData: InsertUserMisc, userId: string): Promise<UserMisc>;
  
  // File operations (user-specific for security)
  trackUserFile(fileData: InsertUserFile, userId: string): Promise<UserFile>;
  getUserFiles(userId: string): Promise<UserFile[]>;
  getUserFileByOpenAIId(openaiFileId: string, userId: string): Promise<UserFile | undefined>;
  deleteUserFile(openaiFileId: string, userId: string): Promise<boolean>;
  
  // Vector store operations (SECURITY FIX: per-user isolation)
  getUserVectorStore(userId: string): Promise<UserVectorStore | undefined>;
  createUserVectorStore(vectorStoreData: InsertUserVectorStore, userId: string): Promise<UserVectorStore>;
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

  // Field type operations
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

  async getUserSurgeons(userId: string): Promise<UserSurgeon[]> {
    return await db
      .select()
      .from(userSurgeons)
      .where(eq(userSurgeons.userId, userId))
      .orderBy(userSurgeons.surgeon);
  }

  async addUserSurgeon(surgeonData: InsertUserSurgeon, userId: string): Promise<UserSurgeon> {
    const [surgeon] = await db
      .insert(userSurgeons)
      .values({ ...surgeonData, userId })
      .onConflictDoNothing()
      .returning();
    
    // If no row was inserted due to conflict, fetch the existing one
    if (!surgeon) {
      const [existing] = await db
        .select()
        .from(userSurgeons)
        .where(and(
          eq(userSurgeons.userId, userId),
          eq(userSurgeons.surgeon, surgeonData.surgeon)
        ));
      return existing;
    }
    
    return surgeon;
  }

  async getUserArterialCannulas(userId: string): Promise<UserArterialCannula[]> {
    return await db
      .select()
      .from(userArterialCannulas)
      .where(eq(userArterialCannulas.userId, userId))
      .orderBy(userArterialCannulas.arterialCannula);
  }

  async addUserArterialCannula(cannulaData: InsertUserArterialCannula, userId: string): Promise<UserArterialCannula> {
    const [cannula] = await db
      .insert(userArterialCannulas)
      .values({ ...cannulaData, userId })
      .onConflictDoNothing()
      .returning();
    
    // If no row was inserted due to conflict, fetch the existing one
    if (!cannula) {
      const [existing] = await db
        .select()
        .from(userArterialCannulas)
        .where(and(
          eq(userArterialCannulas.userId, userId),
          eq(userArterialCannulas.arterialCannula, cannulaData.arterialCannula)
        ));
      return existing;
    }
    
    return cannula;
  }

  async getUserCardioplegiaTypes(userId: string): Promise<UserCardioplegiaType[]> {
    return await db
      .select()
      .from(userCardioplegiaTypes)
      .where(eq(userCardioplegiaTypes.userId, userId))
      .orderBy(userCardioplegiaTypes.cardioplegiaType);
  }

  async addUserCardioplegiaType(cardioplegiaData: InsertUserCardioplegiaType, userId: string): Promise<UserCardioplegiaType> {
    const [cardioplegia] = await db
      .insert(userCardioplegiaTypes)
      .values({ ...cardioplegiaData, userId })
      .onConflictDoNothing()
      .returning();
    
    // If no row was inserted due to conflict, fetch the existing one
    if (!cardioplegia) {
      const [existing] = await db
        .select()
        .from(userCardioplegiaTypes)
        .where(and(
          eq(userCardioplegiaTypes.userId, userId),
          eq(userCardioplegiaTypes.cardioplegiaType, cardioplegiaData.cardioplegiaType)
        ));
      return existing;
    }
    
    return cardioplegia;
  }

  async getUserVenousCannulations(userId: string): Promise<UserVenousCannulation[]> {
    return await db
      .select()
      .from(userVenousCannulations)
      .where(eq(userVenousCannulations.userId, userId))
      .orderBy(userVenousCannulations.venousCannulation);
  }

  async addUserVenousCannulation(cannulationData: InsertUserVenousCannulation, userId: string): Promise<UserVenousCannulation> {
    const [cannulation] = await db
      .insert(userVenousCannulations)
      .values({ ...cannulationData, userId })
      .onConflictDoNothing()
      .returning();
    
    // If no row was inserted due to conflict, fetch the existing one
    if (!cannulation) {
      const [existing] = await db
        .select()
        .from(userVenousCannulations)
        .where(and(
          eq(userVenousCannulations.userId, userId),
          eq(userVenousCannulations.venousCannulation, cannulationData.venousCannulation)
        ));
      return existing;
    }
    
    return cannulation;
  }

  async getUserMisc(userId: string): Promise<UserMisc[]> {
    return await db
      .select()
      .from(userMisc)
      .where(eq(userMisc.userId, userId))
      .orderBy(userMisc.misc);
  }

  async addUserMisc(miscData: InsertUserMisc, userId: string): Promise<UserMisc> {
    const [misc] = await db
      .insert(userMisc)
      .values({ ...miscData, userId })
      .onConflictDoNothing()
      .returning();
    
    // If no row was inserted due to conflict, fetch the existing one
    if (!misc) {
      const [existing] = await db
        .select()
        .from(userMisc)
        .where(and(
          eq(userMisc.userId, userId),
          eq(userMisc.misc, miscData.misc)
        ));
      return existing;
    }
    
    return misc;
  }

  // File operations (user-specific for security)
  async trackUserFile(fileData: InsertUserFile, userId: string): Promise<UserFile> {
    const [userFile] = await db
      .insert(userFiles)
      .values({ ...fileData, userId })
      .returning();
    return userFile;
  }

  async getUserFiles(userId: string): Promise<UserFile[]> {
    return await db
      .select()
      .from(userFiles)
      .where(eq(userFiles.userId, userId))
      .orderBy(desc(userFiles.createdAt));
  }

  async getUserFileByOpenAIId(openaiFileId: string, userId: string): Promise<UserFile | undefined> {
    const [userFile] = await db
      .select()
      .from(userFiles)
      .where(and(
        eq(userFiles.openaiFileId, openaiFileId),
        eq(userFiles.userId, userId)
      ));
    return userFile;
  }

  async deleteUserFile(openaiFileId: string, userId: string): Promise<boolean> {
    const result = await db
      .delete(userFiles)
      .where(and(
        eq(userFiles.openaiFileId, openaiFileId),
        eq(userFiles.userId, userId)
      ))
      .returning();
    return result.length > 0;
  }

  // Vector store operations (SECURITY FIX: per-user isolation)
  async getUserVectorStore(userId: string): Promise<UserVectorStore | undefined> {
    const [vectorStore] = await db
      .select()
      .from(userVectorStores)
      .where(eq(userVectorStores.userId, userId));
    return vectorStore;
  }

  async createUserVectorStore(vectorStoreData: InsertUserVectorStore, userId: string): Promise<UserVectorStore> {
    const [vectorStore] = await db
      .insert(userVectorStores)
      .values({ ...vectorStoreData, userId })
      .returning();
    return vectorStore;
  }
}

export const storage = new DatabaseStorage();
