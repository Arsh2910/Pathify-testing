import express from "express";
import rateLimit from "express-rate-limit";
import * as authController from "../controllers/auth.controller";
import { protect } from "../middlewares/auth.middleware";
import { validateRequest } from "../middlewares/validate.middleware";
import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  updatePasswordSchema,
} from "../validators/auth.validator";

const router = express.Router();

// Password reset has a stricter limit than the general auth endpoints to
// reduce both email abuse and repeated six-digit code guesses.
const passwordResetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    status: "fail",
    message: "Too many password reset attempts. Please try again in 15 minutes.",
  },
});

router.post(
  "/register",
  validateRequest(registerSchema),
  authController.register,
);
router.post("/login", validateRequest(loginSchema), authController.login);
router.post("/google", authController.googleAuth);

router.post(
  "/forgot-password",
  passwordResetLimiter,
  validateRequest(forgotPasswordSchema),
  authController.forgotPassword,
);

router.post(
  "/reset-password",
  passwordResetLimiter,
  validateRequest(resetPasswordSchema),
  authController.resetPassword,
);

// Protected routes
router.get("/me", protect, authController.getMe);
router.patch(
  "/update-password",
  protect,
  validateRequest(updatePasswordSchema),
  authController.updatePassword,
);
router.delete("/account", protect, authController.deleteAccount);

export default router;
