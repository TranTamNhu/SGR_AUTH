import express from "express";
import dotenv from "dotenv";
import authRouter from "./modules/auth/auth.router";

dotenv.config();

const app = express();
app.use(express.json());

app.use("/auth", authRouter);

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});
