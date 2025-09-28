import { Router } from "express";
import { AuthController } from "./auth.controller";

const router = Router();
const controller = new AuthController();

// B1: Redirect user sang Google
router.get("/google", (req, res) => controller.googleAuth(req, res));

// B2: Callback từ Google
router.get("/google/callback", (req, res) => controller.googleCallback(req, res));
router.post("/register", (req, res) => controller.register(req, res));
router.post("/login", AuthController.login);
router.post("/processNewToken", AuthController.processNewToken);

export default router;
