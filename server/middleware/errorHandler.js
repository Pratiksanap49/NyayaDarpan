import mongoose from "mongoose";

const notFound = (req, res) =>
  res.status(404).json({ message: "API endpoint not found" });

const errorHandler = (error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  if (error instanceof mongoose.Error.ValidationError) {
    return res.status(400).json({ message: "Invalid input" });
  }

  if (error instanceof mongoose.Error.CastError) {
    return res.status(400).json({ message: "Invalid identifier" });
  }

  if (error.code === 11000) {
    return res.status(409).json({ message: "A record with these values already exists" });
  }

  if (error instanceof SyntaxError && error.status === 400) {
    return res.status(400).json({ message: "Invalid JSON request body" });
  }

  return res.status(500).json({ message: "Internal server error" });
};

export { errorHandler, notFound };
