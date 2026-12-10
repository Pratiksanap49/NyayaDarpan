import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { ROLES } from "../constants/app.js";
import { useAuth } from "../features/auth/useAuth.js";
import Alert from "../components/ui/Alert.jsx";
import Button from "../components/ui/Button.jsx";
import Card from "../components/ui/Card.jsx";
import { fetchCourtCases } from "../features/cases/casesSlice.js";

function ClerkCases() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isClerk = user?.role === ROLES.CLERK;
  const isJudge = user?.role === ROLES.JUDGE;
  const { courtCases, courtCasesStatus, courtCasesError } = useSelector(
    (state) => state.cases,
  );

  useEffect(() => {
    dispatch(fetchCourtCases());
  }, [dispatch]);

  const isLoading =
    courtCasesStatus === "loading" || courtCasesStatus === "idle";

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-[var(--color-accent)]">
            Case management
          </p>
          <h1 className="mt-1 text-2xl font-bold text-brand-navy md:text-3xl">
            All Cases ({courtCases.length})
          </h1>
        </div>
        {isClerk ? (
          <Button onClick={() => navigate("/clerk/cases/new")}>
            Add Case
          </Button>
        ) : null}
      </header>

      {courtCasesError ? (
        <Alert variant="error">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{courtCasesError}</span>
            <Button
              variant="outline"
              onClick={() => dispatch(fetchCourtCases())}
            >
              Retry
            </Button>
          </div>
        </Alert>
      ) : null}

      {isLoading ? (
        <p className="text-sm text-brand-muted">Loading cases...</p>
      ) : null}

      {!isLoading && !courtCasesError ? (
        <Card className="overflow-hidden">
          {courtCases.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-brand-muted">
              No cases yet
            </p>
          ) : (
            <div className="w-full overflow-x-auto">
              <table className="w-full min-w-[960px] text-left text-sm">
                <thead className="border-b border-brand-border text-xs uppercase tracking-wide text-brand-muted">
                  <tr>
                    <th className="px-5 py-3 font-bold">Case number</th>
                    <th className="px-5 py-3 font-bold">Title</th>
                    <th className="px-5 py-3 font-bold">Type</th>
                    <th className="px-5 py-3 font-bold">
                      Plaintiff v. Defendant
                    </th>
                    <th className="px-5 py-3 font-bold">Judge name</th>
                    <th className="px-5 py-3 font-bold">Status</th>
                    {!isJudge ? (
                      <th className="px-5 py-3 font-bold">Action</th>
                    ) : null}
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border">
                  {courtCases.map((caseRecord) => (
                    <tr key={caseRecord.id}>
                      <td className="whitespace-nowrap px-5 py-4 text-brand-navy">
                        {caseRecord.caseNumber}
                      </td>
                      <td className="max-w-xs px-5 py-4 text-brand-gray">
                        {caseRecord.title}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-brand-gray">
                        {caseRecord.caseType}
                      </td>
                      <td className="px-5 py-4 text-brand-gray">
                        {caseRecord.plaintiff} v. {caseRecord.defendant}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-brand-gray">
                        {caseRecord.judge || "-"}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-brand-gray">
                        {caseRecord.status}
                      </td>
                      {!isJudge ? (
                        <td className="whitespace-nowrap px-5 py-4">
                          <Button
                            variant="outline"
                            size="md"
                            style={{
                              borderColor: "var(--color-accent)",
                              color: "var(--color-accent)",
                            }}
                            onClick={() =>
                              navigate(
                                isClerk
                                  ? `/clerk/cases/${caseRecord.id}/rojnamas`
                                  : `/steno/cases/${caseRecord.id}/rojnamas`,
                              )
                            }
                          >
                            {isClerk ? "View" : "Records"}
                          </Button>
                        </td>
                      ) : null}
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

export default ClerkCases;
