import { Router } from "express";
import { register, login, getProfile } from "../controllers/authController";
import { requireAuth } from "../middleware/authMiddleware";
import { validateRegister, validateLogin } from "../middleware/validationMiddleware";

const router = Router();

router.post("/register", validateRegister, register);
router.post("/login", validateLogin, login);
router.get("/profile", requireAuth as any, getProfile);

export default router;
