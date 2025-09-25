import { Router } from "express";
import { AuthController } from "./auth.controller";

const router = Router();
const controller = new AuthController();

// B1: Redirect user sang Google
router.get("/google", (req, res) => controller.googleAuth(req, res));

// B2: Callback từ Google
router.get("/google/callback", (req, res) => controller.googleCallback(req, res));

export default router;
