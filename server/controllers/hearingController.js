import Case from "../models/Case.js";
import Hearing from "../models/Hearing.js";
import Rojnama from "../models/Rojnama.js";
import {
  isValidObjectId,
  validateDateField,
  validateEnumField,
  validateStringField,
} from "../utils/validators.js";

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

// Return the same role-scoped schedule data used by both schedule and stats responses.
const getTodayScheduleData = async (user) => {
  const [scopedCases, { startOfToday, startOfTomorrow }] = await Promise.all([
    getScopedCases(user),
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
        ...getRojnamaVisibility(user),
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

  const schedule = hearings.map(({ _id, time, status, hearingDate, caseId }) => {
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
    });

  return { scopedCases, schedule };
};

// Return today's hearings in chronological display-time order.
const getTodaySchedule = async (req, res) => {
  const { schedule } = await getTodayScheduleData(req.user);
  return res.json(schedule);
};

const scheduleHearing = async (req, res) => {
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

  const dateField = validateDateField(body.hearingDate, "hearingDate", {
    required: true,
  });
  if (dateField.error) {
    return res.status(400).json({ message: dateField.error });
  }
  const hearingDate = dateField.value;
  hearingDate.setHours(0, 0, 0, 0);

  const timeField = validateStringField(body.time, "time", { required: true });
  if (timeField.error) {
    return res.status(400).json({ message: timeField.error });
  }
  const time = normalizeHearingTime(timeField.value);
  if (!time) {
    return res.status(400).json({ message: "time must be a valid time" });
  }

  const statusField = validateEnumField(
    body.status === undefined ? new Hearing().status : body.status,
    "status",
    Hearing.schema.path("status").enumValues,
    { required: true },
  );
  if (statusField.error) {
    return res.status(400).json({ message: statusField.error });
  }

  const caseRecord = await Case.findById(caseIdField.value)
    .select("court")
    .lean();

  if (!caseRecord) {
    return res.status(404).json({ message: "Case not found" });
  }

  if (caseRecord.court !== req.user.courtId) {
    return res.status(403).json({ message: "Case belongs to another court" });
  }

  const startOfNextDay = new Date(hearingDate);
  startOfNextDay.setDate(startOfNextDay.getDate() + 1);
  const duplicate = await Hearing.exists({
    caseId: caseIdField.value,
    hearingDate: { $gte: hearingDate, $lt: startOfNextDay },
  });

  if (duplicate) {
    return res.status(409).json({
      message: "A hearing for this case is already scheduled on that date",
    });
  }

  const createdHearing = await Hearing.create({
    caseId: caseIdField.value,
    hearingDate,
    time,
    status: statusField.value,
  });

  return res.status(201).json(createdHearing);
};

// Return today's hearing and role-visible Rojnama status counts.
const getTodayStats = async (req, res) => {
  const { scopedCases, schedule } = await getTodayScheduleData(req.user);
  const pendingCases =
    req.user.role === "judge"
      ? scopedCases.filter(({ status }) => status === "pending").length
      : req.user.role === "clerk"
        ? schedule.filter(({ rojnamaStatus }) =>
            ["submitted", "resubmitted"].includes(rojnamaStatus),
          ).length
        : schedule.filter(({ rojnamaStatus }) =>
            [null, "draft", "needs_correction"].includes(rojnamaStatus),
          ).length;
  const completed =
    req.user.role === "judge"
      ? schedule.filter(({ status }) => status === "Completed").length
      : req.user.role === "clerk"
        ? schedule.filter(({ rojnamaStatus }) => rojnamaStatus === "approved")
            .length
        : schedule.filter(({ rojnamaStatus }) =>
            ["submitted", "resubmitted", "approved"].includes(rojnamaStatus),
          ).length;

  const stats = {
    totalToday: schedule.length,
    completed,
    ongoing: schedule.filter(({ status }) => status === "Ongoing").length,
    upcoming: schedule.filter(({ status }) => status === "Upcoming").length,
    scheduled: schedule.filter(({ status }) => status === "Scheduled").length,
    pendingCases,
  };

  return res.json(stats);
};

export { getTodaySchedule, getTodayStats, scheduleHearing };
