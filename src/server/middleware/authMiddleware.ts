import { Request, Response, NextFunction } from "express";
import { verifyToken } from "../utils/auth";

/**
 * Custom-extended Express Request type supporting authenticated user injection.
 */
export interface AuthenticatedRequest extends Request {
  user?: {
    uid: string;
    email: string;
    displayName: string;
  };
}

/**
 * Middleware requiring JWT authentication.
 */
export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ error: "Access denied. Authentication token is missing or malformed." });
    }

    const token = authHeader.split(" ")[1];
    const decoded = verifyToken(token);

    req.user = {
      uid: decoded.uid,
      email: decoded.email,
      displayName: decoded.displayName,
    };

    next();
  } catch (error: any) {
    return res.status(401).json({ error: "Authentication failed. Token is invalid or expired." });
  }
}
