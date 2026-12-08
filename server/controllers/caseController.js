import mongoose from "mongoose";
import Case from "../models/Case.js";
import User from "../models/User.js";

const getCaseJudges = async (req, res) => {
  try {
    const judges = await User.find({
      role: "judge",
      courtId: req.user.courtId,
    })
      .select("_id name")
      .sort({ name: 1 })
      .lean();

    return res.json(judges);
  } catch (error) {
    return res.status(500).json({ message: "Failed to load judges" });
  }
};

const getCourtCases = async (req, res) => {
  try {
    const cases = await Case.find({ court: req.user.courtId })
      .select("_id caseNumber title")
      .sort({ caseNumber: 1 })
      .lean();

    return res.json(
      cases.map(({ _id, caseNumber, title }) => ({
        id: _id.toString(),
        caseNumber,
        title,
      })),
    );
  } catch (error) {
    return res.status(500).json({ message: "Failed to load cases" });
  }
};

const createCase = async (req, res) => {
  const body =
    req.body && typeof req.body === "object" ? req.body : {};
  const requiredFields = [
    "caseNumber",
    "title",
    "caseType",
    "plaintiff",
    "defendant",
    "judge",
  ];
  const values = Object.fromEntries(
    requiredFields.map((field) => [
      field,
      typeof body[field] === "string" ? body[field].trim() : "",
    ]),
  );
  const missingFields = requiredFields.filter((field) => !values[field]);

  if (missingFields.length > 0) {
    return res.status(400).json({
      message: `Required fields are missing: ${missingFields.join(", ")}`,
    });
  }

  if (!req.user.courtId?.trim()) {
    return res
      .status(400)
      .json({ message: "Your account has no assigned court" });
  }

  if (!mongoose.isValidObjectId(values.judge)) {
    return res.status(400).json({ message: "Please select a valid judge" });
  }

  try {
    const duplicate = await Case.exists({ caseNumber: values.caseNumber });

    if (duplicate) {
      return res
        .status(409)
        .json({ message: "A case with this case number already exists" });
    }

    const judge = await User.exists({
      _id: values.judge,
      role: "judge",
      courtId: req.user.courtId,
    });

    if (!judge) {
      return res.status(400).json({
        message: "Please select a judge assigned to your court",
      });
    }

    const createdCase = await Case.create({
      ...values,
      court: req.user.courtId.trim(),
      status: Case.schema.path("status").defaultValue,
    });

    return res.status(201).json(createdCase);
  } catch (error) {
    if (error.code === 11000 && error.keyPattern?.caseNumber) {
      return res.status(409).json({
        message: "A case with this case number already exists",
      });
    }

    if (error instanceof mongoose.Error.ValidationError) {
      return res.status(400).json({ message: error.message });
    }

    return res.status(500).json({ message: "Failed to create case" });
  }
};

export { createCase, getCaseJudges, getCourtCases };
