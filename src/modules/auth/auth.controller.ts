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
 static async processNewToken(req: Request, res: Response) {
    try {
      const refreshToken = req.cookies?.refreshToken;
      if (!refreshToken) {
        return res.status(401).json({ message: "Không có refreshToken" });
      }

      const { newAccessToken, newRefreshToken } =
        await AuthService.refreshAccessToken(refreshToken);

      // Gửi refreshToken mới trong cookie
      res.cookie("refreshToken", newRefreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production", // true nếu deploy HTTPS
        sameSite: "strict",
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 ngày
      });

      return res.json({
        data: { accessToken: newAccessToken },
        message: "Cấp accessToken mới thành công",
      });
    } catch (error: any) {
      return res.status(401).json({ message: error.message || "Lỗi xác thực" });
    }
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
  static async verifyEmail(req: Request, res: Response) {
  const { token } = req.query;
  if (!token) return res.status(400).json({ message: "Thiếu token" });

  try {
    const user = await AuthService.verifyEmail(token as string);
    return res.json({ message: "Xác thực thành công", user });
  } catch (error: any) {
    return res.status(400).json({ message: error.message });
  }
}

static async forgotPassword (req:Request, res:Response) {
    const { email } = req.body;
    const result = await AuthService.sendOtpToEmail(email);
    res.json(result);
  };

   static async verifyOtp (req:Request, res:Response) {
    const { email, otp, newPassword } = req.body;
    const result = await AuthService.verifyOtpAndResetPassword(email, otp, newPassword);
    res.status(200).json({
      message: "reset password success",
    });
  };


}
