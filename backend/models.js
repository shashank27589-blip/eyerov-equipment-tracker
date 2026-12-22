import "dotenv/config";
import mongoose from "mongoose";
if (process.env.RENDER_EXTERNAL_URL)
  process.env.CLIENT_URL = process.env.RENDER_EXTERNAL_URL;
const { MONGODB_URI, JWT_SECRET, CLIENT_URL, PORT } = process.env;
if (!/^mongodb(?:\+srv)?:\/\/[^\s<>]+$/.test(MONGODB_URI))
  throw Error(
    "MONGODB_URI missing or malformed. Remove placeholders and encode credentials.",
  );
if (!JWT_SECRET || JWT_SECRET.trim().length < 32)
  throw Error("JWT_SECRET requires at least 32 characters.");
if (!/^https?:\/\/[^/]+$/.test(CLIENT_URL))
  throw Error(
    "Check CLIENT_URL or RENDER_EXTERNAL_URL. Use an origin without a trailing slash.",
  );
if (!(Number(PORT) > 0 && Number(PORT) <= 65535 && Number.isInteger(+PORT)))
  throw Error("PORT must be an integer from 1 to 65535.");

export async function connect() {
  const hosted = process.env.RENDER === "true";
  const options = { serverSelectionTimeoutMS: hosted ? 30000 : 5000 };
  if (hosted) {
    // Atlas authenticates database users against admin, but data belongs in rovtrack.
    options.dbName = "rovtrack";
    options.authSource = "admin";
    console.log(
      "MongoDB: database=rovtrack authSource=admin selectionTimeout=30s",
    );
  }
  await mongoose.connect(MONGODB_URI, options);
  console.log("MongoDB connected");
}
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
