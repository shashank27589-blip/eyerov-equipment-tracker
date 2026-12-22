import fs from "node:fs";
import { randomBytes } from "node:crypto";
for (const dir of ["backend", "frontend"]) {
  const file = dir + "/.env";
  if (fs.existsSync(file)) continue;
  const template = fs.readFileSync(file + ".example", "utf8");
  fs.writeFileSync(
    file,
    template
      .replace("JWT_SECRET=", "JWT_SECRET=" + randomBytes(48).toString("hex"))
      .replace(
        "DEMO_PASSWORD=",
        "DEMO_PASSWORD=" + randomBytes(15).toString("hex"),
      ),
    { flag: "wx" },
  );
}
