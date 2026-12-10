import dotenv from "dotenv";
import mongoose from "mongoose";
import connectDB from "./config/db.js";
import Case from "./models/Case.js";
import Hearing from "./models/Hearing.js";
import Rojnama from "./models/Rojnama.js";
import User from "./models/User.js";

dotenv.config();

// Development-only identities; these will later come from the High Court.
const DEV_COURT_ID = "100001";
const DEV_CLERK_ROLE_ID = "200001";
const DEV_JUDGE_ROLE_ID = "300001";
const DEV_STENOGRAPHER_ROLE_ID = "400001";
const DEV_PASSWORD = "password123";

const startOfDay = (date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate());

const seed = async () => {
  try {
    await connectDB();
    // Clear dependent data first so every seed run recreates exactly the sample set.
    await Hearing.deleteMany({});
    await Rojnama.deleteMany({});
    await Case.deleteMany({});
    await User.deleteMany({});

    const users = await User.create([
      {
        name: "Clerk One",
        role: "clerk",
        courtId: DEV_COURT_ID,
        roleId: DEV_CLERK_ROLE_ID,
        password: DEV_PASSWORD,
      },
      {
        name: "Judge Sharma",
        role: "judge",
        courtId: DEV_COURT_ID,
        roleId: DEV_JUDGE_ROLE_ID,
        password: DEV_PASSWORD,
      },
      {
        name: "Steno One",
        role: "stenographer",
        courtId: DEV_COURT_ID,
        roleId: DEV_STENOGRAPHER_ROLE_ID,
        password: DEV_PASSWORD,
      },
    ]);

    const judge = users.find(({ role }) => role === "judge");
    const clerk = users.find(({ role }) => role === "clerk");
    const stenographer = users.find(({ role }) => role === "stenographer");
    const cases = await Case.create([
      {
        caseNumber: "CS/101/2026",
        title: "Anita Patil v. Rajesh Patil",
        caseType: "Civil",
        plaintiff: "Anita Patil",
        defendant: "Rajesh Patil",
        court: DEV_COURT_ID,
        judge: judge._id,
      },
      {
        caseNumber: "CR/202/2026",
        title: "State v. Mohan Lal",
        caseType: "Criminal",
        plaintiff: "State of Maharashtra",
        defendant: "Mohan Lal",
        court: DEV_COURT_ID,
        judge: judge._id,
      },
      {
        caseNumber: "FA/303/2026",
        title: "Kavita Patil v. Amit Patil",
        caseType: "Family",
        plaintiff: "Kavita Patil",
        defendant: "Amit Patil",
        court: DEV_COURT_ID,
        judge: judge._id,
      },
      {
        caseNumber: "WP/404/2026",
        title: "Narmada Traders v. Municipal Corporation of Indore",
        caseType: "Writ",
        plaintiff: "Narmada Traders",
        defendant: "Municipal Corporation of Indore",
        court: DEV_COURT_ID,
        judge: judge._id,
      },
      {
        caseNumber: "CS/105/2026",
        title: "Ramesh Patil v. Sunita Deshmukh",
        caseType: "Civil",
        plaintiff: "Ramesh Patil",
        defendant: "Sunita Deshmukh",
        court: DEV_COURT_ID,
        judge: judge._id,
      },
      {
        caseNumber: "CR/206/2026",
        title: "State v. Farah Begum",
        caseType: "Criminal",
        plaintiff: "State of Uttar Pradesh",
        defendant: "Farah Begum",
        court: DEV_COURT_ID,
        judge: judge._id,
      },
      {
        caseNumber: "FA/307/2026",
        title: "Neha Kulkarni v. Sagar Kulkarni",
        caseType: "Family",
        plaintiff: "Neha Kulkarni",
        defendant: "Sagar Kulkarni",
        court: DEV_COURT_ID,
        judge: judge._id,
      },
      {
        caseNumber: "WP/408/2026",
        title: "Vikram Patel v. State of Gujarat",
        caseType: "Writ",
        plaintiff: "Vikram Patel",
        defendant: "State of Gujarat",
        court: DEV_COURT_ID,
        judge: judge._id,
      },
      {
        caseNumber: "CS/109/2026",
        title: "Shankar Jadhav v. Ganesh Jadhav",
        caseType: "Civil",
        plaintiff: "Shankar Jadhav",
        defendant: "Ganesh Jadhav",
        court: DEV_COURT_ID,
        judge: judge._id,
      },
      {
        caseNumber: "CR/210/2026",
        title: "State v. Imran Shaikh",
        caseType: "Criminal",
        plaintiff: "State of Maharashtra",
        defendant: "Imran Shaikh",
        court: DEV_COURT_ID,
        judge: judge._id,
      },
    ]);

    const today = startOfDay(new Date());
    const dateFromToday = (offset) => {
      const date = new Date(today);
      date.setDate(date.getDate() + offset);
      return startOfDay(date);
    };
    const caseByNumber = new Map(
      cases.map((caseRecord) => [caseRecord.caseNumber, caseRecord]),
    );
    const getCaseId = (caseNumber) => caseByNumber.get(caseNumber)._id;

    const hearingSpecs = [
      {
        caseNumber: "CS/101/2026",
        offset: 0,
        time: "09:30 AM",
        status: "Scheduled",
      },
      {
        caseNumber: "CR/202/2026",
        offset: 0,
        time: "10:15 AM",
        status: "Scheduled",
      },
      {
        caseNumber: "FA/303/2026",
        offset: 0,
        time: "11:00 AM",
        status: "Scheduled",
      },
      {
        caseNumber: "WP/404/2026",
        offset: 0,
        time: "12:15 PM",
        status: "Scheduled",
      },
      {
        caseNumber: "CR/206/2026",
        offset: 0,
        time: "02:00 PM",
        status: "Scheduled",
      },
      {
        caseNumber: "FA/307/2026",
        offset: 0,
        time: "03:30 PM",
        status: "Scheduled",
      },
      {
        caseNumber: "CS/105/2026",
        offset: 0,
        time: "04:15 PM",
        status: "Scheduled",
      },
      {
        caseNumber: "CS/105/2026",
        offset: -90,
        time: "10:00 AM",
        status: "Completed",
      },
      {
        caseNumber: "CS/105/2026",
        offset: -60,
        time: "11:00 AM",
        status: "Completed",
      },
      {
        caseNumber: "CS/105/2026",
        offset: -30,
        time: "12:00 PM",
        status: "Completed",
      },
      {
        caseNumber: "CS/105/2026",
        offset: -14,
        time: "01:00 PM",
        status: "Completed",
      },
      {
        caseNumber: "CS/101/2026",
        offset: 7,
        time: "09:30 AM",
        status: "Upcoming",
      },
      {
        caseNumber: "CR/202/2026",
        offset: 14,
        time: "10:30 AM",
        status: "Upcoming",
      },
      {
        caseNumber: "WP/408/2026",
        offset: 21,
        time: "11:30 AM",
        status: "Upcoming",
      },
    ];
    const hearings = await Hearing.create(
      hearingSpecs.map(({ caseNumber, offset, time, status }) => ({
        caseId: getCaseId(caseNumber),
        hearingDate: dateFromToday(offset),
        time,
        status,
      })),
    );

    const makeRojnama = ({
      caseNumber,
      hearingDate,
      status,
      createdAt = hearingDate,
      updatedAt = createdAt,
      ...fields
    }) => ({
      caseId: getCaseId(caseNumber),
      hearingDate: startOfDay(hearingDate),
      status,
      createdBy: stenographer._id,
      createdAt,
      updatedAt,
      ...fields,
    });

    const todayRojnamas = [
      makeRojnama({
        caseNumber: "CR/202/2026",
        hearingDate: today,
        status: "draft",
        purpose: "Recording of evidence of the complainant.",
        business: "The complainant was present; the matter was kept for examination.",
        orderDirections: "List for examination of the complainant.",
        nextHearingDate: dateFromToday(7),
      }),
      makeRojnama({
        caseNumber: "FA/303/2026",
        hearingDate: today,
        status: "submitted",
        purpose: "Hearing on the application for interim maintenance.",
        business: "Both parties were heard on the application and filed income affidavits.",
        orderDirections: "The respondent shall file a reply to the application.",
        nextHearingDate: dateFromToday(14),
      }),
      makeRojnama({
        caseNumber: "WP/404/2026",
        hearingDate: today,
        status: "resubmitted",
        purpose: "Hearing on the petition challenging the demolition notice.",
        business: "The corporation produced the inspection report and counsel addressed the court.",
        orderDirections: "The petitioner may file a short rejoinder before the next date.",
        nextHearingDate: dateFromToday(21),
        remarks: [
          {
            text: "Please identify the inspection report by its exhibit number.",
            author: clerk._id,
            createdAt: today,
          },
        ],
      }),
      makeRojnama({
        caseNumber: "CR/206/2026",
        hearingDate: today,
        status: "needs_correction",
        purpose: "Consideration of the charge and the prosecution papers.",
        business: "The prosecutor and defence counsel were heard on the papers.",
        orderDirections: "List the matter for further consideration of charge.",
        nextHearingDate: dateFromToday(10),
        remarks: [
          {
            text: "Please record the exhibit number of the seizure panchnama.",
            author: clerk._id,
            createdAt: today,
          },
        ],
      }),
      makeRojnama({
        caseNumber: "FA/307/2026",
        hearingDate: today,
        status: "approved",
        purpose: "Hearing on the petition for maintenance.",
        business: "The petitioner and respondent were represented; submissions were heard.",
        orderDirections: "Both parties shall file updated income affidavits.",
        nextHearingDate: dateFromToday(14),
        approvedBy: clerk._id,
      }),
    ];

    const historyDates = [-90, -60, -30, -14].map(dateFromToday);
    const historyEntries = [
      {
        purpose: "Service of summons and appearance of the defendant.",
        business: "The defendant appeared and accepted a copy of the plaint.",
        orderDirections: "The defendant shall file a written statement.",
      },
      {
        purpose: "Recording of evidence of the plaintiff's witness.",
        business: "The plaintiff's witness was examined and the deposition was taken on record.",
        orderDirections: "List for cross-examination of the plaintiff's witness.",
        revision: {
          purpose: "Recording of plaintiff evidence.",
          business: "The plaintiff's witness was examined.",
          orderDirections: "List for cross-examination.",
          returnedRemark: "Please record the witness's full name in the deposition entry.",
        },
      },
      {
        purpose: "Cross-examination of the plaintiff's witness.",
        business: "The witness was cross-examined by counsel for the defendant.",
        orderDirections: "List for evidence of the defendant.",
      },
      {
        purpose: "Evidence of the defendant.",
        business: "The defendant's affidavit of evidence was filed and taken on record.",
        orderDirections: "List for final arguments.",
      },
    ];
    const historyRojnamas = historyDates.map((hearingDate, index) => {
      const nextHearingDate = historyDates[index + 1] || today;
      const entry = historyEntries[index];
      const revision = entry.revision;

      return makeRojnama({
        caseNumber: "CS/105/2026",
        hearingDate,
        status: "approved",
        createdAt: hearingDate,
        updatedAt: revision ? dateFromToday(-59) : hearingDate,
        purpose: entry.purpose,
        business: entry.business,
        orderDirections: entry.orderDirections,
        nextHearingDate,
        approvedBy: clerk._id,
        remarks: revision
          ? [
              {
                text: "The witness's full name has been added in the corrected entry; approved.",
                author: clerk._id,
                createdAt: dateFromToday(-59),
              },
            ]
          : [],
        revisions: revision
          ? [
              {
                version: 1,
                hearingDate,
                purpose: revision.purpose,
                business: revision.business,
                orderDirections: revision.orderDirections,
                nextHearingDate,
                returnedRemark: revision.returnedRemark,
                savedAt: dateFromToday(-59),
              },
            ]
          : [],
      });
    });
    const rojnamas = await Rojnama.create([
      ...todayRojnamas,
      ...historyRojnamas,
    ]);

    const statuses = [
      "draft",
      "submitted",
      "needs_correction",
      "resubmitted",
      "approved",
    ];
    console.log('Development password for all users: "password123"');
    console.log("Seed summary:", {
      users: users.length,
      cases: cases.length,
      hearings: hearings.length,
      rojnamas: rojnamas.length,
      rojnamasByStatus: Object.fromEntries(
        statuses.map((status) => [
          status,
          rojnamas.filter((rojnama) => rojnama.status === status).length,
        ]),
      ),
      roleIds: {
        clerk: DEV_CLERK_ROLE_ID,
        judge: DEV_JUDGE_ROLE_ID,
        stenographer: DEV_STENOGRAPHER_ROLE_ID,
      },
    });
  } catch (error) {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seed();
