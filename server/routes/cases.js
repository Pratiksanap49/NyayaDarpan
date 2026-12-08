import express from "express";
import {
  createCase,
  getCaseJudges,
  getCourtCases,
} from "../controllers/caseController.js";
import { authorize, protect } from "../middleware/auth.js";

const router = express.Router();
const clerkOnly = [protect, authorize("clerk")];

router.get("/judges", ...clerkOnly, getCaseJudges);
router.get("/", ...clerkOnly, getCourtCases);
router.post("/", ...clerkOnly, createCase);

export default router;
