import express from "express";
import dotenv from "dotenv";
import authRouter from "./modules/auth/auth.router";

dotenv.config();

const app = express();
app.use(express.json());

app.use("/auth", authRouter);


app.listen(3000, () => {
  console.log("🚀 Server running at http://localhost:3000");
});
