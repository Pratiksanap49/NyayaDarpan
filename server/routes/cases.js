import express from "express";
import { createCase, getCaseJudges } from "../controllers/caseController.js";
import { authorize, protect } from "../middleware/auth.js";

const router = express.Router();
const clerkOnly = [protect, authorize("clerk")];

router.get("/judges", ...clerkOnly, getCaseJudges);
router.post("/", ...clerkOnly, createCase);

export default router;
