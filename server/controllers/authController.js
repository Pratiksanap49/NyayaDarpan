import jwt from "jsonwebtoken";
import User from "../models/User.js";
import {
  validateEnumField,
  validateStringField,
} from "../utils/validators.js";

const login = async (req, res) => {
  const body = req.body && typeof req.body === "object" ? req.body : {};
  const role = validateEnumField(
    body.role,
    "role",
    User.schema.path("role").enumValues,
    { required: true },
  );
  const roleId = validateStringField(body.roleId, "roleId", {
    required: true,
  });
  const password = validateStringField(body.password, "password", {
    required: true,
    trim: false,
  });
  const validationError = role.error || roleId.error || password.error;

  if (validationError) {
    return res.status(400).json({ message: validationError });
  }

  const user = await User.findOne({
    role: role.value,
    roleId: roleId.value,
  });

  if (!user || !(await user.matchPassword(password.value))) {
    return res.status(401).json({
      message: "Invalid credentials",
    });
  }

  const token = jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "1d" },
  );

  return res.json({
    token,
    user: {
      id: user._id,
      name: user.name,
      role: user.role,
      courtId: user.courtId,
      roleId: user.roleId,
    },
  });
};

const getMe = (req, res) => {
  res.json(req.user);
};

export { getMe, login };
