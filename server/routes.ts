import type { Express, RequestHandler } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertParticipantSchema, insertCarbonEntrySchema, insertConferenceSchema } from "@shared/schema";
import { z } from "zod";
import { isAuthenticated } from "./replit_integrations/auth";
import { authStorage } from "./replit_integrations/auth";

const isAdmin: RequestHandler = async (req: any, res, next) => {
  try {
    const user = req.currentUser;
    if (!user || user.role !== "admin") {
      return res.status(403).json({ message: "Forbidden: admin only" });
    }
    next();
  } catch {
    res.status(500).json({ message: "Auth error" });
  }
};

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  app.get("/api/conference", async (_req, res) => {
    try {
      const conference = await storage.getConference();
      if (!conference) return res.json(null);
      res.json(conference);
    } catch {
      res.status(500).json({ message: "Failed to get conference" });
    }
  });

  app.put("/api/conference", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const parsed = insertConferenceSchema.parse(req.body);
      const conference = await storage.upsertConference(parsed);
      res.json(conference);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      res.status(500).json({ message: "Failed to save conference" });
    }
  });

  app.get("/api/participants", async (_req, res) => {
    try {
      const list = await storage.getParticipants();
      res.json(list);
    } catch {
      res.status(500).json({ message: "Failed to get participants" });
    }
  });

  app.post("/api/participants", async (req: any, res) => {
    try {
      const conference = await storage.getConference();
      if (!conference) {
        return res.status(400).json({ message: "No conference configured" });
      }
      const parsed = insertParticipantSchema.parse({ ...req.body, conferenceId: conference.id });
      const participant = await storage.createParticipant(parsed);
      res.status(201).json(participant);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      res.status(500).json({ message: "Failed to create participant" });
    }
  });

  app.delete("/api/participants/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      await storage.deleteParticipant(req.params.id as string);
      res.status(204).send();
    } catch {
      res.status(500).json({ message: "Failed to delete participant" });
    }
  });

  app.get("/api/carbon-entries", async (_req, res) => {
    try {
      const list = await storage.getCarbonEntries();
      res.json(list);
    } catch {
      res.status(500).json({ message: "Failed to get carbon entries" });
    }
  });

  app.post("/api/carbon-entries", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const parsed = insertCarbonEntrySchema.parse(req.body);
      const entry = await storage.createCarbonEntry(parsed);
      res.status(201).json(entry);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      res.status(500).json({ message: "Failed to create carbon entry" });
    }
  });

  app.delete("/api/carbon-entries/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      await storage.deleteCarbonEntry(req.params.id as string);
      res.status(204).send();
    } catch {
      res.status(500).json({ message: "Failed to delete carbon entry" });
    }
  });

  app.get("/api/summary", async (_req, res) => {
    try {
      const summary = await storage.getSummary();
      res.json(summary);
    } catch {
      res.status(500).json({ message: "Failed to get summary" });
    }
  });

  app.patch("/api/users/:id/role", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const { role } = req.body;
      if (role !== "admin" && role !== "participant") {
        return res.status(400).json({ message: "Invalid role" });
      }
      const user = await authStorage.updateUserRole(req.params.id, role);
      const { password: _, ...safeUser } = user;
      res.json(safeUser);
    } catch {
      res.status(500).json({ message: "Failed to update role" });
    }
  });

  app.get("/api/users", isAuthenticated, isAdmin, async (_req, res) => {
    try {
      const allUsers = await authStorage.getAllUsers();
      const safeUsers = allUsers.map(({ password: _, ...u }) => u);
      res.json(safeUsers);
    } catch {
      res.status(500).json({ message: "Failed to get users" });
    }
  });

  return httpServer;
}
