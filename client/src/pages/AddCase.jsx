import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import Alert from "../components/ui/Alert.jsx";
import Button from "../components/ui/Button.jsx";
import Card from "../components/ui/Card.jsx";
import Input from "../components/ui/Input.jsx";
import Select from "../components/ui/Select.jsx";
import { useAuth } from "../features/auth/useAuth.js";
import {
  createCase,
  fetchCaseJudges,
  resetCreateCase,
} from "../features/cases/casesSlice.js";
import {
  getAllowedValueError,
  validateRequiredFields,
} from "../utils/formValidation.js";

const initialForm = {
  caseNumber: "",
  title: "",
  caseType: "",
  plaintiff: "",
  defendant: "",
  judge: "",
};

const caseTypes = ["Civil", "Criminal", "Family", "Writ"].map((value) => ({
  value,
  label: value,
}));

const validateForm = (form) => {
  const errors = validateRequiredFields(form, Object.keys(initialForm));
  const caseTypeError = getAllowedValueError(
    form.caseType,
    caseTypes.map(({ value }) => value),
    "case type",
  );

  if (caseTypeError) {
    errors.caseType = caseTypeError;
  }

  return errors;
};

function AddCase() {
  const dispatch = useDispatch();
  const { user } = useAuth();
  const { judges, judgesStatus, judgesError, createStatus, error, success } =
    useSelector((state) => state.cases);
  const [form, setForm] = useState(initialForm);
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    dispatch(resetCreateCase());
    dispatch(fetchCaseJudges());

    return () => {
      dispatch(resetCreateCase());
    };
  }, [dispatch]);

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: undefined }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const errors = validateForm(form);
    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      return;
    }

    const result = await dispatch(createCase(form));

    if (createCase.fulfilled.match(result)) {
      setForm(initialForm);
      setFieldErrors({});
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <Link
        to="/clerk"
        className="inline-flex items-center gap-2 text-sm font-semibold text-brand-muted hover:text-brand-blue"
      >
        <span aria-hidden="true">←</span> Back to Dashboard
      </Link>

      <header className="flex items-center gap-4">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-brand-sky text-2xl text-brand-blue">
          <span aria-hidden="true">＋</span>
        </span>
        <div>
          <h1 className="text-2xl font-bold text-brand-navy">Create New Case</h1>
          <p className="mt-1 text-sm text-brand-muted">
            Enter the case details to register a new case in the system.
          </p>
        </div>
      </header>

      {success && (
        <Alert variant="success">
          Case {success.caseNumber} was created successfully.
        </Alert>
      )}
      {error && <Alert variant="error">{error}</Alert>}
      {judgesError && (
        <Alert variant="error">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{judgesError}</span>
            <Button variant="outline" onClick={() => dispatch(fetchCaseJudges())}>
              Retry
            </Button>
          </div>
        </Alert>
      )}

      <Card className="p-4 md:p-6">
        <form className="space-y-5" onSubmit={handleSubmit} noValidate>
          <section aria-labelledby="case-information-heading">
            <h2
              id="case-information-heading"
              className="mb-4 rounded-md bg-brand-sky px-4 py-2 text-sm font-bold text-brand-navy"
            >
              Case Information
            </h2>
            <div className="grid gap-4 md:grid-cols-2">
              <Input
                id="caseNumber"
                name="caseNumber"
                label="Case Number *"
                value={form.caseNumber}
                onChange={updateField}
                error={fieldErrors.caseNumber}
                hint="Enter the official case number."
                autoComplete="off"
                required
              />
              <Select
                id="caseType"
                name="caseType"
                label="Case Type *"
                value={form.caseType}
                onChange={updateField}
                options={caseTypes}
                placeholder="Select case type"
                error={fieldErrors.caseType}
                required
              />
              <Input
                id="title"
                name="title"
                label="Case Title *"
                value={form.title}
                onChange={updateField}
                error={fieldErrors.title}
                autoComplete="off"
                required
                className="md:col-span-2"
              />
              <Input
                id="plaintiff"
                name="plaintiff"
                label="Petitioner / Plaintiff Name *"
                value={form.plaintiff}
                onChange={updateField}
                error={fieldErrors.plaintiff}
                autoComplete="off"
                required
              />
              <Input
                id="defendant"
                name="defendant"
                label="Respondent / Defendant Name *"
                value={form.defendant}
                onChange={updateField}
                error={fieldErrors.defendant}
                autoComplete="off"
                required
              />
            </div>
          </section>

          <section aria-labelledby="case-assignment-heading">
            <h2
              id="case-assignment-heading"
              className="mb-4 rounded-md bg-brand-sky px-4 py-2 text-sm font-bold text-brand-navy"
            >
              Court Assignment
            </h2>
            <div className="grid gap-4 md:grid-cols-2">
              <Input
                id="court"
                label="Court"
                value={user?.courtId || ""}
                readOnly
                hint="Assigned from your clerk account."
              />
              <Select
                id="judge"
                name="judge"
                label="Assigned Judge *"
                value={form.judge}
                onChange={updateField}
                options={judges.map(({ _id, name }) => ({
                  value: _id,
                  label: name,
                }))}
                placeholder={
                  judgesStatus === "loading" || judgesStatus === "idle"
                    ? "Loading judges..."
                    : "Select judge"
                }
                error={fieldErrors.judge}
                disabled={judgesStatus !== "succeeded" || judges.length === 0}
                required
              />
              {judgesStatus === "succeeded" && judges.length === 0 && (
                <p className="text-sm text-brand-muted md:col-span-2">
                  No judges are assigned to your court.
                </p>
              )}
            </div>
          </section>

          <div className="flex justify-end gap-3 border-t border-brand-border pt-4">
            <Link
              to="/clerk"
              className="inline-flex min-h-10 items-center rounded-md border border-brand-input px-4 text-sm font-semibold text-brand-muted hover:bg-slate-50"
            >
              Cancel
            </Link>
            <Button
              type="submit"
              loading={createStatus === "loading"}
              loadingText="Saving..."
              disabled={judgesStatus !== "succeeded" || judges.length === 0}
            >
              Save Case
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

export default AddCase;
