import { connect, User, Equipment, types, statuses } from "./models.js";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { databaseFailure } from "./diagnostics.js";
const { DEMO_EMAIL: email, DEMO_PASSWORD: password } = process.env;
if (!/^\S+@\S+\.\S+$/.test(email || "")) throw Error("Invalid DEMO_EMAIL.");
if (
  !password?.trim() ||
  password.length < 10 ||
  Buffer.byteLength(password) > 72
)
  throw Error(
    "DEMO_PASSWORD requires 10 characters minimum and 72 bytes maximum.",
  );
let stage = "connect";
async function seed() {
  stage = "read demo account";
  const existing = await User.exists({ email });
  if (existing && process.env.RENDER_EXTERNAL_URL) {
    console.log("Hosted inventory already initialized");
    return;
  }
  stage = "initialize equipment";
  const names = [
    "Tuna ROV 01",
    "Low-light HD Camera",
    "Multibeam Sonar",
    "Port Thruster",
    "Depth Probe",
    "Surface Console",
  ];
  for (const [i, name] of names.entries()) {
    const _id = "67a00000000000000000000" + i;
    if (!(await Equipment.exists({ $or: [{ _id }, { name }] })))
      await Equipment.create({
        _id,
        name,
        type: types[i],
        status: statuses[[0, 0, 1, 2, 0, 0][i]],
      });
  }
  // Create the account last so a failed first seed can resume on the next deploy.
  if (!existing) {
    stage = "create demo account";
    await User.create({
      name: "Demo Operator",
      email,
      hash: await bcrypt.hash(password, 12),
    });
  }
  console.log("Seed complete");
}
try {
  await connect();
  await seed();
} catch (error) {
  console.error("Seed failed during " + stage + ":", databaseFailure(error));
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
