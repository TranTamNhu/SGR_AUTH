import { Request, Response } from "express";
import { AuthService } from "./auth.service";

const service = new AuthService();

export class AuthController {
  async register(req: Request, res: Response) {
    const { email, username, password } = req.body;

    const result = await service.register({ email, username, password });
    return res.status(201).json(result);
  }
  static async login(req: Request, res: Response) {
    const { email, password } = req.body;
    const { accessToken, refreshToken } = await AuthService.login(
      email,
      password
    );

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: false, // true nếu dùng HTTPS
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    return res.json({
      data: { accessToken },
      message: "Login successfully",
    });
  }

  

  async googleAuth(req: Request, res: Response) {
    try {
      const url = service.getGoogleAuthUrl();
      return res.json(url);
    } catch (err: any) {
      return res.status(500).json({ message: err.message });
    }
  }

  async googleCallback(req: Request, res: Response) {
    try {
      const code = req.query.code as string;
      const result = await service.handleGoogleCallback(code);
      return res.json(result);
    } catch (err: any) {
      return res.status(500).json({ message: err.message });
    }
  }
}
