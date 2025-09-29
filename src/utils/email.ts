import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export const sendVerificationEmail = async (to: string, token: string) => {
  const verifyUrl = `${process.env.FRONTEND_URL}/auth/verify-email?token=${token}`;

  await transporter.sendMail({
    from: `"SGR Auth" <${process.env.SMTP_USER}>`,
    to,
    subject: "Xác thực tài khoản của bạn",
    html: `
      <h2>Chào bạn,</h2>
      <p>Vui lòng click vào link sau để xác thực email:</p>
      <a href="${verifyUrl}" target="_blank">Xác thực tài khoản</a>
      <p>Link này sẽ hết hạn sau 1h.</p>
    `,
  });
};
