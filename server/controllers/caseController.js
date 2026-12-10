import Case from "../models/Case.js";
import User from "../models/User.js";
import {
  isValidObjectId,
  validateEnumField,
  validateStringField,
} from "../utils/validators.js";

const getCaseJudges = async (req, res) => {
  const judges = await User.find({
    role: "judge",
    courtId: req.user.courtId,
  })
    .select("_id name")
    .sort({ name: 1 })
    .lean();

  return res.json(judges);
};

const getCourtCases = async (req, res) => {
  const caseFilter =
    req.user.role === "judge"
      ? { judge: req.user._id }
      : {
          court:
            req.user.role === "stenographer"
              ? req.user.courtId || null
              : req.user.courtId,
        };
  const cases = await Case.find(caseFilter)
    .select("_id caseNumber title caseType plaintiff defendant judge status")
    .populate("judge", "name")
    .sort({ caseNumber: 1 })
    .lean();

  return res.json(
    cases.map(
      ({
        _id,
        caseNumber,
        title,
        caseType,
        plaintiff,
        defendant,
        judge,
        status,
      }) => ({
        id: _id.toString(),
        caseNumber,
        title,
        caseType,
        plaintiff,
        defendant,
        judge: judge?.name || "-",
        status,
      }),
    ),
  );
};

const createCase = async (req, res) => {
  const body =
    req.body && typeof req.body === "object" ? req.body : {};
  const requiredStringFields = [
    "caseNumber",
    "title",
    "plaintiff",
    "defendant",
  ];
  const values = {};

  for (const field of requiredStringFields) {
    const result = validateStringField(body[field], field, { required: true });

    if (result.error) {
      return res.status(400).json({ message: result.error });
    }

    values[field] = result.value;
  }

  const caseType = validateEnumField(
    body.caseType,
    "caseType",
    Case.schema.path("caseType").enumValues,
    { required: true },
  );
  if (caseType.error) {
    return res.status(400).json({ message: caseType.error });
  }
  values.caseType = caseType.value;

  const statusValue =
    body.status === undefined
      ? Case.schema.path("status").defaultValue
      : body.status;
  const status = validateEnumField(
    statusValue,
    "status",
    Case.schema.path("status").enumValues,
    { required: true },
  );
  if (status.error) {
    return res.status(400).json({ message: status.error });
  }

  const judgeField = validateStringField(body.judge, "judge", {
    required: true,
  });
  if (judgeField.error) {
    return res.status(400).json({ message: judgeField.error });
  }

  if (!req.user.courtId?.trim()) {
    return res
      .status(400)
      .json({ message: "Your account has no assigned court" });
  }

  if (!isValidObjectId(judgeField.value)) {
    return res.status(400).json({ message: "judge must be a valid ObjectId" });
  }

  try {
    const duplicate = await Case.exists({ caseNumber: values.caseNumber });

    if (duplicate) {
      return res
        .status(409)
        .json({ message: "A case with this case number already exists" });
    }

    const judge = await User.exists({
      _id: judgeField.value,
      role: "judge",
      courtId: req.user.courtId,
    });

    if (!judge) {
      return res.status(400).json({
        message: "judge must reference a judge assigned to your court",
      });
    }

    const createdCase = await Case.create({
      ...values,
      judge: judgeField.value,
      court: req.user.courtId.trim(),
      status: status.value,
    });

    return res.status(201).json(createdCase);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "A case with this case number already exists",
      });
    }

    throw error;
  }
};

export { createCase, getCaseJudges, getCourtCases };
