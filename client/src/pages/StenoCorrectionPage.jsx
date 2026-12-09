import { useEffect, useReducer, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate, useParams } from "react-router-dom";
import Alert from "../components/ui/Alert.jsx";
import Button from "../components/ui/Button.jsx";
import Card from "../components/ui/Card.jsx";
import RojnamaFields from "../components/rojnama/RojnamaFields.jsx";
import {
  fetchRojnama,
  resubmitRojnama,
  saveDraft,
} from "../features/rojnama/rojnamaSlice.js";
import {
  emptyRojnamaForm,
  toDateInputValue,
} from "../utils/rojnamaForm.js";
import { validateRojnamaForm } from "../utils/formValidation.js";

const statusStyles = {
  needs_correction: "bg-amber-100 text-amber-800",
  resubmitted: "bg-cyan-100 text-cyan-800",
};

const formatDateTime = (value) =>
  value
    ? new Intl.DateTimeFormat("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(value))
    : "-";

const formReducer = (state, action) => {
  if (action.type === "hydrate") {
    return action.form;
  }

  if (action.type === "change") {
    return { ...state, [action.name]: action.value };
  }

  return state;
};

function StenoCorrectionPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const {
    current,
    status,
    error,
    fetchError,
    actionStatus,
    actionError,
  } = useSelector((state) => state.rojnama);
  const [form, dispatchForm] = useReducer(formReducer, emptyRojnamaForm);
  const [fieldErrors, setFieldErrors] = useState({});
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    dispatch(fetchRojnama(id));
  }, [dispatch, id]);

  useEffect(() => {
    if (current?._id === id) {
      dispatchForm({
        type: "hydrate",
        form: {
          hearingDate: toDateInputValue(current.hearingDate),
          purpose: current.purpose || "",
          business: current.business || "",
          orderDirections: current.orderDirections || "",
          nextHearingDate: toDateInputValue(current.nextHearingDate),
        },
      });
    }
  }, [current, id]);

  const hasCurrentRecord =
    current && String(current._id || current.id) === id;
  const isLoading = !hasCurrentRecord && !fetchError;
  const isNeedsCorrection = current?.status === "needs_correction";
  const isSaving = actionStatus === "loading" || status === "loading";

  const handleChange = (event) => {
    dispatchForm({
      type: "change",
      name: event.target.name,
      value: event.target.value,
    });
    setFieldErrors((current) => ({
      ...current,
      [event.target.name]: undefined,
      ...(event.target.name === "hearingDate"
        ? { nextHearingDate: undefined }
        : {}),
    }));
    setSuccessMessage("");
  };

  const saveChanges = async () => {
    const errors = validateRojnamaForm(form);
    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      return null;
    }

    const result = await dispatch(saveDraft({ id, data: form }));

    if (saveDraft.fulfilled.match(result)) {
      setSuccessMessage("Changes saved successfully.");
      return result.payload;
    }

    return null;
  };

  const handleResubmit = async () => {
    const errors = validateRojnamaForm(form, {
      requireSubmissionFields: true,
    });
    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      return;
    }

    const saved = await saveChanges();

    if (!saved) {
      return;
    }

    const result = await dispatch(resubmitRojnama(id));

    if (resubmitRojnama.fulfilled.match(result)) {
      setSuccessMessage("Rojnama resubmitted to the clerk.");
      window.setTimeout(() => navigate("/steno/corrections"), 700);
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

  if (!isNeedsCorrection) {
    return (
      <div className="space-y-5">
        <BackLink />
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
        {current ? (
          <Alert variant="info">
            This Rojnama is {current.status} and cannot be corrected here.
          </Alert>
        ) : null}
      </div>
    );
  }

  const remarks = [...(current.remarks || [])].sort(
    (first, second) => new Date(second.createdAt) - new Date(first.createdAt),
  );

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <BackLink />
      <header>
        <p className="text-sm font-semibold text-[var(--color-accent)]">
          Correction required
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
        <div className="flex items-center justify-between border-b border-brand-border pb-5">
          <h2 className="text-lg font-bold text-brand-navy">Rojnama details</h2>
          <span
            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${statusStyles[current.status]}`}
          >
            {current.status}
          </span>
        </div>

        <section className="mt-6" aria-labelledby="clerk-remarks-heading">
          <h2
            id="clerk-remarks-heading"
            className="text-lg font-bold text-brand-navy"
          >
            Clerk remarks
          </h2>
          <div className="mt-3 space-y-3">
            {remarks.length === 0 ? (
              <p className="text-sm text-brand-muted">No remarks yet</p>
            ) : (
              remarks.map((remark, index) => (
                <div
                  key={`${remark.createdAt}-${index}`}
                  className={`rounded-md border p-3 ${
                    index === 0
                      ? "border-amber-200 bg-amber-50"
                      : "border-brand-border bg-slate-50"
                  }`}
                >
                  <p className="text-sm text-brand-navy">{remark.text}</p>
                  <p className="mt-2 text-xs text-brand-muted">
                    {remark.author?.name || "Clerk"} •{" "}
                    {formatDateTime(remark.createdAt)}
                  </p>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="mt-6 border-t border-brand-border pt-6">
          <h2 className="text-lg font-bold text-brand-navy">Edit Rojnama</h2>
          <div className="mt-4">
            <RojnamaFields
              form={form}
              onChange={handleChange}
              errors={fieldErrors}
            />
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button
              variant="outline"
              onClick={saveChanges}
              disabled={isSaving}
              loading={isSaving}
              loadingText="Saving..."
            >
              Save changes
            </Button>
            <Button
              onClick={handleResubmit}
              disabled={isSaving}
              loading={isSaving}
              loadingText="Saving..."
            >
              Resubmit to clerk
            </Button>
          </div>
        </section>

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
      to="/steno/corrections"
      className="text-sm font-semibold text-[var(--color-accent)] hover:underline"
    >
      Back to corrections
    </Link>
  );
}

export default StenoCorrectionPage;
