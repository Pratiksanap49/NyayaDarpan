import express from "express";
import {
  getTodaySchedule,
  getTodayStats,
  scheduleHearing,
} from "../controllers/hearingController.js";
import { authorize, protect } from "../middleware/auth.js";
import asyncHandler from "../utils/asyncHandler.js";

const router = express.Router();
const allowedRoles = authorize("clerk", "judge", "stenographer");

router.get("/today", protect, allowedRoles, asyncHandler(getTodaySchedule));
router.get("/stats", protect, allowedRoles, asyncHandler(getTodayStats));
router.post("/", protect, authorize("clerk"), asyncHandler(scheduleHearing));

export default router;
