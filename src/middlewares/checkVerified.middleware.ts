import { Request, Response, NextFunction } from "express";
import prisma from "../utils/prisma"; // chỉnh lại đường dẫn cho đúng

export const checkVerified = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: "Thiếu email" });
    }

    // Tìm user theo email
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      return res.status(404).json({ message: "User không tồn tại" });
    }

    // Kiểm tra đã xác thực chưa
    if (!user.isVerified) {
      return res.status(403).json({ message: "Tài khoản chưa xác thực email" });
    }

    // Nếu ok thì cho đi tiếp
    next();
  } catch (error: any) {
    return res.status(500).json({ message: error.message || "Lỗi server" });
  }
};
