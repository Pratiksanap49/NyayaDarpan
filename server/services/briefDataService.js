import mongoose from "mongoose";
import Case from "../models/Case.js";
import Hearing from "../models/Hearing.js";
import Rojnama from "../models/Rojnama.js";

const getDayRange = (value) => {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw new Error("Invalid hearingDate");
  }

  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const end = new Date(start);
  end.setDate(end.getDate() + 1);

  return { start, end };
};

const getBriefInput = async (caseId, hearingDate) => {
  if (!mongoose.isValidObjectId(caseId)) {
    throw new Error("Invalid caseId");
  }

  const caseRecord = await Case.findById(caseId)
    .select(
      "caseNumber title caseType plaintiff defendant court status",
    )
    .lean();

  if (!caseRecord) {
    throw new Error("Case not found");
  }

  const { start, end } = getDayRange(hearingDate);
  const [hearing, approvedRojnamas] = await Promise.all([
    Hearing.findOne({
      caseId,
      hearingDate: { $gte: start, $lt: end },
    })
      .select("hearingDate time status")
      .sort({ hearingDate: 1 })
      .lean(),
    Rojnama.find({ caseId, status: "approved" })
      .select(
        "_id hearingDate purpose business orderDirections nextHearingDate",
      )
      .sort({ hearingDate: 1 })
      .lean(),
  ]);

  return {
    case: {
      caseNumber: caseRecord.caseNumber,
      title: caseRecord.title,
      caseType: caseRecord.caseType,
      plaintiff: caseRecord.plaintiff,
      defendant: caseRecord.defendant,
      court: caseRecord.court,
      status: caseRecord.status,
    },
    todaysHearing: hearing
      ? {
          date: hearing.hearingDate,
          time: hearing.time,
          status: hearing.status,
        }
      : null,
    rojnamas: approvedRojnamas.map((rojnama) => ({
      id: rojnama._id,
      hearingDate: rojnama.hearingDate,
      purpose: rojnama.purpose,
      business: rojnama.business,
      orderDirections: rojnama.orderDirections,
      nextHearingDate: rojnama.nextHearingDate,
    })),
  };
};

export { getBriefInput };
