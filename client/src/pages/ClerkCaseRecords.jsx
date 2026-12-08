import { useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import Alert from "../components/ui/Alert.jsx";
import Button from "../components/ui/Button.jsx";
import Card from "../components/ui/Card.jsx";
import { fetchCaseRecords } from "../features/rojnama/rojnamaSlice.js";

const statusStyles = {
  needs_correction: "bg-amber-100 text-amber-800",
  submitted: "bg-blue-100 text-blue-800",
  resubmitted: "bg-cyan-100 text-cyan-800",
  approved: "bg-green-100 text-green-800",
};

const formatDate = (value) => {
  if (!value) {
    return "-";
  }

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
  }).format(new Date(value));
};

function ClerkCaseRecords() {
  const { caseId } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const {
    records,
    recordsCase,
    recordsCaseId,
    recordsStatus,
    recordsError,
  } = useSelector((state) => state.rojnama);

  useEffect(() => {
    dispatch(fetchCaseRecords(caseId));
  }, [caseId, dispatch]);

  const isCurrentRequest = recordsCaseId === caseId;
  const caseData =
    isCurrentRequest && String(recordsCase?.id) === caseId ? recordsCase : null;
  const isLoading =
    !isCurrentRequest ||
    recordsStatus === "loading" ||
    recordsStatus === "idle";

  return (
    <div className="space-y-6">
      <Link
        to="/clerk"
        className="text-sm font-semibold text-[var(--color-accent)] hover:underline"
      >
        Back to dashboard
      </Link>

      <header>
        <p className="text-sm font-semibold text-[var(--color-accent)]">
          Case records
        </p>
        <h1 className="mt-1 text-2xl font-bold text-brand-navy md:text-3xl">
          {caseData?.caseNumber || "Rojnama records"}
        </h1>
        {caseData?.title ? (
          <p className="mt-2 text-sm text-brand-muted">{caseData.title}</p>
        ) : null}
      </header>

      {isCurrentRequest && recordsError ? (
        <Alert variant="error">{recordsError}</Alert>
      ) : null}
      {isLoading ? (
        <p className="text-sm text-brand-muted">Loading records...</p>
      ) : null}

      {!isLoading && !recordsError ? (
        <Card className="overflow-hidden">
          {records.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-brand-muted">
              No Rojnama records yet
            </p>
          ) : (
            <div className="w-full overflow-x-auto">
              <table className="w-full min-w-[650px] text-left text-sm">
                <thead className="border-b border-brand-border text-xs uppercase tracking-wide text-brand-muted">
                  <tr>
                    <th className="px-5 py-3 font-bold">Hearing date</th>
                    <th className="px-5 py-3 font-bold">Purpose</th>
                    <th className="px-5 py-3 font-bold">Status</th>
                    <th className="px-5 py-3 font-bold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border">
                  {records.map((record) => (
                    <tr key={record.id}>
                      <td className="whitespace-nowrap px-5 py-4 text-brand-navy">
                        {formatDate(record.hearingDate)}
                      </td>
                      <td className="max-w-xl px-5 py-4 text-brand-gray">
                        {record.purpose || "-"}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${
                            statusStyles[record.status] ||
                            "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {record.status || "-"}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-4">
                        <Button
                          variant="outline"
                          size="md"
                          onClick={() =>
                            navigate(`/clerk/rojnama/${record.id}`)
                          }
                        >
                          Review
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      ) : null}
    </div>
  );
}

export default ClerkCaseRecords;
