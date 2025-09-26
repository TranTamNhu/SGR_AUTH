import { OAuth2Client } from "google-auth-library";
import prisma from "../../utils/prisma";
import { signToken } from "../../utils/jwt";
import bcrypt from "bcrypt";

export class AuthService {
    
    async register(Userdata: {email: string, username: string, password: string}) {
        const { email, username, password } = Userdata;
        const existingUser = await prisma.user.findUnique({ where: { email } }); 
      
        
        if (existingUser) {
            throw new Error("Email already in use");
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);
        const user = await prisma.user.create({
  data: {
    email,
    username,
    password: hashedPassword,
    provider: "local",
  },
});

 return {
      message: "Đăng ký thành công",
      user: {  email,username, password },
    };


       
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
}
