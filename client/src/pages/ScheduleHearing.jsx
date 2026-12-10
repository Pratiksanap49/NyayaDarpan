import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import AppIcon from "../components/common/AppIcon.jsx";
import Alert from "../components/ui/Alert.jsx";
import Button from "../components/ui/Button.jsx";
import Card from "../components/ui/Card.jsx";
import Input from "../components/ui/Input.jsx";
import Select from "../components/ui/Select.jsx";
import { fetchCourtCases } from "../features/cases/casesSlice.js";
import {
  resetScheduleHearing,
  scheduleHearing,
} from "../features/hearings/hearingSlice.js";
import {
  getAllowedValueError,
  getDateFieldError,
  isValidTimeInput,
  validateRequiredFields,
} from "../utils/formValidation.js";

const initialForm = {
  caseId: "",
  hearingDate: "",
  time: "",
  status: "Scheduled",
};

const hearingStatuses = ["Scheduled", "Upcoming", "Ongoing", "Completed"].map(
  (value) => ({ value, label: value }),
);

const validateForm = (form) => {
  const errors = validateRequiredFields(form, ["caseId", "time", "status"]);
  const hearingDateError = getDateFieldError(
    form.hearingDate,
    "Hearing date",
    { required: true },
  );
  const statusError = getAllowedValueError(
    form.status,
    hearingStatuses.map(({ value }) => value),
    "status",
  );

  if (hearingDateError) {
    errors.hearingDate = hearingDateError;
  }
  if (form.time && !isValidTimeInput(form.time)) {
    errors.time = "Enter a valid time.";
  }
  if (statusError) {
    errors.status = statusError;
  }

  return errors;
};

const toDisplayTime = (value) => {
  const [hours, minutes] = value.split(":").map(Number);
  const period = hours >= 12 ? "PM" : "AM";
  return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${period}`;
};

function ScheduleHearing() {
  const dispatch = useDispatch();
  const { courtCases, courtCasesStatus, courtCasesError } = useSelector(
    (state) => state.cases,
  );
  const {
    schedulingStatus,
    scheduleError,
    scheduledHearing,
  } = useSelector((state) => state.hearings);
  const [form, setForm] = useState(initialForm);
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    dispatch(resetScheduleHearing());
    dispatch(fetchCourtCases());

    return () => {
      dispatch(resetScheduleHearing());
    };
  }, [dispatch]);

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: undefined }));
  };

  const handleReset = () => {
    setForm(initialForm);
    setFieldErrors({});
    dispatch(resetScheduleHearing());
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const errors = validateForm(form);
    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      return;
    }

    const result = await dispatch(
      scheduleHearing({
        ...form,
        time: toDisplayTime(form.time),
      }),
    );

    if (scheduleHearing.fulfilled.match(result)) {
      setForm(initialForm);
      setFieldErrors({});
    }
  };

  const isLoadingCases =
    courtCasesStatus === "loading" || courtCasesStatus === "idle";
  const hasCases = courtCases.length > 0;

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <header className="flex items-center gap-4">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-brand-sky text-brand-blue">
          <AppIcon name="schedule" className="h-7 w-7 shrink-0" />
        </span>
        <div>
          <h1 className="text-2xl font-bold text-brand-navy">
            Schedule Hearing
          </h1>
          <p className="mt-1 text-sm text-brand-muted">
            Choose a case and enter the hearing details.
          </p>
        </div>
      </header>

      {scheduledHearing && (
        <Alert variant="success">Hearing scheduled successfully.</Alert>
      )}
      {scheduleError && <Alert variant="error">{scheduleError}</Alert>}
      {courtCasesError && (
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
      )}

      {courtCasesStatus === "succeeded" && !hasCases && (
        <Alert variant="info">No cases are available in your court.</Alert>
      )}

      <Card className="p-4 md:p-6">
        <form className="space-y-5" onSubmit={handleSubmit} noValidate>
          <section aria-labelledby="hearing-details-heading">
            <h2
              id="hearing-details-heading"
              className="mb-4 rounded-md bg-brand-sky px-4 py-2 text-sm font-bold text-brand-navy"
            >
              Hearing Details
            </h2>
            <div className="grid gap-4 md:grid-cols-2">
              <Select
                id="caseId"
                name="caseId"
                label="Case *"
                value={form.caseId}
                onChange={updateField}
                options={courtCases.map(({ id, caseNumber, title }) => ({
                  value: id,
                  label: `${caseNumber} — ${title}`,
                }))}
                placeholder={
                  isLoadingCases ? "Loading cases..." : "Select a case"
                }
                error={fieldErrors.caseId}
                disabled={courtCasesStatus !== "succeeded" || !hasCases}
                required
                className="md:col-span-2"
              />
              <Input
                id="hearingDate"
                name="hearingDate"
                label="Hearing Date *"
                type="date"
                value={form.hearingDate}
                onChange={updateField}
                error={fieldErrors.hearingDate}
                required
              />
              <Input
                id="time"
                name="time"
                label="Time *"
                type="time"
                value={form.time}
                onChange={updateField}
                error={fieldErrors.time}
                required
              />
              <Select
                id="status"
                name="status"
                label="Status *"
                value={form.status}
                onChange={updateField}
                options={hearingStatuses}
                error={fieldErrors.status}
                required
              />
            </div>
          </section>

          <div className="flex justify-end gap-3 border-t border-brand-border pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={handleReset}
              disabled={schedulingStatus === "loading"}
            >
              Reset
            </Button>
            <Button
              type="submit"
              loading={schedulingStatus === "loading"}
              loadingText="Saving..."
              disabled={courtCasesStatus !== "succeeded" || !hasCases}
            >
              Schedule Hearing
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

export default ScheduleHearing;
