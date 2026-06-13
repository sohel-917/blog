import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

// Import custom backend modular route controllers
import authRoutes from "./src/server/routes/authRoutes";
import blogRoutes from "./src/server/routes/blogRoutes";
import commentRoutes from "./src/server/routes/commentRoutes";
import adminRoutes from "./src/server/routes/adminRoutes";

// Import controllers for direct matching of route specifications
import { register, login, getProfile } from "./src/server/controllers/authController";
import { getAllBlogs, getBlogById, createBlog, updateBlog, deleteBlog } from "./src/server/controllers/blogController";
import { getComments, createComment, deleteComment } from "./src/server/controllers/commentController";

import { requireAuth } from "./src/server/middleware/authMiddleware";
import { validateRegister, validateLogin, validateBlog, validateComment } from "./src/server/middleware/validationMiddleware";

dotenv.config();

function getGeminiClient() {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    throw new Error("GEMINI_API_KEY environment variable is not configured. Go to Settings > Secrets to add it.");
  }
  return new GoogleGenAI({
    apiKey: key,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      }
    }
  });
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Healthcheck
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", service: "IntelliBlog Platform Full-Stack API" });
  });

  // 1. Authentication Endpoints
  app.use("/api/auth", authRoutes);
  app.post("/register", validateRegister, register);
  app.post("/login", validateLogin, login);
  app.get("/profile", requireAuth as any, getProfile);

  // 2. Blog Posts Endpoints
  app.use("/api/blogs", blogRoutes);
  app.get("/blogs", getAllBlogs);
  app.get("/blogs/:id", getBlogById);
  app.post("/blogs", requireAuth as any, validateBlog, createBlog);
  app.put("/blogs/:id", requireAuth as any, validateBlog, updateBlog);
  app.delete("/blogs/:id", requireAuth as any, deleteBlog);

  // 3. Comments Endpoints
  app.use("/api/comments", commentRoutes);
  app.get("/comments/:blogId", getComments);
  app.post("/comments", requireAuth as any, validateComment, createComment);
  app.delete("/comments/:id", requireAuth as any, deleteComment);

  // 4. Admin Dashboard Endpoints
  app.use("/api/admin", adminRoutes);

  // 5. Gemini AI Enhancement Endpoints (Preserved)
  app.post("/api/ai/summarize", async (req, res) => {
    try {
      const { content } = req.body;
      if (!content || typeof content !== "string") {
        return res.status(400).json({ error: "Missing blog content for summarization." });
      }
      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: `Provide an elegant, bulleted summary of this blog post content. Focus on key takeaways, write in an engaging tone, and keep it under 150 words:\n\n${content}`,
      });
      res.json({ summary: response.text });
    } catch (error: any) {
      console.error("Summarization error:", error);
      res.status(500).json({ error: error.message || "Failed to generate AI summary." });
    }
  });

  app.post("/api/ai/tags", async (req, res) => {
    try {
      const { title, content } = req.body;
      if (!content || typeof content !== "string") {
        return res.status(400).json({ error: "Content is required to recommend tags." });
      }
      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: `Analyze this blog article title and body to categorize it and generate relevant SEO tags. Title: "${title || "Untitled"}"\n\nContent:\n${content}`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            required: ["category", "tags"],
            properties: {
              category: { 
                type: Type.STRING, 
                description: "A single broad category (e.g. Tech, Travel, Lifestyle, Finance, Health, Food, Cooking, Career)." 
              },
              tags: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "3 to 5 lowercase tags capturing the specific details."
              }
            }
          }
        }
      });
      const data = JSON.parse(response.text || '{"category": "Other", "tags": []}');
      res.json(data);
    } catch (error: any) {
      console.error("Tagging error:", error);
      res.status(500).json({ error: error.message || "Failed to recommend category and tags." });
    }
  });

  app.post("/api/ai/compose", async (req, res) => {
    try {
      const { prompt, keywords } = req.body;
      if (!prompt || typeof prompt !== "string") {
        return res.status(400).json({ error: "Please provide a quick topic or prompt outline." });
      }
      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: `You are a professional co-writer assistant. Generate a structured draft outline and an inspiring intro paragraph for a blog post based on this visual or text prompt: "${prompt}". Included keywords to touch on: "${keywords || "none"}". Keep it elegant, clear, and highly modern.`,
      });
      res.json({ draft: response.text });
    } catch (error: any) {
      console.error("AI composing error:", error);
      res.status(500).json({ error: error.message || "Draft co-writing assistance failed." });
    }
  });

  // Vite middleware for dev mode, otherwise serve build static assets
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  // Error Handling Middleware for Express
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error("[Express Server Error]:", err);
    res.status(err.status || 500).json({
      error: err.message || "A internal server occurred on the Blog API.",
    });
  });

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Server] IntelliBlog Backend running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Critical: Failed to launch backend server", err);
});
