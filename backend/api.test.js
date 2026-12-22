import test from "node:test";
import assert from "node:assert/strict";
import "dotenv/config";
import jwt from "jsonwebtoken";
import { databaseFailure } from "./diagnostics.js";

test("startup diagnostics classify failures without echoing driver messages", () => {
  const sensitive = "mongodb://example.invalid/private";
  for (const [detail, category] of [
    [{ code: 18 }, "AUTH"],
    [{ code: 13 }, "PERMISSION"],
    [{ name: "MongoParseError" }, "URI"],
    [{ code: "ETIMEDOUT" }, "NETWORK"],
    [{ cause: { code: "ENOTFOUND" } }, "DNS"],
    [{ code: "ERR_TLS_CERT_ALTNAME_INVALID" }, "TLS"],
  ]) {
    const result = databaseFailure({ message: sensitive, ...detail });
    assert.ok(result.startsWith(category + ":"));
    assert.ok(!result.includes(sensitive));
  }
});
const credentials = {
  email: process.env.DEMO_EMAIL,
  password: process.env.DEMO_PASSWORD,
};
let token = "";
async function check(method, path, status, body) {
  const res = await fetch(
    "http://127.0.0.1:" + process.env.PORT + "/api/" + path,
    {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token,
      },
      body: JSON.stringify(body),
    },
  );
  assert.equal(
    res.status,
    status,
    method + " " + path + " returned " + res.status,
  );
  return res.json();
}
test("session and inventory lifecycle", async () => {
  assert.ok((await check("GET", "health", 200)).connected);
  await check("GET", "equipment", 401);
  token = "invalid";
  await check("GET", "auth/me", 401);
  token = jwt.sign({}, process.env.JWT_SECRET, { expiresIn: -1 });
  await check("GET", "equipment", 401);
  await check("POST", "auth/login", 401, {
    ...credentials,
    password: "incorrect",
  });
  token = (await check("POST", "auth/login", 200, credentials)).token;
  assert.equal(
    (await check("GET", "auth/me", 200)).email,
    credentials.email.toLowerCase(),
  );
  const data = { name: " Test probe ", type: "Sensor", status: "Operational" };
  for (const invalid of [{ name: " " }, { type: "bad" }, { status: "bad" }])
    await check("POST", "equipment", 400, { ...data, ...invalid });
  await check("GET", "equipment/bad", 400);
  const { _id } = await check("POST", "equipment", 201, data);
  const path = "equipment/" + _id;
  try {
    assert.equal((await check("GET", path, 200)).name, "Test probe");
    assert.ok(
      (await check("GET", "equipment", 200)).some((i) => i._id === _id),
    );
    await check("PUT", path, 400, {});
    assert.equal(
      (await check("PUT", path, 200, { ...data, status: "Offline" })).status,
      "Offline",
    );
  } finally {
    await check("DELETE", path, 200);
  }
  await check("GET", path, 404);
  await check("PUT", path, 404, data);
  await check("DELETE", path, 404);
});
