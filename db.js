import "dotenv/config";
import pg from "pg";
import fs from "node:fs";
import argon from "argon2";
import copy from "./copy.js";
import { routes } from "./shared.js";
if (!process.env.DATABASE_URL) throw Error("Configure DATABASE_URL");
export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,
  connectionTimeoutMillis: 5000,
  statement_timeout: 10000,
});
pool.on("error", () => console.error("Database connection lost"));
export const query = async (sql, params) =>
  (await pool.query(sql, params)).rows;
export async function migrate() {
  const c = await pool.connect();
  try {
    await c.query(
      "begin; select pg_advisory_xact_lock(31790); create table if not exists migrations(version int primary key)",
    );
    if (
      !(await c.query("select version from migrations where version=1"))
        .rowCount
    ) {
      await c.query(fs.readFileSync("001.sql", "utf8"));
      for (let [i, r] of routes.entries())
        await c.query(
          "insert into page_seo(route,title,description,image) values($1,$2,$3,$4)",
          [r, ...copy[i][0], [0, 10, 1, 13][i]],
        );
      await c.query("insert into migrations values(1)");
    }
    await c.query("commit");
  } catch (e) {
    await c.query("rollback");
    throw e;
  } finally {
    c.release();
  }
}
async function runCommand() {
  if (process.argv[2] === "migrate") {
    await migrate();
    await pool.end();
  }
  if (process.argv[2] === "admin") {
    const { input, password } = await import("@inquirer/prompts");
    const email = (await input({ message: "Admin email" }))
      .trim()
      .toLowerCase();
    const p = await password({ message: "New password (16+ characters)" });
    if (
      !/^\S+@\S+\.\S+$/.test(email) ||
      p.length < 16 ||
      p.length > 256 ||
      p !== (await password({ message: "Repeat password" }))
    )
      throw Error("Check credentials");
    await query("insert into admins(email,password_hash) values($1,$2)", [
      email,
      await argon.hash(p),
    ]);
    await pool.end();
  }
}
if (["admin", "migrate"].includes(process.argv[2])) runCommand();
