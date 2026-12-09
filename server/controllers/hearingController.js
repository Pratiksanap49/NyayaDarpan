import mongoose from "mongoose";
import Case from "../models/Case.js";
import Hearing from "../models/Hearing.js";
import Rojnama from "../models/Rojnama.js";

const parseHearingDate = (value) => {
  if (typeof value !== "string" || !value.trim()) {
    return null;
  }

  const dateOnly = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  let date;

  if (dateOnly) {
    const [, year, month, day] = dateOnly;
    date = new Date(Number(year), Number(month) - 1, Number(day));

    if (
      date.getFullYear() !== Number(year) ||
      date.getMonth() !== Number(month) - 1 ||
      date.getDate() !== Number(day)
    ) {
      return null;
    }
  } else {
    date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return null;
    }
  }

  date.setHours(0, 0, 0, 0);
  return date;
};

const normalizeHearingTime = (value) => {
  if (typeof value !== "string") {
    return null;
  }

  const time = value.trim();
  const displayTime = time.match(
    /^(0?[1-9]|1[0-2]):([0-5]\d)\s?(AM|PM)$/i,
  );

  if (displayTime) {
    return `${Number(displayTime[1])}:${displayTime[2]} ${displayTime[3].toUpperCase()}`;
  }

  const twentyFourHourTime = time.match(/^([01]\d|2[0-3]):([0-5]\d)$/);

  if (!twentyFourHourTime) {
    return null;
  }

  const hour = Number(twentyFourHourTime[1]);
  const period = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 || 12;
  return `${displayHour}:${twentyFourHourTime[2]} ${period}`;
};

// Return the cases visible to the authenticated user.
const getScopedCases = (user) => {
  const filter =
    user.role === "judge" ? { judge: user._id } : { court: user.courtId };

  return Case.find(filter).select(
    "_id caseNumber title caseType plaintiff defendant status",
  );
};

// Convert a display time such as "10:30 AM" into minutes after midnight.
const timeToMinutes = (time) => {
  const match = time.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);

  if (!match) {
    return Number.MAX_SAFE_INTEGER;
  }

  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const period = match[3].toUpperCase();

  if (hours === 12) {
    hours = 0;
  }

  if (period === "PM") {
    hours += 12;
  }

  return hours * 60 + minutes;
};

// Return the local start of today and the exclusive start of tomorrow.
const getTodayRange = () => {
  const now = new Date();
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  );
  const startOfTomorrow = new Date(startOfToday);
  startOfTomorrow.setDate(startOfTomorrow.getDate() + 1);

  return { startOfToday, startOfTomorrow };
};

const getRojnamaVisibility = (user) => {
  if (user.role === "stenographer") {
    return { createdBy: user._id };
  }

  if (user.role === "clerk") {
    return { status: { $ne: "draft" } };
  }

  return { status: "approved" };
};

const getLocalDayKey = (value) => {
  const date = new Date(value);
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
};

// Return today's hearings in chronological display-time order.
const getTodaySchedule = async (req, res) => {
  try {
    const [scopedCases, { startOfToday, startOfTomorrow }] = await Promise.all([
      getScopedCases(req.user),
      Promise.resolve(getTodayRange()),
    ]);
    const caseIds = scopedCases.map(({ _id }) => _id);
    const hearings = await Hearing.find({
      caseId: { $in: caseIds },
      hearingDate: { $gte: startOfToday, $lt: startOfTomorrow },
    })
      .populate(
        "caseId",
        "_id caseNumber title caseType plaintiff defendant",
      )
      .lean();
    const rojnamas = caseIds.length
      ? await Rojnama.find({
          caseId: { $in: caseIds },
          hearingDate: { $gte: startOfToday, $lt: startOfTomorrow },
          ...getRojnamaVisibility(req.user),
        })
          .select("_id caseId hearingDate status updatedAt")
          .sort({ updatedAt: -1 })
          .lean()
      : [];
    const latestRojnamaByHearing = new Map();

    for (const rojnama of rojnamas) {
      const key = `${rojnama.caseId}:${getLocalDayKey(rojnama.hearingDate)}`;

      if (!latestRojnamaByHearing.has(key)) {
        latestRojnamaByHearing.set(key, rojnama);
      }
    }

    hearings.sort((first, second) =>
      timeToMinutes(first.time) - timeToMinutes(second.time),
    );

    return res.json(
      hearings.map(({ _id, time, status, hearingDate, caseId }) => {
        const rojnama = latestRojnamaByHearing.get(
          `${caseId._id}:${getLocalDayKey(hearingDate)}`,
        );

        return {
          id: _id,
          time,
          status,
          rojnamaStatus: rojnama?.status || null,
          rojnamaId: rojnama?._id || null,
          case: {
            id: caseId._id,
            caseNumber: caseId.caseNumber,
            title: caseId.title,
            caseType: caseId.caseType,
            plaintiff: caseId.plaintiff,
            defendant: caseId.defendant,
          },
        };
      }),
    );
  } catch (error) {
    return res.status(500).json({ message: "Failed to load today's schedule" });
  }
};

const scheduleHearing = async (req, res) => {
  const body = req.body && typeof req.body === "object" ? req.body : {};
  const caseId =
    typeof body.caseId === "string" ? body.caseId.trim() : "";
  const hearingDate = parseHearingDate(body.hearingDate);
  const time = normalizeHearingTime(body.time);
  const missingFields = [
    !caseId && "caseId",
    !body.hearingDate && "hearingDate",
    !body.time && "time",
  ].filter(Boolean);

  if (missingFields.length > 0) {
    return res.status(400).json({
      message: `Required fields are missing: ${missingFields.join(", ")}`,
    });
  }

  if (!mongoose.isValidObjectId(caseId)) {
    return res.status(400).json({ message: "Please select a valid case" });
  }

  if (!hearingDate) {
    return res.status(400).json({ message: "Please provide a valid hearing date" });
  }

  if (!time) {
    return res.status(400).json({ message: "Please provide a valid hearing time" });
  }

  const allowedStatuses = Hearing.schema.path("status").enumValues;
  const status =
    body.status === undefined ? new Hearing().status : body.status;

  if (
    typeof status !== "string" ||
    !allowedStatuses.includes(status.trim())
  ) {
    return res.status(400).json({ message: "Please select a valid hearing status" });
  }

  try {
    const caseRecord = await Case.findById(caseId).select("court").lean();

    if (!caseRecord) {
      return res.status(404).json({ message: "Case not found" });
    }

    if (caseRecord.court !== req.user.courtId) {
      return res.status(403).json({ message: "Case belongs to another court" });
    }

    const startOfNextDay = new Date(hearingDate);
    startOfNextDay.setDate(startOfNextDay.getDate() + 1);
    const duplicate = await Hearing.exists({
      caseId,
      hearingDate: { $gte: hearingDate, $lt: startOfNextDay },
      time,
    });

    if (duplicate) {
      return res.status(409).json({
        message: "A hearing for this case is already scheduled at that time",
      });
    }

    const createdHearing = await Hearing.create({
      caseId,
      hearingDate,
      time,
      status: status.trim(),
    });

    return res.status(201).json(createdHearing);
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      return res.status(400).json({ message: error.message });
    }

    return res.status(500).json({ message: "Failed to schedule hearing" });
  }
};

// Return today's hearing status counts and the user's pending-case count.
const getTodayStats = async (req, res) => {
  try {
    const [scopedCases, { startOfToday, startOfTomorrow }] = await Promise.all([
      getScopedCases(req.user),
      Promise.resolve(getTodayRange()),
    ]);
    const caseIds = scopedCases.map(({ _id }) => _id);
    const [hearings, pendingCases] = await Promise.all([
      Hearing.find({
        caseId: { $in: caseIds },
        hearingDate: { $gte: startOfToday, $lt: startOfTomorrow },
      })
        .select("status")
        .lean(),
      Promise.resolve(
        scopedCases.filter(({ status }) => status === "pending").length,
      ),
    ]);

    const stats = {
      totalToday: hearings.length,
      completed: hearings.filter(({ status }) => status === "Completed").length,
      ongoing: hearings.filter(({ status }) => status === "Ongoing").length,
      upcoming: hearings.filter(({ status }) => status === "Upcoming").length,
      scheduled: hearings.filter(({ status }) => status === "Scheduled").length,
      pendingCases,
    };

    return res.json(stats);
  } catch (error) {
    return res.status(500).json({ message: "Failed to load today's stats" });
  }
};

export { getTodaySchedule, getTodayStats, scheduleHearing };
