import { Request, Response, NextFunction } from "express";

/**
 * Validates registration payloads.
 */
export function validateRegister(req: Request, res: Response, next: NextFunction) {
  const { email, password, displayName } = req.body;
  if (!email || typeof email !== "string" || !email.includes("@")) {
    return res.status(400).json({ error: "A valid email address is required." });
  }
  if (!password || typeof password !== "string" || password.length < 6) {
    return res.status(400).json({ error: "Password must be at least 6 characters long." });
  }
  if (!displayName || typeof displayName !== "string" || displayName.trim().length === 0) {
    return res.status(400).json({ error: "Display name is required and cannot be empty." });
  }
  next();
}

/**
 * Validates login payloads.
 */
export function validateLogin(req: Request, res: Response, next: NextFunction) {
  const { email, password } = req.body;
  if (!email || typeof email !== "string" || !email.includes("@")) {
    return res.status(400).json({ error: "A valid email address is required." });
  }
  if (!password || typeof password !== "string" || password.trim().length === 0) {
    return res.status(400).json({ error: "Password is required." });
  }
  next();
}

/**
 * Validates blog post payloads.
 */
export function validateBlog(req: Request, res: Response, next: NextFunction) {
  const { title, content } = req.body;
  if (!title || typeof title !== "string" || title.trim().length === 0) {
    return res.status(400).json({ error: "Blog title is required and cannot be empty." });
  }
  if (!content || typeof content !== "string" || content.trim().length === 0) {
    return res.status(400).json({ error: "Blog content is required and cannot be empty." });
  }
  next();
}

/**
 * Validates comment creation payloads.
 */
export function validateComment(req: Request, res: Response, next: NextFunction) {
  const { blogId, content } = req.body;
  if (!blogId || typeof blogId !== "string" || blogId.trim().length === 0) {
    return res.status(400).json({ error: "Blog ID is required to post a comment." });
  }
  if (!content || typeof content !== "string" || content.trim().length === 0) {
    return res.status(400).json({ error: "Comment content is required and cannot be empty." });
  }
  next();
}
