import { OAuth2Client } from "google-auth-library";
import prisma from "../../utils/prisma";
import { signToken } from "../../utils/jwt";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken"; 
import transporter from "../../configs/mailer.config"

import nodemailer from "nodemailer";
import { sendVerificationEmail } from "../../utils/email";
export class AuthService {
    
     async register(Userdata: { email: string, username: string, password: string }) {
    const { email, username, password } = Userdata;

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) throw new Error("Email already in use");

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: { email, username, password: hashedPassword, provider: "local" },
    });

    // Tạo token verify email
    const token = jwt.sign({ id: user.id }, process.env.EMAIL_TOKEN_SECRET!, { expiresIn: "1h" });

    // Gửi email xác thực
    await sendVerificationEmail(user.email, token);

    return { message: "Đăng ký thành công. Vui lòng kiểm tra email để xác thực." };
  };

   static async verifyEmail(token: string) {
  try {
    const decoded: any = jwt.verify(token, process.env.EMAIL_TOKEN_SECRET!);

    const user = await prisma.user.update({
      where: { id: decoded.id },
      data: { isVerified: true },
    });

    return user;
  } catch {
    throw new Error("Token không hợp lệ hoặc đã hết hạn");
  }
}

 static async login(email: string, password: string) {
    const accessTokenSecret = process.env.ACCESS_TOKEN_SECRET!;
    const refreshTokenSecret = process.env.REFRESH_TOKEN_SECRET!;
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw new Error("Invalid email");
    }
    const isMatch = await bcrypt.compare(password, user.password as string);

    if (!isMatch) {
      throw new Error("Invalid password");
    }
    const payload = { id: user.id, email: user.email };
    const accessToken = jwt.sign(payload, accessTokenSecret, {
      expiresIn: "6h", // accessToken nên ngắn hạn
    });

    // Tạo refreshToken
    const refreshToken = jwt.sign(payload, refreshTokenSecret, {
      expiresIn: "7d", // refreshToken dài hạn hơn
    });

    return { accessToken, refreshToken, user };
  }

  

  private client: OAuth2Client;

  constructor() {
    this.client = new OAuth2Client(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      process.env.GOOGLE_REDIRECT_URI
    );
  }

  

  // B1: Tạo URL để user login Google
  getGoogleAuthUrl() {
    return this.client.generateAuthUrl({
      access_type: "offline",
      prompt: "consent",
      scope: ["profile", "email"],
    });
  }

  // B2: Xử lý callback từ Google
  async handleGoogleCallback(code: string) {
    const { tokens } = await this.client.getToken(code);
    this.client.setCredentials(tokens);

    const ticket = await this.client.verifyIdToken({
      idToken: tokens.id_token!,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    if (!payload || !payload.email) {
      throw new Error("Google login failed");
    }

    let user = await prisma.user.findUnique({ where: { email: payload.email } });
    if (!user) {
      user = await prisma.user.create({
        data: {
          email: payload.email,
          username: payload.name || "No Name",
          provider: "google",
        },
      });
    }

    const token = signToken({ userId: user.id, email: user.email });

    return { user, token };
  }
  static async refreshAccessToken(refreshToken: string)
  : Promise<{ newAccessToken: string; newRefreshToken: string }> {
    const accessTokenSecret = process.env.ACCESS_TOKEN_SECRET!;
    const refreshTokenSecret = process.env.REFRESH_TOKEN_SECRET!;

    return new Promise((resolve, reject) => {
      jwt.verify(refreshToken, refreshTokenSecret, async (err, decoded: any) => {
        if (err) return reject(new Error("Refresh token không hợp lệ"));

        // Tìm user trong database bằng Prisma
        const user = await prisma.user.findUnique({
          where: { id: decoded.id },
        });

        if (!user) return reject(new Error("Người dùng không tồn tại"));

        const payload = { id: user.id, email: user.email };

        const newAccessToken  = jwt.sign(payload, accessTokenSecret, {
          expiresIn: "15m",
        });

        const newRefreshToken = jwt.sign(payload, refreshTokenSecret, {
          expiresIn: "7d",
        });

        resolve({ newAccessToken, newRefreshToken });
      });
    });
  }
 
 static generateOTP(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
 }

  static async sendOtpToEmail(email: string) {
    const user = await prisma.user.findUnique({ where: { email } });  
    if (!user) throw new Error("Email không tồn tại");

    const otp = this.generateOTP();
    const otpExpiresAt = new Date(Date.now() + 5 * 60 * 1000);

   await prisma.user.update({
      where: { email },
      data: {
        otp,
        otpExpiresAt,
      },
    });


    await transporter.sendMail({
      from: `"Support" <${process.env.SMTP_USER}>`,
      to: email,
      subject: "Mã OTP khôi phục mật khẩu",
      html: `<p>Mã OTP của bạn là: <b>${otp}</b>. Mã có hiệu lực trong 5 phút.</p>`,
    });

    return { message: "Đã gửi OTP tới email." };
  }

 static async verifyOtpAndResetPassword(
    email: string,
    otp: string,
    newPassword: string
  ) {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) throw new Error("Email không tồn tại");

    if (!user.otp || !user.otpExpiresAt) {
      throw new Error("OTP không tồn tại hoặc chưa được cấp");
    }

    if (user.otp !== otp) {
      throw new Error("OTP không chính xác");
    }

    if (user.otpExpiresAt < new Date()) {
      throw new Error("OTP đã hết hạn");
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await prisma.user.update({
      where: { email },
      data: {
        password: hashedPassword,
        otp: null,
        otpExpiresAt: null,
      },
    });

    return { message: "Mật khẩu đã được đặt lại thành công" };
  }


  
}

