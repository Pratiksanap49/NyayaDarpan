import express from "express";
import { getMe, login } from "../controllers/authController.js";
import { protect } from "../middleware/auth.js";
import asyncHandler from "../utils/asyncHandler.js";

const router = express.Router();

router.post("/login", asyncHandler(login));
router.get("/me", protect, getMe);

export default router;
