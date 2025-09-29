import { Router } from "express";
import { AuthController } from "./auth.controller";
import { checkVerified } from "../../middlewares/checkVerified.middleware";

const router = Router();
const controller = new AuthController();

// B1: Redirect user sang Google
router.get("/google", (req, res) => controller.googleAuth(req, res));

// B2: Callback từ Google
router.get("/google/callback", (req, res) => controller.googleCallback(req, res));
router.post("/register", (req, res) => controller.register(req, res));
router.post("/login",checkVerified, AuthController.login);
router.post("/processNewToken", AuthController.processNewToken);
router.get("/verify-email", AuthController.verifyEmail);
router.post("/forgot-password", AuthController.forgotPassword);
router.post("/reset-password", AuthController.verifyOtp);



export default router;
