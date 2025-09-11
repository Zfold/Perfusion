import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertSurgicalCaseSchema } from "@shared/schema";
import { z } from "zod";
import OpenAI from "openai";

export async function registerRoutes(app: Express): Promise<Server> {
  // Create a new surgical case
  app.post("/api/cases", async (req, res) => {
    try {
      const validatedData = insertSurgicalCaseSchema.parse(req.body);
      const surgicalCase = await storage.createSurgicalCase(validatedData);
      res.json(surgicalCase);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid case data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to create case" });
      }
    }
  });

  // Get all surgical cases
  app.get("/api/cases", async (req, res) => {
    try {
      const cases = await storage.getAllSurgicalCases();
      res.json(cases);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch cases" });
    }
  });

  // Get similar cases for suggestions
  app.get("/api/cases/similar", async (req, res) => {
    try {
      const { caseType, surgeon } = req.query;
      
      if (!caseType || !surgeon) {
        return res.status(400).json({ message: "caseType and surgeon are required" });
      }

      const similarCases = await storage.getSimilarCases(
        caseType as string,
        surgeon as string
      );
      res.json(similarCases);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch similar cases" });
    }
  });

  // Get suggestions based on similar cases
  app.get("/api/suggestions", async (req, res) => {
    try {
      const { caseType, surgeon } = req.query;
      
      if (!caseType || !surgeon) {
        return res.status(400).json({ message: "caseType and surgeon are required" });
      }

      const similarCases = await storage.getSimilarCases(
        caseType as string,
        surgeon as string
      );

      // Also get case-type specific REDO statistics
      const caseTypeOnlyCases = await storage.getAllSurgicalCases().then(allCases => 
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
              ? `${redoPercentage}% of ${caseType.toUpperCase()} cases in your history were REDOs`
              : `No historical data for ${caseType.toUpperCase()} cases`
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
        svcEntry: {} as Record<string, number>,
        ivcEntry: {} as Record<string, number>,
        femVenous: {} as Record<string, number>,
        femArterial: {} as Record<string, number>,
        cardioplegiaType: {} as Record<string, number>,
        notes: {} as Record<string, number>,
      };

      similarCases.forEach(surgicalCase => {
        fieldCounts.redo[surgicalCase.redo] = (fieldCounts.redo[surgicalCase.redo] || 0) + 1;
        fieldCounts.weight[surgicalCase.weight] = (fieldCounts.weight[surgicalCase.weight] || 0) + 1;
        fieldCounts.height[surgicalCase.height] = (fieldCounts.height[surgicalCase.height] || 0) + 1;
        fieldCounts.bsa[surgicalCase.bsa] = (fieldCounts.bsa[surgicalCase.bsa] || 0) + 1;
        fieldCounts.arterialCannula[surgicalCase.arterialCannula] = (fieldCounts.arterialCannula[surgicalCase.arterialCannula] || 0) + 1;
        fieldCounts.svcEntry[surgicalCase.svcEntry] = (fieldCounts.svcEntry[surgicalCase.svcEntry] || 0) + 1;
        fieldCounts.ivcEntry[surgicalCase.ivcEntry] = (fieldCounts.ivcEntry[surgicalCase.ivcEntry] || 0) + 1;
        fieldCounts.femVenous[surgicalCase.femVenous] = (fieldCounts.femVenous[surgicalCase.femVenous] || 0) + 1;
        fieldCounts.femArterial[surgicalCase.femArterial] = (fieldCounts.femArterial[surgicalCase.femArterial] || 0) + 1;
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
        svcEntry: getMostCommon(fieldCounts.svcEntry),
        ivcEntry: getMostCommon(fieldCounts.ivcEntry),
        femVenous: getMostCommon(fieldCounts.femVenous),
        femArterial: getMostCommon(fieldCounts.femArterial),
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
        svcEntry: getAlternatives(fieldCounts.svcEntry, suggestions.svcEntry),
        ivcEntry: getAlternatives(fieldCounts.ivcEntry, suggestions.ivcEntry),
        femVenous: getAlternatives(fieldCounts.femVenous, suggestions.femVenous),
        femArterial: getAlternatives(fieldCounts.femArterial, suggestions.femArterial),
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
          message: `${redoPercentage}% of ${caseType.toUpperCase()} cases in your history were REDOs`
        }
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to generate suggestions" });
    }
  });

  // Get a specific case by ID
  app.get("/api/cases/:id", async (req, res) => {
    try {
      const surgicalCase = await storage.getSurgicalCaseById(req.params.id);
      if (!surgicalCase) {
        return res.status(404).json({ message: "Case not found" });
      }
      res.json(surgicalCase);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch case" });
    }
  });

  // Update a case
  app.patch("/api/cases/:id", async (req, res) => {
    try {
      const validatedData = insertSurgicalCaseSchema.partial().parse(req.body);
      const surgicalCase = await storage.updateSurgicalCase(req.params.id, validatedData);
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

  // Delete a case
  app.delete("/api/cases/:id", async (req, res) => {
    try {
      await storage.deleteSurgicalCase(req.params.id);
      res.json({ message: "Case deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete case" });
    }
  });

  // Initialize OpenAI client
  const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });

  const ASSISTANT_ID = "asst_AjEh16GVzbDBH6KVtbqiXnQl";

  // Create a new chat thread
  app.post("/api/chat/thread", async (req, res) => {
    try {
      const thread = await openai.beta.threads.create();
      res.json({ threadId: thread.id });
    } catch (error) {
      console.error("Error creating thread:", error);
      res.status(500).json({ message: "Failed to create chat thread" });
    }
  });

  // Send a message to the assistant
  app.post("/api/chat/message", async (req, res) => {
    try {
      const { threadId, message } = req.body;
      console.log("Chat message request:", { threadId, message, hasThreadId: !!threadId });

      if (!threadId || !message) {
        console.log("Missing threadId or message:", { threadId, message });
        return res.status(400).json({ message: "Thread ID and message are required" });
      }

      // Add the user's message to the thread
      await openai.beta.threads.messages.create(threadId, {
        role: "user",
        content: message,
      });

      // Run the assistant
      console.log("Creating run for threadId:", threadId, "assistant:", ASSISTANT_ID);
      const run = await openai.beta.threads.runs.create(threadId, {
        assistant_id: ASSISTANT_ID,
      });
      console.log("Run created:", run.id);

      // Poll for completion with timeout
      console.log("Retrieving run status for threadId:", threadId, "runId:", run.id);
      // Validate IDs before calling OpenAI
      console.log("Validating IDs - threadId:", threadId, "runId:", run.id);
      if (!threadId?.startsWith('thread_') || !run.id?.startsWith('run_')) {
        throw new Error(`Invalid IDs: threadId=${threadId}, runId=${run.id}`);
      }
      
      // Use object form to eliminate parameter order ambiguity
      let runStatus = await openai.beta.threads.runs.retrieve({
        thread_id: threadId,
        run_id: run.id,
      });
      let pollCount = 0;
      const maxPolls = 60; // 60 seconds timeout
      
      while ((runStatus.status === "running" || runStatus.status === "queued") && pollCount < maxPolls) {
        await new Promise(resolve => setTimeout(resolve, 1000));
        runStatus = await openai.beta.threads.runs.retrieve(threadId, run.id);
        pollCount++;
      }

      if (pollCount >= maxPolls) {
        return res.status(504).json({ message: "Assistant response timed out" });
      }

      if (runStatus.status === "completed") {
        // Get the assistant's messages
        const messages = await openai.beta.threads.messages.list(threadId);
        const assistantMessage = messages.data.find(
          (msg) => msg.role === "assistant" && msg.run_id === run.id
        );

        if (assistantMessage && assistantMessage.content[0].type === "text") {
          res.json({
            message: assistantMessage.content[0].text.value,
            threadId: threadId,
          });
        } else {
          res.status(500).json({ message: "No response from assistant" });
        }
      } else {
        res.status(500).json({ message: "Assistant run failed", status: runStatus.status });
      }
    } catch (error) {
      console.error("Error sending message:", error);
      res.status(500).json({ message: "Failed to send message" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
