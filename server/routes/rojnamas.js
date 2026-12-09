import express from "express";
import {
  addRemark,
  approveRojnama,
  createRojnama,
  getRojnama,
  listNeedsCorrectionRojnamas,
  listPendingRojnamas,
  listCaseRojnamas,
  resubmitRojnama,
  submitRojnama,
  updateRojnama,
} from "../controllers/rojnamaController.js";
import { authorize, protect } from "../middleware/auth.js";
import asyncHandler from "../utils/asyncHandler.js";

const router = express.Router();

router.post(
  "/",
  protect,
  authorize("stenographer"),
  asyncHandler(createRojnama),
);
router.put("/:id", protect, authorize("stenographer"), asyncHandler(updateRojnama));
router.patch(
  "/:id/resubmit",
  protect,
  authorize("stenographer"),
  asyncHandler(resubmitRojnama),
);
router.patch(
  "/:id/submit",
  protect,
  authorize("stenographer"),
  asyncHandler(submitRojnama),
);
router.get(
  "/pending",
  protect,
  authorize("clerk"),
  asyncHandler(listPendingRojnamas),
);
router.get(
  "/needs-correction",
  protect,
  authorize("stenographer"),
  asyncHandler(listNeedsCorrectionRojnamas),
);
router.patch(
  "/:id/remarks",
  protect,
  authorize("clerk"),
  asyncHandler(addRemark),
);
router.patch(
  "/:id/approve",
  protect,
  authorize("clerk"),
  asyncHandler(approveRojnama),
);
router.get(
  "/case/:caseId",
  protect,
  authorize("stenographer", "clerk", "judge"),
  asyncHandler(listCaseRojnamas),
);
router.get(
  "/:id",
  protect,
  authorize("stenographer", "clerk", "judge"),
  asyncHandler(getRojnama),
);

export default router;
