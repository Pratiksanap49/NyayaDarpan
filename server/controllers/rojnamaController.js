import Case from "../models/Case.js";
import Rojnama from "../models/Rojnama.js";
import {
  isValidObjectId,
  validateDateField,
  validateStringField,
} from "../utils/validators.js";

const textFields = [
  "purpose",
  "business",
  "orderDirections",
];

// Return whether a case belongs to the authenticated user's court.
const caseIsInUserCourt = (caseRecord, user) =>
  caseRecord && caseRecord.court === user.courtId;

// Return the Rojnama filter allowed for the authenticated user's role.
const getRecordsVisibility = (user) => {
  if (user.role === "stenographer") {
    return { createdBy: user._id };
  }

  if (user.role === "clerk") {
    return { status: { $ne: "draft" } };
  }

  return { status: "approved" };
};

const hasInvalidObjectId = (id) => !isValidObjectId(String(id || ""));

const validateRojnamaFields = (body, current = {}) => {
  const hearingDateInput =
    body.hearingDate !== undefined ? body.hearingDate : current.hearingDate;
  const hearingDate = validateDateField(hearingDateInput, "hearingDate", {
    required: true,
  });

  if (hearingDate.error) {
    return { error: hearingDate.error };
  }

  const nextHearingDateInput =
    body.nextHearingDate !== undefined
      ? body.nextHearingDate
      : current.nextHearingDate;
  const nextHearingDate = validateDateField(
    nextHearingDateInput,
    "nextHearingDate",
  );

  if (nextHearingDate.error) {
    return { error: nextHearingDate.error };
  }

  if (
    nextHearingDate.value &&
    nextHearingDate.value < hearingDate.value
  ) {
    return {
      error: "nextHearingDate must not be before hearingDate",
    };
  }

  const values = {
    hearingDate: hearingDate.value,
    nextHearingDate: nextHearingDate.value,
  };

  for (const field of textFields) {
    const value = body[field] !== undefined ? body[field] : current[field];
    const result = validateStringField(value, field, { maxLength: 5000 });

    if (result.error) {
      return { error: result.error };
    }

    values[field] = result.value;
  }

  return { values, error: null };
};

const invalidImmutableFields = (body) =>
  ["status", "caseId", "createdBy", "remarks", "revisions"].filter(
    (field) => body[field] !== undefined,
  );

const getMissingRequiredFields = (rojnama) =>
  [
    ["purpose", rojnama.purpose],
    ["business", rojnama.business],
  ]
    .filter(
      ([, value]) =>
        value === undefined ||
        value === null ||
        String(value).trim() === "",
    )
    .map(([field]) => field);

const getRojnamaCase = async (rojnama, user) => {
  const caseId = String(rojnama.caseId || "");

  if (!isValidObjectId(caseId)) {
    return { error: "caseId must be a valid ObjectId", status: 400 };
  }

  const caseRecord = await Case.findById(caseId).select("court");

  if (!caseRecord) {
    return { error: "Case not found", status: 404 };
  }

  if (!caseIsInUserCourt(caseRecord, user)) {
    return { error: "Case is outside your court", status: 403 };
  }

  return { caseRecord };
};

// Create a draft Rojnama for a case in the stenographer's court.
const createRojnama = async (req, res) => {
  try {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const caseIdField = validateStringField(body.caseId, "caseId", {
      required: true,
    });

    if (caseIdField.error) {
      return res.status(400).json({ message: caseIdField.error });
    }

    if (!isValidObjectId(caseIdField.value)) {
      return res.status(400).json({ message: "caseId must be a valid ObjectId" });
    }

    const fieldValidation = validateRojnamaFields(body);

    if (fieldValidation.error) {
      return res.status(400).json({ message: fieldValidation.error });
    }

    const caseRecord = await Case.findById(caseIdField.value);

    if (!caseIsInUserCourt(caseRecord, req.user)) {
      return res.status(404).json({ message: "Case not found" });
    }

    const rojnama = new Rojnama({
      caseId: caseIdField.value,
      createdBy: req.user._id,
      status: "draft",
      ...fieldValidation.values,
    });
    await rojnama.save();

    return res.status(201).json(rojnama);
  } catch (error) {
    throw error;
  }
};

// Update a creator's draft or correction-needed Rojnama.
const updateRojnama = async (req, res) => {
  try {
    if (hasInvalidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid Rojnama id" });
    }

    const body = req.body && typeof req.body === "object" ? req.body : {};
    const immutableFields = invalidImmutableFields(body);

    if (immutableFields.length > 0) {
      return res.status(400).json({
        message: `Cannot update immutable fields: ${immutableFields.join(", ")}`,
      });
    }

    const rojnama = await Rojnama.findById(req.params.id);

    if (!rojnama) {
      return res.status(404).json({ message: "Rojnama not found" });
    }

    if (!rojnama.createdBy.equals(req.user._id)) {
      return res.status(403).json({ message: "Only the creator can edit this Rojnama" });
    }

    const caseValidation = await getRojnamaCase(rojnama, req.user);
    if (caseValidation.error) {
      return res
        .status(caseValidation.status)
        .json({ message: caseValidation.error });
    }

    if (!["draft", "needs_correction"].includes(rojnama.status)) {
      return res.status(409).json({
        message: "Only draft or needs_correction Rojnamas can be edited",
      });
    }

    const fieldValidation = validateRojnamaFields(body, rojnama);

    if (fieldValidation.error) {
      return res.status(400).json({ message: fieldValidation.error });
    }

    Object.assign(rojnama, fieldValidation.values);
    await rojnama.save();

    return res.json(rojnama);
  } catch (error) {
    throw error;
  }
};

// Submit a creator's complete draft for review.
const submitRojnama = async (req, res) => {
  try {
    if (hasInvalidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid Rojnama id" });
    }

    const rojnama = await Rojnama.findById(req.params.id);

    if (!rojnama) {
      return res.status(404).json({ message: "Rojnama not found" });
    }

    if (!rojnama.createdBy.equals(req.user._id)) {
      return res.status(403).json({ message: "Only the creator can submit this Rojnama" });
    }

    if (rojnama.status !== "draft") {
      return res.status(409).json({
        message: "Only draft Rojnamas can be submitted",
      });
    }

    const caseValidation = await getRojnamaCase(rojnama, req.user);
    if (caseValidation.error) {
      return res
        .status(caseValidation.status)
        .json({ message: caseValidation.error });
    }

    const fieldValidation = validateRojnamaFields({}, rojnama);
    if (fieldValidation.error) {
      return res.status(400).json({ message: fieldValidation.error });
    }

    Object.assign(rojnama, fieldValidation.values);
    const missingFields = getMissingRequiredFields(rojnama);

    if (missingFields.length > 0) {
      return res.status(400).json({
        message: `Missing required fields: ${missingFields.join(", ")}`,
      });
    }

    rojnama.status = "submitted";
    await rojnama.save();

    return res.json(rojnama);
  } catch (error) {
    throw error;
  }
};

// Return a Rojnama to its creator or an authorized same-court reviewer.
const getRojnama = async (req, res) => {
  try {
    if (hasInvalidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid Rojnama id" });
    }

    const rojnama = await Rojnama.findById(req.params.id)
      .populate("caseId", "_id caseNumber title")
      .populate("remarks.author", "_id name")
      .lean();

    if (!rojnama) {
      return res.status(404).json({ message: "Rojnama not found" });
    }

    const isCreator = rojnama.createdBy.toString() === req.user._id.toString();
    const isSameCourtReviewer =
      ["clerk", "judge"].includes(req.user.role) &&
      rojnama.caseId &&
      (await Case.exists({
        _id: rojnama.caseId._id,
        court: req.user.courtId,
      }));

    if (!isCreator && !isSameCourtReviewer) {
      return res.status(403).json({ message: "Access denied for this Rojnama" });
    }

    return res.json(rojnama);
  } catch (error) {
    throw error;
  }
};

// Return the creator's Rojnamas waiting for correction.
const listNeedsCorrectionRojnamas = async (req, res) => {
  try {
    const records = await Rojnama.find({
      createdBy: req.user._id,
      status: "needs_correction",
    })
      .populate("caseId", "_id caseNumber title")
      .populate("remarks.author", "_id name")
      .sort({ updatedAt: -1 })
      .lean();

    return res.json(records);
  } catch (error) {
    throw error;
  }
};

// Resubmit a corrected Rojnama for clerk review.
const resubmitRojnama = async (req, res) => {
  try {
    if (hasInvalidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid Rojnama id" });
    }

    const rojnama = await Rojnama.findById(req.params.id);

    if (!rojnama) {
      return res.status(404).json({ message: "Rojnama not found" });
    }

    if (!rojnama.createdBy.equals(req.user._id)) {
      return res.status(403).json({ message: "Only the creator can resubmit this Rojnama" });
    }

    const caseValidation = await getRojnamaCase(rojnama, req.user);
    if (caseValidation.error) {
      return res
        .status(caseValidation.status)
        .json({ message: caseValidation.error });
    }

    if (rojnama.status !== "needs_correction") {
      return res.status(409).json({
        message: "Only needs_correction Rojnamas can be resubmitted",
      });
    }

    const fieldValidation = validateRojnamaFields({}, rojnama);
    if (fieldValidation.error) {
      return res.status(400).json({ message: fieldValidation.error });
    }

    Object.assign(rojnama, fieldValidation.values);
    const missingFields = getMissingRequiredFields(rojnama);

    if (missingFields.length > 0) {
      return res.status(400).json({
        message: `Missing required fields: ${missingFields.join(", ")}`,
      });
    }

    rojnama.status = "resubmitted";
    await rojnama.save();

    return res.json(rojnama);
  } catch (error) {
    throw error;
  }
};

// Return the visible Rojnama records for a case in the user's court.
const listCaseRojnamas = async (req, res) => {
  try {
    const { caseId } = req.params;

    if (hasInvalidObjectId(caseId)) {
      return res.status(400).json({ message: "Invalid case id" });
    }

    const caseRecord = await Case.findById(caseId).select(
      "_id caseNumber title caseType court",
    );

    if (!caseIsInUserCourt(caseRecord, req.user)) {
      return res.status(404).json({ message: "Case not found" });
    }

    const records = await Rojnama.find({
      caseId,
      ...getRecordsVisibility(req.user),
    })
      .select("_id hearingDate purpose status nextHearingDate updatedAt")
      .sort({ hearingDate: -1, updatedAt: -1 })
      .lean();

    return res.json({
      case: {
        id: caseRecord._id,
        caseNumber: caseRecord.caseNumber,
        title: caseRecord.title,
        caseType: caseRecord.caseType,
      },
      rojnamas: records.map(
        ({
          _id,
          hearingDate,
          purpose,
          status,
          nextHearingDate,
          updatedAt,
        }) => ({
          id: _id,
          hearingDate,
          purpose,
          status,
          nextHearingDate,
          updatedAt,
        }),
      ),
    });
  } catch (error) {
    throw error;
  }
};

// Return submitted Rojnamas for clerk review, oldest first.
const listPendingRojnamas = async (req, res) => {
  try {
    const records = await Rojnama.find({
      status: { $in: ["submitted", "resubmitted"] },
    })
      .populate({
        path: "caseId",
        select: "_id caseNumber title",
        match: { court: req.user.courtId },
      })
      .sort({ createdAt: 1 })
      .lean();

    return res.json(records.filter((record) => record.caseId));
  } catch (error) {
    throw error;
  }
};

// Add a clerk's correction remark to a submitted Rojnama.
const addRemark = async (req, res) => {
  try {
    if (hasInvalidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid Rojnama id" });
    }

    const body = req.body && typeof req.body === "object" ? req.body : {};
    const textField = validateStringField(body.text, "text", {
      required: true,
      maxLength: 2000,
    });
    if (textField.error) {
      return res.status(400).json({ message: textField.error });
    }

    const rojnama = await Rojnama.findById(req.params.id);

    if (!rojnama) {
      return res.status(404).json({ message: "Rojnama not found" });
    }

    if (!["submitted", "resubmitted"].includes(rojnama.status)) {
      return res.status(409).json({
        message: "Remarks can only be added to submitted or resubmitted Rojnamas",
      });
    }

    const caseValidation = await getRojnamaCase(rojnama, req.user);
    if (caseValidation.error) {
      return res
        .status(caseValidation.status)
        .json({ message: caseValidation.error });
    }

    rojnama.revisions.push({
      version: rojnama.revisions.length + 1,
      hearingDate: rojnama.hearingDate,
      purpose: rojnama.purpose,
      business: rojnama.business,
      orderDirections: rojnama.orderDirections,
      nextHearingDate: rojnama.nextHearingDate,
      returnedRemark: textField.value,
      savedAt: new Date(),
    });
    rojnama.remarks.push({
      text: textField.value,
      author: req.user._id,
      createdAt: new Date(),
    });
    rojnama.status = "needs_correction";
    await rojnama.save();

    return res.json(rojnama);
  } catch (error) {
    throw error;
  }
};

// Approve a submitted Rojnama as a clerk.
const approveRojnama = async (req, res) => {
  try {
    if (hasInvalidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid Rojnama id" });
    }

    const rojnama = await Rojnama.findById(req.params.id);

    if (!rojnama) {
      return res.status(404).json({ message: "Rojnama not found" });
    }

    if (!["submitted", "resubmitted"].includes(rojnama.status)) {
      return res.status(409).json({
        message: "Only submitted or resubmitted Rojnamas can be approved",
      });
    }

    const caseValidation = await getRojnamaCase(rojnama, req.user);
    if (caseValidation.error) {
      return res
        .status(caseValidation.status)
        .json({ message: caseValidation.error });
    }

    rojnama.status = "approved";
    rojnama.approvedBy = req.user._id;
    await rojnama.save();

    return res.json(rojnama);
  } catch (error) {
    throw error;
  }
};

export {
  addRemark,
  approveRojnama,
  createRojnama,
  getRojnama,
  listPendingRojnamas,
  listNeedsCorrectionRojnamas,
  listCaseRojnamas,
  resubmitRojnama,
  submitRojnama,
  updateRojnama,
};
