import { Router } from "express";
import { getComments, createComment, deleteComment } from "../controllers/commentController";
import { requireAuth } from "../middleware/authMiddleware";
import { validateComment } from "../middleware/validationMiddleware";

const router = Router();

router.get("/:blogId", getComments);
router.post("/", requireAuth as any, validateComment, createComment);
router.delete("/:id", requireAuth as any, deleteComment);

export default router;
