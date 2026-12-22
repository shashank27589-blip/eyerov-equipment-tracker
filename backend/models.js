import "dotenv/config";
import mongoose from "mongoose";
if (process.env.RENDER_EXTERNAL_URL)
  process.env.CLIENT_URL = process.env.RENDER_EXTERNAL_URL;
const { MONGODB_URI, JWT_SECRET, CLIENT_URL, PORT } = process.env;
if (
  !MONGODB_URI ||
  !JWT_SECRET ||
  JWT_SECRET.length < 32 ||
  !/^https?:\/\/[^/]+$/.test(CLIENT_URL) ||
  !(Number(PORT) > 0 && Number(PORT) <= 65535 && Number.isInteger(+PORT))
)
  throw Error("Check backend .env settings");
export const connect = () =>
  mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
export const types = [
  "Underwater ROV",
  "Camera",
  "Sonar",
  "Thruster",
  "Sensor",
  "Control Unit",
  "Other",
];
export const statuses = ["Operational", "Under Maintenance", "Offline"];
const required = { type: String, required: true, trim: true };
export const Equipment = mongoose.model(
  "Equipment",
  new mongoose.Schema(
    {
      name: { ...required, maxlength: 80 },
      type: { ...required, enum: types },
      status: { ...required, enum: statuses },
    },
    { timestamps: true },
  ),
);
export const User = mongoose.model(
  "User",
  new mongoose.Schema(
    {
      name: required,
      email: { ...required, unique: true, lowercase: true },
      hash: { ...required, select: false },
    },
    { timestamps: true },
  ),
);
