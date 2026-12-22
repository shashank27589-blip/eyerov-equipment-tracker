import { connect, User, Equipment, types, statuses } from "./models.js";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
const { DEMO_EMAIL: email, DEMO_PASSWORD: password } = process.env;
if (
  !/^\S+@\S+\.\S+$/.test(email || "") ||
  !password ||
  password.length < 10 ||
  Buffer.byteLength(password) > 72
)
  throw Error(
    "Set demo email and password (10 characters minimum, 72 bytes maximum)",
  );
await connect();
try {
  if (!(await User.exists({ email })))
    await User.create({
      name: "Demo Operator",
      email,
      hash: await bcrypt.hash(password, 12),
    });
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
  console.log("Seed complete");
} finally {
  await mongoose.disconnect();
}
