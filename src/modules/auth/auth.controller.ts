import { Request, Response } from "express";
import { AuthService } from "./auth.service";

const service = new AuthService();

export class AuthController {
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
      return res.json(result); // hoặc redirect về FE kèm token
    } catch (err: any) {
      return res.status(500).json({ message: err.message });
    }
  }
}
