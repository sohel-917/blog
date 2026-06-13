import express from "express";
import { requireAuth } from "../middleware/authMiddleware";
import { requireAdmin } from "../middleware/adminMiddleware";
import { 
  getAdminStats, 
  getAllUsers, 
  updateUserRole, 
  deleteUser, 
  deleteAnyBlog, 
  deleteAnyComment 
} from "../controllers/adminController";

const router = express.Router();

// All administrative actions require regular login authentication and administrative profile clearances
router.use(requireAuth as any);
router.use(requireAdmin as any);

/**
 * @route   GET /api/admin/stats
 * @desc    Load composite dashboard stats and graphical analytical projections
 * @access  Private Admin
 */
router.get("/stats", getAdminStats as any);

/**
 * @route   GET /api/admin/users
 * @desc    List all registered platform creator profiles
 * @access  Private Admin
 */
router.get("/users", getAllUsers as any);

/**
 * @route   PATCH /api/admin/users/:uid/role
 * @desc    Promote or adjust user privileges
 * @access  Private Admin
 */
router.patch("/users/:uid/role", updateUserRole as any);

/**
 * @route   DELETE /api/admin/users/:uid
 * @desc    Purge specific user profiles from databases
 * @access  Private Admin
 */
router.delete("/users/:uid", deleteUser as any);

/**
 * @route   DELETE /api/admin/blogs/:id
 * @desc    Delete any inappropriate blog posting
 * @access  Private Admin
 */
router.delete("/blogs/:id", deleteAnyBlog as any);

/**
 * @route   DELETE /api/admin/comments/:id
 * @desc    Delete any inappropriate comment contribution
 * @access  Private Admin
 */
router.delete("/comments/:id", deleteAnyComment as any);

export default router;
