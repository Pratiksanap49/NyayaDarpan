import mongoose from "mongoose";

const validateStringField = (
  value,
  field,
  { required = false, maxLength, trim = true } = {},
) => {
  if (value === undefined) {
    return {
      value: undefined,
      error: required ? `${field} is required` : null,
    };
  }

  if (typeof value !== "string") {
    return { value: undefined, error: `${field} must be a string` };
  }

  const normalized = trim ? value.trim() : value;

  if (required && !normalized.trim()) {
    return { value: undefined, error: `${field} is required` };
  }

  if (maxLength !== undefined && normalized.length > maxLength) {
    return {
      value: undefined,
      error: `${field} must be at most ${maxLength} characters`,
    };
  }

  return { value: normalized, error: null };
};

const validateDateField = (value, field, { required = false } = {}) => {
  if (value === undefined && !required) {
    return { value: undefined, error: null };
  }

  if (
    value === null ||
    (typeof value === "string" && value.trim() === "")
  ) {
    if (!required) {
      return { value: null, error: null };
    }

    return { value: undefined, error: `${field} is required` };
  }

  if (!(value instanceof Date) && typeof value !== "string") {
    return { value: undefined, error: `${field} must be a valid date` };
  }

  if (typeof value === "string") {
    const dateOnly = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);

    if (dateOnly) {
      const [, year, month, day] = dateOnly;
      const date = new Date(Number(year), Number(month) - 1, Number(day));

      if (
        date.getFullYear() !== Number(year) ||
        date.getMonth() !== Number(month) - 1 ||
        date.getDate() !== Number(day)
      ) {
        return { value: undefined, error: `${field} must be a valid date` };
      }

      return { value: date, error: null };
    }
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return { value: undefined, error: `${field} must be a valid date` };
  }

  date.setHours(0, 0, 0, 0);
  return { value: date, error: null };
};

const validateEnumField = (
  value,
  field,
  allowedValues,
  { required = false } = {},
) => {
  const result = validateStringField(value, field, { required });

  if (result.error) {
    return result;
  }

  if (result.value === undefined) {
    return result;
  }

  if (!allowedValues.includes(result.value)) {
    return {
      value: undefined,
      error: `${field} must be one of: ${allowedValues.join(", ")}`,
    };
  }

  return result;
};

const isValidObjectId = (value) =>
  typeof value === "string" && mongoose.isValidObjectId(value);

export {
  isValidObjectId,
  validateDateField,
  validateEnumField,
  validateStringField,
};
