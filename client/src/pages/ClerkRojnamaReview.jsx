import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate, useParams } from "react-router-dom";
import Alert from "../components/ui/Alert.jsx";
import Button from "../components/ui/Button.jsx";
import Card from "../components/ui/Card.jsx";
import Textarea from "../components/ui/Textarea.jsx";
import {
  approveRojnama,
  fetchRojnama,
  sendRemark,
} from "../features/rojnama/rojnamaSlice.js";
import { getRemarkFieldError } from "../utils/formValidation.js";

const statusStyles = {
  draft: "bg-slate-100 text-slate-700",
  submitted: "bg-blue-100 text-blue-800",
  resubmitted: "bg-cyan-100 text-cyan-800",
  needs_correction: "bg-amber-100 text-amber-800",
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

const formatDateTime = (value) => {
  if (!value) {
    return "-";
  }

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
};

const readOnlyNote = {
  needs_correction: "Waiting for the stenographer to correct this Rojnama.",
  resubmitted: "Resubmitted and waiting for clerk review.",
  approved: "Approved and added to the case records.",
  draft: "This Rojnama is still a draft.",
};

function ClerkRojnamaReview() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const {
    current,
    error,
    fetchError,
    actionStatus,
    actionError,
  } = useSelector((state) => state.rojnama);
  const [remarkText, setRemarkText] = useState("");
  const [remarkError, setRemarkError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    dispatch(fetchRojnama(id));
  }, [dispatch, id]);

  const hasCurrentRecord =
    current && String(current._id || current.id) === id;
  const isLoading = !hasCurrentRecord && !fetchError;
  const isSubmitting = actionStatus === "loading";
  const isSubmitted = ["submitted", "resubmitted"].includes(current?.status);

  const returnToPending = (message) => {
    setSuccessMessage(message);
    window.setTimeout(() => navigate("/clerk/pending"), 700);
  };

  const handleSendRemark = async () => {
    const text = remarkText.trim();
    const validationError = getRemarkFieldError(text);
    if (validationError) {
      setRemarkError(validationError);
      return;
    }

    setRemarkError("");
    const result = await dispatch(sendRemark({ id, text }));

    if (sendRemark.fulfilled.match(result)) {
      returnToPending("Remarks sent successfully.");
    }
  };

  const handleApprove = async () => {
    const result = await dispatch(approveRojnama(id));

    if (approveRojnama.fulfilled.match(result)) {
      returnToPending("Rojnama approved and added to the case records.");
    }
  };

  if (isLoading) {
    return <p className="text-sm text-brand-muted">Loading Rojnama...</p>;
  }

  if (!hasCurrentRecord) {
    return (
      <div className="space-y-5">
        <BackLink />
        {fetchError ? (
          <Alert variant="error">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span>{fetchError}</span>
              <Button variant="outline" onClick={() => dispatch(fetchRojnama(id))}>
                Retry
              </Button>
            </div>
          </Alert>
        ) : null}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <BackLink />

      <header>
        <p className="text-sm font-semibold text-[var(--color-accent)]">
          Clerk review
        </p>
        <h1 className="mt-1 text-2xl font-bold text-brand-navy md:text-3xl">
          {current.caseId?.caseNumber || "-"}
        </h1>
        <p className="mt-2 text-sm text-brand-muted">
          {current.caseId?.title || "-"}
        </p>
      </header>

      {error && !fetchError ? <Alert variant="error">{error}</Alert> : null}
      {fetchError ? (
        <Alert variant="error">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{fetchError}</span>
            <Button variant="outline" onClick={() => dispatch(fetchRojnama(id))}>
              Retry
            </Button>
          </div>
        </Alert>
      ) : null}
      {actionError ? <Alert variant="error">{actionError}</Alert> : null}
      {successMessage ? <Alert variant="success">{successMessage}</Alert> : null}

      <Card className="p-5 md:p-7">
        <div className="grid gap-5 border-b border-brand-border pb-5 sm:grid-cols-2">
          <Detail label="Hearing date" value={formatDate(current.hearingDate)} />
          <Detail label="Next hearing date" value={formatDate(current.nextHearingDate)} />
          <Detail label="Purpose" value={current.purpose} />
          <Detail label="Status">
            <span
              className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${
                statusStyles[current.status] || "bg-slate-100 text-slate-700"
              }`}
            >
              {current.status || "-"}
            </span>
          </Detail>
          <Detail label="Business" value={current.business} fullWidth />
          <Detail label="Order directions" value={current.orderDirections} fullWidth />
        </div>

        <section className="mt-6" aria-labelledby="remarks-heading">
          <h2 id="remarks-heading" className="text-lg font-bold text-brand-navy">
            Remarks history
          </h2>
          {current.remarks?.length ? (
            <div className="mt-3 space-y-3">
              {[...current.remarks]
                .sort((first, second) => new Date(first.createdAt) - new Date(second.createdAt))
                .map((remark, index) => (
                  <div
                    key={`${remark.createdAt}-${index}`}
                    className="rounded-md border border-brand-border bg-slate-50 p-3"
                  >
                    <p className="text-sm text-brand-navy">{remark.text}</p>
                    <p className="mt-2 text-xs text-brand-muted">
                      {remark.author?.name || "Clerk"} • {formatDateTime(remark.createdAt)}
                    </p>
                  </div>
                ))}
            </div>
          ) : (
            <p className="mt-3 text-sm text-brand-muted">No remarks yet</p>
          )}
        </section>

        {isSubmitted ? (
          <section className="mt-6 border-t border-brand-border pt-6">
            <div className="grid gap-4">
              <Textarea
                label="Remark"
                id="clerk-remark"
                value={remarkText}
                onChange={(event) => {
                  setRemarkText(event.target.value);
                  setRemarkError("");
                }}
                error={remarkError}
                maxLength={2000}
                placeholder="Write a correction remark"
              />
              <div className="flex flex-wrap gap-3">
                <Button
                  variant="outline"
                  onClick={handleSendRemark}
                  disabled={isSubmitting}
                  loading={isSubmitting}
                  loadingText="Saving..."
                >
                  Send remarks
                </Button>
                <Button
                  onClick={handleApprove}
                  disabled={isSubmitting}
                  loading={isSubmitting}
                  loadingText="Approving..."
                >
                  Add to RojList
                </Button>
              </div>
            </div>
          </section>
        ) : (
          <Alert variant="info">
            {readOnlyNote[current.status] || "This Rojnama is read-only."}
          </Alert>
        )}
        <PreviousVersions revisions={current.revisions} />
      </Card>
    </div>
  );
}

function PreviousVersions({ revisions = [] }) {
  return (
    <section className="mt-6 border-t border-brand-border pt-6">
      <h2 className="text-lg font-bold text-brand-navy">Previous versions</h2>
      {revisions.length === 0 ? (
        <p className="mt-3 text-sm text-brand-muted">No previous versions</p>
      ) : (
        <div className="mt-3 space-y-3">
          {[...revisions].reverse().map((revision) => (
            <div
              key={revision.version}
              className="rounded-md border border-brand-border bg-slate-50 p-3"
            >
              <p className="text-sm font-semibold text-brand-navy">
                Version {revision.version}
              </p>
              <p className="mt-1 text-sm text-brand-gray">
                Returned remark: {revision.returnedRemark}
              </p>
              <p className="mt-1 text-xs text-brand-muted">
                Saved {formatDateTime(revision.savedAt)}
              </p>
              <p className="mt-2 whitespace-pre-wrap text-sm text-brand-gray">
                {revision.purpose || "-"} • {revision.business || "-"} •{" "}
                {revision.orderDirections || "-"}
              </p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function BackLink() {
  return (
    <Link
      to="/clerk/pending"
      className="text-sm font-semibold text-[var(--color-accent)] hover:underline"
    >
      Back to pending list
    </Link>
  );
}

function Detail({ label, value, children, fullWidth = false }) {
  return (
    <div className={fullWidth ? "sm:col-span-2" : ""}>
      <p className="text-xs font-bold uppercase tracking-wide text-brand-muted">
        {label}
      </p>
      {children || (
        <p className="mt-1 whitespace-pre-wrap text-sm text-brand-navy">
          {value || "-"}
        </p>
      )}
    </div>
  );
}

export default ClerkRojnamaReview;
