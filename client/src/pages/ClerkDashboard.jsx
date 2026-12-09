import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import ScheduleTable from "../components/dashboard/ScheduleTable.jsx";
import StatCard from "../components/dashboard/StatCard.jsx";
import Alert from "../components/ui/Alert.jsx";
import Button from "../components/ui/Button.jsx";
import Card from "../components/ui/Card.jsx";
import { useAuth } from "../features/auth/useAuth.js";
import {
  fetchSchedule,
  fetchStats,
} from "../features/hearings/hearingSlice.js";
import { fetchPendingRojnamas } from "../features/rojnama/rojnamaSlice.js";
import { getGreeting } from "../utils/greeting.js";


const formatDate = (value) => {
  if (!value) {
    return "-";
  }

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
  }).format(new Date(value));
};

function ClerkDashboard() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { schedule, stats, status, error, statsStatus, statsError } = useSelector(
    (state) => state.hearings,
  );
  const { pending, pendingStatus, pendingError } = useSelector(
    (state) => state.rojnama,
  );

  // Load the clerk's scoped schedule and statistics when the page mounts.
  useEffect(() => {
    dispatch(fetchSchedule());
    dispatch(fetchStats());
    dispatch(fetchPendingRojnamas());
  }, [dispatch]);

  const isLoading = status === "loading" || status === "idle";
  const isLoadingStats = statsStatus === "loading" || statsStatus === "idle";
  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-3xl font-bold text-brand-navy">
          {getGreeting()}, {user?.name || "-"}
        </h1>
        <p className="mt-1 text-sm text-brand-muted">
          Overview of today&apos;s court proceedings <span className="mx-1">•</span>{" "}
          {new Intl.DateTimeFormat("en-IN", {
            day: "2-digit",
            month: "long",
            year: "numeric",
          }).format(new Date())}
        </p>
      </header>

      {isLoadingStats ? (
        <p className="text-sm text-brand-muted">Loading statistics...</p>
      ) : statsError ? (
        <Alert variant="error">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{statsError}</span>
            <Button variant="outline" onClick={() => dispatch(fetchStats())}>
              Retry
            </Button>
          </div>
        </Alert>
      ) : stats ? (
        <section
          className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
          aria-label="Today's statistics"
        >
          <StatCard dashboard icon="▣" label="Total Cases Today" value={stats.totalToday} hint="Cases scheduled for hearing" />
          <StatCard dashboard icon="▤" variant="orange" label="Pending Updates" value={stats.pendingCases} hint="Rojnama records need to be updated" />
          <StatCard dashboard icon="●" variant="green" label="Completed Hearings" value={stats.completed} hint="Hearings completed today" />
          <StatCard dashboard icon="!" variant="red" label="Next Date Pending" value={stats.upcoming} hint="Cases require next-date recording" />
        </section>
      ) : null}

      <section aria-labelledby="schedule-heading">
        <div className="mb-2 flex items-center justify-between gap-4">
          <div>
            <h2
              id="schedule-heading"
              className="text-xl font-bold text-brand-navy"
            >
              Today&apos;s Schedule
            </h2>
            <p className="mt-1 text-sm text-brand-muted">
              Select a hearing to view or update Rojnama
            </p>
          </div>
        </div>
        {isLoading ? (
          <p className="text-sm text-brand-muted">Loading today&apos;s schedule...</p>
        ) : error ? (
          <Alert variant="error">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span>{error}</span>
              <Button variant="outline" onClick={() => dispatch(fetchSchedule())}>
                Retry
              </Button>
            </div>
          </Alert>
        ) : schedule.length === 0 ? (
          <Card className="overflow-hidden rounded-lg">
            <p className="px-5 py-10 text-center text-sm text-brand-muted">
              No hearings scheduled for today.
            </p>
          </Card>
        ) : (
          <Card className="overflow-hidden rounded-lg">
            <ScheduleTable hearings={schedule} displayMode="clerk" />
          </Card>
        )}
      </section>
      <Card className="p-5">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg font-bold text-brand-navy">
            Pending Clerk Actions
          </h2>
          <Link
            to="/clerk/pending"
            className="text-sm font-semibold text-[var(--color-accent)] hover:underline"
          >
            View all
          </Link>
        </div>
        {pendingError ? (
          <div className="mt-3">
            <Alert variant="error">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span>{pendingError}</span>
                <Button
                  variant="outline"
                  onClick={() => dispatch(fetchPendingRojnamas())}
                >
                  Retry
                </Button>
              </div>
            </Alert>
          </div>
        ) : pendingStatus === "loading" || pendingStatus === "idle" ? (
          <p className="mt-3 text-sm text-brand-muted">Loading pending Rojnamas...</p>
        ) : pending.length === 0 ? (
          <p className="mt-3 text-sm text-brand-muted">No pending Rojnamas</p>
        ) : (
          <div className="mt-3 divide-y divide-brand-border">
            {pending.map((rojnama) => (
              <button
                key={rojnama._id}
                type="button"
                className="flex min-h-16 w-full items-center justify-between gap-4 py-3 text-left hover:bg-slate-50"
                onClick={() => navigate(`/clerk/rojnama/${rojnama._id}`)}
              >
                <span className="min-w-0">
                  <strong className="block text-sm text-brand-navy">
                    {rojnama.caseId?.caseNumber || "-"}
                  </strong>
                  <span className="block truncate text-sm text-brand-gray">
                    {rojnama.caseId?.title || "-"}
                  </span>
                </span>
                <span className="shrink-0 text-xs text-brand-muted">
                  {formatDate(rojnama.hearingDate)}
                </span>
              </button>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

export default ClerkDashboard;
