import express from "express";
import {
  signUp,
  login,
  verifyOtp,
  readProfile,
} from "../controllers/auth.controller.js";
import { verifyToken } from "../middlewares/auth.middlewares.js";

const router = express.Router();

// SIGNUP
router.post("/signup", signUp);

// LOGIN (email/phone + password → OTP)
router.post("/login", login);

// VERIFY OTP → JWT token
router.post("/verify-otp", verifyOtp);

// PROFILE → protected route
router.get("/profile", verifyToken, readProfile);

export default router;
