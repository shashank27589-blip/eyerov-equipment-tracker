import { connect, User } from "./models.js";
import { databaseFailure } from "./diagnostics.js";
import equipmentRoutes from "./equipment.js";
import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { createServer } from "node:http";
import { Server } from "socket.io";
import { fileURLToPath } from "node:url";
const { CLIENT_URL: origin, JWT_SECRET: key, PORT } = process.env;
const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: { origin },
  transports: ["websocket"],
  allowRequest: (req, done) =>
    done(null, !req.headers.origin || req.headers.origin === origin),
});
app.use(cors({ origin }), express.json({ limit: "8kb" }));
app.get("/api/health", (req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json({ connected });
});
app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body || {};
  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    !email.trim() ||
    !password ||
    Buffer.byteLength(password) > 72
  )
    return res
      .status(400)
      .json({ message: "Enter a valid email and password" });
  const user = await User.findOne({ email: email.trim().toLowerCase() }).select(
    "+hash",
  );
  if (!user || !(await bcrypt.compare(password, user.hash)))
    return res.status(401).json({ message: "Incorrect email or password" });
  res.json({ token: jwt.sign({ sub: user.id }, key, { expiresIn: "8h" }) });
});
function verify(token) {
  return jwt.verify(token, key, { algorithms: ["HS256"] });
}
io.use((socket, next) => {
  try {
    socket.data.exp = verify(socket.handshake.auth.token).exp;
  } catch {
    return next(Error("Unauthorized"));
  }
  next();
});
io.on("connection", (socket) => {
  const timer = setTimeout(
    () => socket.disconnect(true),
    socket.data.exp * 1000 - Date.now(),
  );
  socket.on("disconnect", () => clearTimeout(timer));
});
app.use("/api", (req, res, next) => {
  try {
    req.userId = verify(
      req.get("Authorization")?.match(/^Bearer (.+)$/)?.[1],
    ).sub;
  } catch {
    return res.status(401).json({ message: "Please sign in again" });
  }
  next();
});
app.get("/api/auth/me", async (req, res) => {
  const user = await User.findById(req.userId).select("name email");
  if (!user) return res.status(401).json({ message: "Account unavailable" });
  res.json(user);
});
app.use("/api/equipment", equipmentRoutes(io));
if (process.env.RENDER_EXTERNAL_URL) {
  const dist = fileURLToPath(new URL("../frontend/dist/", import.meta.url));
  app.use(express.static(dist));
  app.get("/login", (req, res) => res.sendFile("index.html", { root: dist }));
}
app.use((req, res) => res.status(404).json({ message: "Unknown endpoint" }));
app.use((error, req, res, next) => {
  const status = error.status || 500;
  res
    .status(status)
    .json({
      message:
        status === 500 ? "Database request failed" : "Invalid request body",
    });
});
try {
  await connect();
  server.listen(Number(PORT), () => console.log("API listening on", PORT));
} catch (error) {
  console.error("API startup failed:", databaseFailure(error));
  process.exit(1);
}
