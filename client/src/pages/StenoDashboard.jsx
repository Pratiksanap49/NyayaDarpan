import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import AppIcon from "../components/common/AppIcon.jsx";
import Alert from "../components/ui/Alert.jsx";
import Button from "../components/ui/Button.jsx";
import Card from "../components/ui/Card.jsx";
import ScheduleTable from "../components/dashboard/ScheduleTable.jsx";
import StatCard from "../components/dashboard/StatCard.jsx";
import { fetchSchedule, fetchStats } from "../features/hearings/hearingSlice.js";
import { useAuth } from "../features/auth/useAuth.js";
import { createDraft } from "../features/rojnama/rojnamaSlice.js";
import { formatDashboardDate } from "../utils/dateFormat.js";
import { getGreeting } from "../utils/greeting.js";


const getLocalDateInputValue = () => {
  const date = new Date();

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
};

function StenoDashboard() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { schedule, stats, status, error, statsStatus, statsError } = useSelector(
    (state) => state.hearings,
  );
  const { status: rojnamaStatus, error: rojnamaError } = useSelector(
    (state) => state.rojnama,
  );

  useEffect(() => {
    dispatch(fetchSchedule());
    dispatch(fetchStats());
  }, [dispatch]);

  const isLoading = status === "loading" || status === "idle";
  const isLoadingStats = statsStatus === "loading" || statsStatus === "idle";
  const isCreating = rojnamaStatus === "loading";

  // Create a draft from a hearing and open its form.
  const handleCreateRojnama = async (hearing) => {
    const result = await dispatch(
      createDraft({
        caseId: hearing.case.id,
        hearingDate: getLocalDateInputValue(),
      }),
    );

    if (createDraft.fulfilled.match(result)) {
      navigate(`/steno/rojnama/${result.payload._id}`);
    }
  };

  return (
    <div className="space-y-5">
      <header className="mb-1">
        <h1 className="text-3xl font-bold text-brand-navy">
          {getGreeting()}, {user?.name || "-"}
        </h1>
        <p className="mt-1 text-sm text-brand-muted">
          Overview of today&apos;s court proceedings <span className="mx-1">•</span>{" "}
          {formatDashboardDate()}
        </p>
      </header>

      {rojnamaError ? <Alert variant="error">{rojnamaError}</Alert> : null}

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
          className="grid grid-cols-1 gap-3 sm:grid-cols-3"
          aria-label="Today's statistics"
        >
          <StatCard dashboard icon={<AppIcon name="totalCases" />} variant="blue" label="Total cases today" value={stats.totalToday} hint="Cases scheduled for hearing" />
          <StatCard dashboard icon={<AppIcon name="clock" />} variant="orange" label="Pending Rojnama entries" value={stats.pendingCases} hint="Hearing records need to be typed/updated" />
          <StatCard dashboard icon={<AppIcon name="checkCircle" />} variant="green" label="Completed Rojnama entries" value={stats.completed} hint="Rojnamas submitted to Clerk" />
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
            <ScheduleTable
              hearings={schedule}
              displayMode="stenographer"
              compact
              createLoading={isCreating}
              onCreateRojnama={handleCreateRojnama}
            />
          </Card>
        )}
      </section>
    </div>
  );
}

export default StenoDashboard;
