import { execFileSync } from "node:child_process";
import EmbeddedPostgres from "embedded-postgres";
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import { parse } from "dotenv";
export async function local(test) {
  let password = randomBytes(24).toString("hex"),
    port = test ? 55942 : 55941;
  const databaseDir = test ? fs.mkdtempSync(".local-test-") : ".local-db";
  const existing = fs.existsSync(databaseDir + "/PG_VERSION");
  if (!test && fs.existsSync(".env")) {
    const url = new URL(parse(fs.readFileSync(".env")).DATABASE_URL);
    if (!existing || url.hostname !== "127.0.0.1" || url.port !== String(port))
      throw Error("Existing .env: use configured PostgreSQL");
    password = url.password;
  }
  process.env.DATABASE_URL =
    "postgresql://postgres:" + password + "@127.0.0.1:" + port + "/postgres";
  const pg = new EmbeddedPostgres({
    databaseDir,
    port,
    user: "postgres",
    password,
    authMethod: "scram-sha-256",
    persistent: true,
    onLog: () => {},
  });
  if (!existing) await pg.initialise();
  if (!test && !fs.existsSync(".env"))
    fs.writeFileSync(
      ".env",
      "DATABASE_URL=" +
        process.env.DATABASE_URL +
        "\nSITE_URL=http://localhost:3000\n",
      { flag: "wx", mode: 0o600 },
    );
  await pg.start();
  if (test && process.platform === "win32")
    return {
      stop() {
        execFileSync(
          "node_modules/@embedded-postgres/windows-x64/native/bin/pg_ctl.exe",
          ["-D", databaseDir, "stop", "-m", "fast"],
        );
      },
    };
  return pg;
}
if (["dev", "production"].includes(process.argv[2])) {
  await local(false);
  const db = await import("./db.js");
  await db.migrate();
  await import("./server.js");
}
