import dotenv from "dotenv";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import Case from "../models/Case.js";
import Rojnama from "../models/Rojnama.js";
import { getBriefInput } from "../services/briefDataService.js";
import { generateHearingBrief } from "../services/grokService.js";

dotenv.config();

const run = async () => {
  try {
    await connectDB();
    const approvedRojnama = await Rojnama.findOne({ status: "approved" })
      .select("caseId hearingDate")
      .sort({ hearingDate: 1 })
      .lean();

    if (!approvedRojnama) {
      console.log("No approved Rojnama found; add approved hearing data first.");
      return;
    }

    const caseRecord = await Case.findById(approvedRojnama.caseId)
      .select("_id")
      .lean();
    const input = await getBriefInput(
      caseRecord._id,
      approvedRojnama.hearingDate,
    );

    console.log("Input approved Rojnama count:", input.rojnamas.length);

    const brief = await generateHearingBrief(input);
    console.log("Generated hearing brief:");
    console.log(JSON.stringify(brief, null, 2));
  } catch (error) {
    console.error("Brief test failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

run();
