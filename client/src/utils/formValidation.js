export const validateRequiredFields = (values, fields) =>
  Object.fromEntries(
    fields
      .filter(
        (field) =>
          typeof values[field] !== "string" || !values[field].trim(),
      )
      .map((field) => [field, "This field is required."]),
  );

export const getAllowedValueError = (value, allowedValues, label) =>
  allowedValues.includes(value) ? null : `Choose a valid ${label}.`;

export const isValidDateInput = (value) => {
  if (typeof value !== "string") {
    return false;
  }

  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) {
    return false;
  }

  const [, year, month, day] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day));

  return (
    date.getFullYear() === Number(year) &&
    date.getMonth() === Number(month) - 1 &&
    date.getDate() === Number(day)
  );
};

export const getDateFieldError = (value, label, { required = false } = {}) => {
  if (!value) {
    return required ? `${label} is required.` : null;
  }

  return isValidDateInput(value) ? null : `${label} must be a valid date.`;
};

export const isValidTimeInput = (value) =>
  typeof value === "string" && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);

export const validateRojnamaForm = (
  form,
  { requireSubmissionFields = false } = {},
) => {
  const errors = {};
  const hearingDateError = getDateFieldError(form.hearingDate, "Hearing date", {
    required: true,
  });

  if (hearingDateError) {
    errors.hearingDate = hearingDateError;
  }

  const nextHearingDateError = getDateFieldError(
    form.nextHearingDate,
    "Next hearing date",
  );
  if (nextHearingDateError) {
    errors.nextHearingDate = nextHearingDateError;
  } else if (
    form.hearingDate &&
    form.nextHearingDate &&
    isValidDateInput(form.hearingDate) &&
    form.nextHearingDate < form.hearingDate
  ) {
    errors.nextHearingDate = "Next hearing date cannot be before hearing date.";
  }

  for (const field of ["purpose", "business", "orderDirections"]) {
    const value = form[field];
    if (typeof value !== "string") {
      errors[field] = "This field must be text.";
    } else if (value.trim().length > 5000) {
      errors[field] = "Must be 5000 characters or fewer.";
    } else if (
      requireSubmissionFields &&
      ["purpose", "business"].includes(field) &&
      !value.trim()
    ) {
      errors[field] = "This field is required before submitting.";
    }
  }

  return errors;
};

export const getRemarkFieldError = (value) => {
  if (typeof value !== "string" || !value.trim()) {
    return "Remark text is required.";
  }

  if (value.trim().length > 2000) {
    return "Remark must be 2000 characters or fewer.";
  }

  return null;
};
