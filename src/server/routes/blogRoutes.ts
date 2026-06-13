import { Router } from "express";
import { getAllBlogs, getBlogById, createBlog, updateBlog, deleteBlog } from "../controllers/blogController";
import { requireAuth } from "../middleware/authMiddleware";
import { validateBlog } from "../middleware/validationMiddleware";

const router = Router();

router.get("/", getAllBlogs);
router.get("/:id", getBlogById);
router.post("/", requireAuth as any, validateBlog, createBlog);
router.put("/:id", requireAuth as any, validateBlog, updateBlog);
router.delete("/:id", requireAuth as any, deleteBlog);

export default router;
