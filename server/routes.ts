import type { Express } from "express";
import { createServer, type Server } from "http";
import multer from 'multer';
import { storage } from "./storage";
import { 
  insertSurgicalCaseSchema, 
  insertUserCaseTypeSchema,
  insertUserSurgeonSchema,
  insertUserArterialCannulaSchema,
  insertUserCardioplegiaTypeSchema,
  insertUserVenousCannulationSchema,
  insertUserMiscSchema
} from "@shared/schema";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { z } from "zod";
import { getSurgicalAssistantResponse, uploadFileToAssistant, listAssistantFiles, deleteAssistantFile } from "./openai";
import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Setup multer for file uploads (memory storage)
  const upload = multer({ 
    storage: multer.memoryStorage(),
    limits: {
      fileSize: 50 * 1024 * 1024, // 50MB limit
    }
  });

  // Setup authentication
  await setupAuth(app);

  // Auth user route
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Create a new surgical case (protected)
  app.post("/api/cases", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const validatedData = insertSurgicalCaseSchema.parse(req.body);
      const surgicalCase = await storage.createSurgicalCase(validatedData, userId);
      res.json(surgicalCase);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid case data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to create case" });
      }
    }
  });

  // Get all surgical cases (protected)
  app.get("/api/cases", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const cases = await storage.getAllSurgicalCases(userId);
      res.json(cases);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch cases" });
    }
  });

  // Get similar cases for suggestions (protected)
  app.get("/api/cases/similar", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { caseType, surgeon } = req.query;
      
      if (!caseType || !surgeon) {
        return res.status(400).json({ message: "caseType and surgeon are required" });
      }

      const similarCases = await storage.getSimilarCases(
        caseType as string,
        surgeon as string,
        userId
      );
      res.json(similarCases);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch similar cases" });
    }
  });

  // Get user case types (protected)
  app.get("/api/case-types", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const caseTypes = await storage.getUserCaseTypes(userId);
      res.json(caseTypes);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch case types" });
    }
  });

  // Add new case type (protected)
  app.post("/api/case-types", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const validatedData = insertUserCaseTypeSchema.parse(req.body);
      const caseType = await storage.addUserCaseType(validatedData, userId);
      res.json(caseType);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid case type data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to add case type" });
      }
    }
  });

  // Get user surgeons (protected)
  app.get("/api/surgeons", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const surgeons = await storage.getUserSurgeons(userId);
      res.json(surgeons);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch surgeons" });
    }
  });

  // Add new surgeon (protected)
  app.post("/api/surgeons", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const validatedData = insertUserSurgeonSchema.parse(req.body);
      const surgeon = await storage.addUserSurgeon(validatedData, userId);
      res.json(surgeon);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid surgeon data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to add surgeon" });
      }
    }
  });

  // Get user arterial cannulas (protected)
  app.get("/api/arterial-cannulas", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const cannulas = await storage.getUserArterialCannulas(userId);
      res.json(cannulas);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch arterial cannulas" });
    }
  });

  // Add new arterial cannula (protected)
  app.post("/api/arterial-cannulas", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const validatedData = insertUserArterialCannulaSchema.parse(req.body);
      const cannula = await storage.addUserArterialCannula(validatedData, userId);
      res.json(cannula);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid arterial cannula data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to add arterial cannula" });
      }
    }
  });

  // Get user cardioplegia types (protected)
  app.get("/api/cardioplegia-types", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const cardioplegiaTypes = await storage.getUserCardioplegiaTypes(userId);
      res.json(cardioplegiaTypes);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch cardioplegia types" });
    }
  });

  // Add new cardioplegia type (protected)
  app.post("/api/cardioplegia-types", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const validatedData = insertUserCardioplegiaTypeSchema.parse(req.body);
      const cardioplegiaType = await storage.addUserCardioplegiaType(validatedData, userId);
      res.json(cardioplegiaType);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid cardioplegia type data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to add cardioplegia type" });
      }
    }
  });

  // Get suggestions based on similar cases (protected)
  app.get("/api/suggestions", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { caseType, surgeon } = req.query;
      
      if (!caseType || !surgeon) {
        return res.status(400).json({ message: "caseType and surgeon are required" });
      }

      const similarCases = await storage.getSimilarCases(
        caseType as string,
        surgeon as string,
        userId
      );

      // Also get case-type specific REDO statistics
      const caseTypeOnlyCases = await storage.getAllSurgicalCases(userId).then(allCases => 
        allCases.filter(c => c.caseType === caseType)
      );

      // Calculate case-type specific REDO statistics
      const caseTypeRedoStats = {
        total: caseTypeOnlyCases.length,
        redoCount: caseTypeOnlyCases.filter(c => c.redo === 'yes').length,
        primaryCount: caseTypeOnlyCases.filter(c => c.redo === 'no').length
      };
      const redoPercentage = caseTypeRedoStats.total > 0 
        ? Math.round((caseTypeRedoStats.redoCount / caseTypeRedoStats.total) * 100) 
        : 0;

      if (similarCases.length === 0) {
        return res.json({ 
          suggestions: null, 
          count: 0,
          caseTypeStats: {
            redoPercentage,
            totalCaseTypeCases: caseTypeRedoStats.total,
            message: caseTypeRedoStats.total > 0 
              ? `${redoPercentage}% of ${(caseType as string).toUpperCase()} cases in your history were REDOs`
              : `No historical data for ${(caseType as string).toUpperCase()} cases`
          }
        });
      }

      // Calculate most common values for each field
      const fieldCounts = {
        redo: {} as Record<string, number>,
        weight: {} as Record<string, number>,
        height: {} as Record<string, number>,
        bsa: {} as Record<string, number>,
        arterialCannula: {} as Record<string, number>,
        venousCannulation: {} as Record<string, number>,
        cardioplegiaType: {} as Record<string, number>,
        notes: {} as Record<string, number>,
      };

      similarCases.forEach(surgicalCase => {
        fieldCounts.redo[surgicalCase.redo] = (fieldCounts.redo[surgicalCase.redo] || 0) + 1;
        fieldCounts.weight[surgicalCase.weight] = (fieldCounts.weight[surgicalCase.weight] || 0) + 1;
        fieldCounts.height[surgicalCase.height] = (fieldCounts.height[surgicalCase.height] || 0) + 1;
        fieldCounts.bsa[surgicalCase.bsa] = (fieldCounts.bsa[surgicalCase.bsa] || 0) + 1;
        fieldCounts.arterialCannula[surgicalCase.arterialCannula] = (fieldCounts.arterialCannula[surgicalCase.arterialCannula] || 0) + 1;
        fieldCounts.venousCannulation[surgicalCase.venousCannulation] = (fieldCounts.venousCannulation[surgicalCase.venousCannulation] || 0) + 1;
        fieldCounts.cardioplegiaType[surgicalCase.cardioplegiaType] = (fieldCounts.cardioplegiaType[surgicalCase.cardioplegiaType] || 0) + 1;
        fieldCounts.notes[surgicalCase.notes] = (fieldCounts.notes[surgicalCase.notes] || 0) + 1;
      });

      // Get most common value for each field
      const getMostCommon = (counts: Record<string, number>) => {
        const entries = Object.entries(counts);
        if (entries.length === 0) return "";
        return entries.reduce((a, b) => counts[a[0]] > counts[b[0]] ? a : b)[0];
      };

      const suggestions = {
        redo: getMostCommon(fieldCounts.redo),
        weight: getMostCommon(fieldCounts.weight),
        height: getMostCommon(fieldCounts.height),
        bsa: getMostCommon(fieldCounts.bsa),
        arterialCannula: getMostCommon(fieldCounts.arterialCannula),
        venousCannulation: getMostCommon(fieldCounts.venousCannulation),
        cardioplegiaType: getMostCommon(fieldCounts.cardioplegiaType),
        notes: getMostCommon(fieldCounts.notes),
      };

      // Get alternative options (second most common)
      const getAlternatives = (counts: Record<string, number>, exclude: string) => {
        return Object.entries(counts)
          .filter(([key]) => key !== exclude)
          .sort(([, a], [, b]) => b - a)
          .slice(0, 2)
          .map(([key, count]) => ({ value: key, count }));
      };

      const alternatives = {
        redo: getAlternatives(fieldCounts.redo, suggestions.redo),
        weight: getAlternatives(fieldCounts.weight, suggestions.weight),
        height: getAlternatives(fieldCounts.height, suggestions.height),
        bsa: getAlternatives(fieldCounts.bsa, suggestions.bsa),
        arterialCannula: getAlternatives(fieldCounts.arterialCannula, suggestions.arterialCannula),
        venousCannulation: getAlternatives(fieldCounts.venousCannulation, suggestions.venousCannulation),
        cardioplegiaType: getAlternatives(fieldCounts.cardioplegiaType, suggestions.cardioplegiaType),
        notes: getAlternatives(fieldCounts.notes, suggestions.notes),
      };

      res.json({
        suggestions,
        alternatives,
        count: similarCases.length,
        caseTypeStats: {
          redoPercentage,
          totalCaseTypeCases: caseTypeRedoStats.total,
          message: `${redoPercentage}% of ${(caseType as string).toUpperCase()} cases in your history were REDOs`
        }
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to generate suggestions" });
    }
  });

  // Get a specific case by ID (protected)
  app.get("/api/cases/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const surgicalCase = await storage.getSurgicalCaseById(req.params.id, userId);
      if (!surgicalCase) {
        return res.status(404).json({ message: "Case not found" });
      }
      res.json(surgicalCase);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch case" });
    }
  });

  // Update a case (protected)
  app.patch("/api/cases/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const validatedData = insertSurgicalCaseSchema.partial().parse(req.body);
      const surgicalCase = await storage.updateSurgicalCase(req.params.id, validatedData, userId);
      if (!surgicalCase) {
        return res.status(404).json({ message: "Case not found" });
      }
      res.json(surgicalCase);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid case data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to update case" });
      }
    }
  });

  // Delete a case (protected)
  app.delete("/api/cases/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      await storage.deleteSurgicalCase(req.params.id, userId);
      res.json({ message: "Case deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete case" });
    }
  });

  // Get user venous cannulations (protected)
  app.get("/api/venous-cannulations", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const venousCannulations = await storage.getUserVenousCannulations(userId);
      res.json(venousCannulations);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch venous cannulations" });
    }
  });

  // Add new venous cannulation (protected)
  app.post("/api/venous-cannulations", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const validatedData = insertUserVenousCannulationSchema.parse(req.body);
      const venousCannulation = await storage.addUserVenousCannulation(validatedData, userId);
      res.json(venousCannulation);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid venous cannulation data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to add venous cannulation" });
      }
    }
  });

  // Get user misc (protected)
  app.get("/api/misc", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const misc = await storage.getUserMisc(userId);
      res.json(misc);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch misc" });
    }
  });

  // Add new misc (protected)
  app.post("/api/misc", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const validatedData = insertUserMiscSchema.parse(req.body);
      const misc = await storage.addUserMisc(validatedData, userId);
      res.json(misc);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid misc data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to add misc" });
      }
    }
  });

  // Initialize chat functionality with OpenAI
  // Note: Using OpenAI GPT-5 for medical/surgical AI assistance

  // Create a new chat thread (FIXED: now creates real OpenAI thread)
  app.post("/api/chat/thread", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      // Create a real OpenAI thread instead of fake sessionId
      const thread = await (openai as any).beta.threads.create();
      
      console.log(`🆕 Created real OpenAI thread for user ${userId}: ${thread.id}`);
      res.json({ threadId: thread.id });
    } catch (error) {
      console.error("Error creating OpenAI chat thread:", error);
      res.status(500).json({ message: "Failed to create chat thread" });
    }
  });

  // Send a message to the OpenAI surgical assistant with document access
  app.post("/api/chat/message", isAuthenticated, async (req: any, res) => {
    try {
      const { threadId, message } = req.body;

      if (!threadId || !message) {
        return res.status(400).json({ message: "Thread ID and message are required" });
      }

      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "Authentication required" });
      }

      console.log("Processing message for session:", threadId, "user:", userId);

      // For OpenAI, we'll maintain conversation history in a simple way
      // In a production app, you might want to store this in a database or cache
      // For now, we'll simulate a conversation by just sending the current message
      const conversationHistory: Array<{ role: 'user' | 'assistant'; content: string }> = [];

      // Get response from OpenAI surgical assistant with document access
      const { response, threadId: newThreadId } = await getSurgicalAssistantResponse(conversationHistory, message, userId, threadId);

      res.json({
        message: response,
        threadId: newThreadId,
      });
    } catch (error) {
      console.error("Error sending message to OpenAI:", error);
      res.status(500).json({ message: "Failed to send message to surgical assistant" });
    }
  });

  // Simple file management without complex ACL system
  
  // Direct file upload to OpenAI with user ownership tracking (SECURITY FIX)
  app.post("/api/files/upload", isAuthenticated, upload.single('file'), async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      // Check if file was uploaded via multer
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }
      
      const file = req.file.buffer;
      const filename = req.file.originalname;
      const contentType = req.file.mimetype; // Use actual content type
      
      // Pass userId and contentType for ownership tracking
      const fileId = await uploadFileToAssistant(file, filename, userId, contentType);
      console.log(`✅ File uploaded to OpenAI by user ${userId}: ${filename} -> ${fileId}`);
      
      res.json({ 
        success: true, 
        message: "File uploaded successfully",
        fileId: fileId,
        filename: filename
      });
    } catch (error) {
      console.error("Error uploading file to OpenAI:", error);
      res.status(500).json({ error: "Failed to upload file" });
    }
  });


  // List OpenAI files filtered by user ownership (SECURITY FIX)
  app.get("/api/files", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      // Pass userId to get only user-owned files
      const files = await listAssistantFiles(userId);
      
      // Transform to match expected frontend format
      const transformedFiles = files.map(file => ({
        id: file.id,
        name: file.filename,
        size: file.bytes,
        contentType: 'application/octet-stream', // OpenAI doesn't provide content type
        uploaded: new Date(file.created_at * 1000), // Convert Unix timestamp
        path: `/files/${file.id}` // Virtual path for frontend compatibility
      }));
      
      console.log(`📂 Listed ${transformedFiles.length} files for user ${userId}`);
      res.json(transformedFiles);
    } catch (error) {
      console.error("Error listing OpenAI files:", error);
      res.status(500).json({ error: "Failed to list files" });
    }
  });

  // File download from OpenAI (for frontend compatibility)
  app.get("/files/:fileId", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const { fileId } = req.params;
      
      // For OpenAI files, we can't directly download them through our API
      // OpenAI doesn't provide direct download URLs for assistant files
      // This endpoint exists for frontend compatibility but returns info about the file
      const files = await listAssistantFiles(userId);
      const file = files.find(f => f.id === fileId);
      
      if (!file) {
        return res.status(404).json({ error: "File not found" });
      }
      
      res.json({
        message: "File exists in OpenAI system",
        filename: file.filename,
        id: file.id,
        size: file.bytes,
        note: "Files are used by AI assistant for document search. Direct download not available."
      });
    } catch (error) {
      console.error("Error accessing file:", error);
      return res.status(500).json({ error: "Failed to access file" });
    }
  });

  // Delete a file from OpenAI with user ownership validation (SECURITY FIX)
  app.delete("/api/files/:fileId", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { fileId } = req.params;
      
      // Pass userId for ownership validation
      const success = await deleteAssistantFile(fileId, userId);
      
      if (success) {
        console.log(`🗑️ File deleted from OpenAI by user ${userId}: ${fileId}`);
        res.json({ message: "File deleted successfully" });
      } else {
        res.status(404).json({ error: "File not found or access denied" });
      }
    } catch (error) {
      console.error("Error deleting OpenAI file:", error);
      res.status(500).json({ error: "Failed to delete file" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
