import express from "express";
import {
  createCase,
  getCaseJudges,
  getCourtCases,
} from "../controllers/caseController.js";
import { authorize, protect } from "../middleware/auth.js";
import asyncHandler from "../utils/asyncHandler.js";

const router = express.Router();
const clerkOnly = [protect, authorize("clerk")];

router.get("/judges", ...clerkOnly, asyncHandler(getCaseJudges));
router.get("/", ...clerkOnly, asyncHandler(getCourtCases));
router.post("/", ...clerkOnly, asyncHandler(createCase));

export default router;
