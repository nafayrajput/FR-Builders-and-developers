import { createRequire } from "node:module";
import { local } from "./local.mjs";
import { chromium } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import argon from "argon2";
import { randomUUID } from "node:crypto";
import { routes, fields, errors } from "./shared.js";
const base = "http://127.0.0.1:3910";
process.env.PORT = "3910";
process.env.SITE_URL = base;
process.env.NODE_ENV = "production";
const pg = await local(true);
let browser, server, pool;
try {
  const db = await import("./db.js");
  pool = db.pool;
  await db.migrate();
  await db.migrate();
  const credentials = { email: "qa@example.invalid", password: randomUUID() };
  await db.query("insert into admins(email,password_hash) values($1,$2)", [
    credentials.email,
    await argon.hash(credentials.password),
  ]);
  const load = createRequire(import.meta.url);
  load("./app-server.js");
  server = await load("./server.js").ready;
  assert.equal(await load("./startup.cjs"), server);
  const request = (url, b, cookie = "", mime = "application/json") =>
    fetch(base + url, {
      redirect: "manual",
      method: b ? "POST" : "GET",
      headers: {
        Origin: base,
        "X-FR": "1",
        Cookie: cookie,
        "Content-Type": mime,
      },
      body: b ? (Buffer.isBuffer(b) ? b : JSON.stringify(b)) : undefined,
    });
  const status = async (p, n) => {
    let r = await p;
    assert.equal(r.status, n, r.url + " " + r.status);
    return r;
  };
  for (const u of [
    "/blog",
    "/posts",
    "/index-missing",
    "/.env",
    "/.local-db/PG_VERSION",
    "/server.js",
    "/api.js",
    "/db.js",
    "/001.sql",
    "/package.json",
    "/assets/debug.js.map",
    "/img/backup.sql",
    "/@vite/client",
    "/api/posts",
    "/api/blog",
  ])
    await status(request(u), 404);
  for (const u of ["", "/seo", "/blogs", "/media/1", "/enquiries"])
    await status(request("/api/admin" + u), 401);
  await status(request("/admin/blogs"), 302);
  await status(fetch(base + "/api/login", { method: "POST" }), 403);
  await status(request("/api/enquiry", {}), 400);
  assert.equal(Object.keys(errors({})).length, 5);
  const pageResponse = await status(request("/"), 200);
  assert.match(
    pageResponse.headers.get("content-security-policy"),
    /frame-ancestors .none./,
  );
  assert.equal(pageResponse.headers.has("x-powered-by"), false);
  const privateValues = [
    process.env.DATABASE_URL,
    new URL(process.env.DATABASE_URL).password,
  ];
  const checkPublic = (data) => {
    for (const secret of privateValues)
      assert.ok(!data.includes(secret), "Database credentials exposed");
  };
  checkPublic(await pageResponse.text());
  for (const file of fs.readdirSync("dist/client/assets"))
    checkPublic(fs.readFileSync("dist/client/assets/" + file));
  const login = async () =>
    (await status(request("/api/login", credentials), 200)).headers
      .get("set-cookie")
      .split(";")[0];
  let cookie = await login();
  const admin = (u, b) => request("/api/admin/" + u, b, cookie);
  const seo = await (await admin("seo")).json();
  assert.equal(seo.length, 4);
  const row = seo.find((s) => s.route === "/about-us");
  await status(
    admin("seo", { ...row, canonical: "https://example.invalid/" }),
    400,
  );
  await status(
    admin("seo", {
      ...row,
      title: "Crawler QA",
      description: "Fresh description",
      canonical: base + "/services",
      noindex: true,
    }),
    200,
  );
  let html = await (await request("/about-us")).text();
  for (const s of [
    "<title>Crawler QA</title>",
    'content="Fresh description"',
    "noindex,follow",
    'href="' + base + '/services"',
  ])
    assert(html.includes(s), s);
  assert(!(await (await request("/sitemap.xml")).text()).includes("/about-us"));
  await status(admin("seo", row), 200);
  await status(
    request(
      "/api/admin/media?alt=test",
      Buffer.from("invalid"),
      cookie,
      "image/png",
    ),
    400,
  );
  const media = await (
    await status(
      request(
        "/api/admin/media?alt=test",
        fs.readFileSync("public/img/0-480.webp"),
        cookie,
        "image/webp",
      ),
      200,
    )
  ).json();
  await status(admin("media/" + media.id), 200);
  await status(request("/api/admin/media/" + media.id), 401);
  let post = {
    title: "QA PRIVATE",
    slug: "qa-only",
    body: "**test**",
    excerpt: "",
    tags: "",
    status: "draft",
    cover: media.id,
  };
  const { id } = await (await status(admin("blogs", post), 200)).json();
  for (const s of ["review", "archived"]) {
    await status(admin("blogs", { ...post, id, status: s }), 200);
    assert.equal((await (await admin("blogs")).json())[0].status, s);
  }
  assert(
    !(
      await (
        await admin("preview", { body: "<script>alert(1)</script>" })
      ).json()
    ).html.includes("script"),
  );
  await status(admin("logout", {}), 200);
  await status(admin("blogs"), 401);
  cookie = await login();
  await db.query("update sessions set expires=now()-interval '1 minute'");
  await status(admin("seo"), 401);
  console.log("API checks passed");
  browser = await chromium.launch(
    process.platform === "win32" ? { channel: "msedge" } : {},
  );
  const p = await (
    await browser.newContext({ reducedMotion: "reduce" })
  ).newPage();
  p.setDefaultTimeout(6500);
  const issues = [];
  p.on("pageerror", (e) => issues.push(e.message));
  p.on("response", (r) => {
    if (r.status() >= 400) issues.push(r.url());
  });
  p.on("console", (m) => {
    if (m.type() === "error") issues.push(m.text().slice(0, 180));
  });
  fs.mkdirSync("qa-output", { recursive: true });
  const shot = (name) =>
    p.screenshot({
      path: "qa-output/" + name + ".jpg",
      quality: 78,
      fullPage: true,
    });
  for (const [i, r] of routes.entries()) {
    let raw = await (await status(request(r), 200)).text();
    assert.equal(raw.match(/<h1/g)?.length, 1);
    assert(!raw.includes("QA PRIVATE"));
    await p.goto(base + r);
    await p.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(
        [...document.images].map((x) => {
          x.loading = "eager";
          return x.decode();
        }),
      );
    });
    for (const width of [
      320, 360, 375, 390, 430, 768, 820, 1024, 1180, 1280, 1440, 1920,
    ]) {
      await p.setViewportSize({ width, height: width === 1180 ? 820 : 900 });
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        r + width,
      );
      if ([390, 768, 1280, 1440].includes(width)) await shot(i + "-" + width);
    }
    const a = await new AxeBuilder({ page: p }).analyze();
    assert.equal(
      a.violations.length,
      0,
      JSON.stringify(a.violations.map((v) => v.id)),
    );
    console.log(
      r,
      a.violations.map((v) => [v.id, v.nodes[0].target]),
      await p.evaluate(
        () =>
          performance.getEntriesByType("navigation")[0]
            .domContentLoadedEventEnd,
      ),
    );
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await p.goto(base);
  await p.getByLabel("Open Menu").click();
  await p.getByLabel("Service links").click();
  await p.locator(".drop a").first().click();
  await p.waitForURL("**/services#property");
  await p.locator("#property .cta").click();
  await p.waitForURL("**/contact-us?service=property#enquiry");
  assert.equal(await p.locator("select").inputValue(), "property");
  for (let [i, v] of [
    "QA Test",
    "qa@example.invalid",
    "1234567890",
    null,
    "QA enquiry",
  ].entries())
    if (v) await p.locator("[name=" + fields[i] + "]").fill(v);
  await p.locator("form button").click();
  await p.getByText(/Thank you/).waitFor();
  await p.goto(base);
  await p.getByLabel("Next slide").focus();
  await p.keyboard.press("ArrowRight");
  await p.getByText("02 / 03").waitFor();
  await p.locator(".faq button").nth(1).press("Enter");
  assert.equal(
    await p.locator(".faq button").nth(1).getAttribute("aria-expanded"),
    "true",
  );
  await p.goto(base + "/admin/login");
  await p.locator("[name=email]").fill(credentials.email);
  await p.locator("[name=password]").fill(credentials.password);
  await p.getByText("Sign in", { exact: true }).click();
  await p.getByText(/1 new enquiries/).waitFor();
  await shot("dashboard");
  for (const s of ["seo", "blogs", "enquiries"]) {
    await p.goto(base + "/admin/" + s);
    await p.locator(".panel").first().waitFor();
    await shot(s);
    if (s === "seo") {
      await p.getByText("Edit /", { exact: true }).click();
      await p
        .getByLabel("Title (", { exact: false })
        .first()
        .fill("Browser SEO test");
      await p.getByText("Save", { exact: true }).click();
      await p.getByText("Saved.").waitFor();
      assert(
        (await (await request("/")).text()).includes(
          "<title>Browser SEO test</title>",
        ),
      );
    }
    if (s === "blogs") {
      await p.getByText("New post").click();
      await p.getByLabel("Title", { exact: true }).fill("Browser private test");
      await p.getByLabel(/Private slug/).fill("private-browser");
      await p.getByLabel(/Body/).fill("**Preview check**");
      await p.getByText("Preview", { exact: true }).click();
      await p
        .locator("strong")
        .getByText("Preview check")
        .or(p.locator("strong"))
        .first()
        .waitFor();
      await p.getByText("Save", { exact: true }).click();
      await p.getByText("Saved.").waitFor();
      await p.reload();
      await p.getByText("Browser private test").waitFor();
      await p.getByText("Edit post").first().click();
      await p.getByLabel("Internal status").selectOption("archived");
      await p.getByText("Save", { exact: true }).click();
      await p.getByText("Saved.").waitFor();
      assert.equal(
        (
          await db.query(
            "select status from private_posts where slug='private-browser'",
          )
        )[0].status,
        "archived",
      );
    }
  }
  await p.locator("select").selectOption("closed");
  await p.getByText("Saved.").waitFor();
  assert.equal(
    (await db.query("select status from enquiries"))[0].status,
    "closed",
  );
  await p.getByText("Sign out").click();
  await p.waitForURL("**/admin/login");
  for (const path of ["/api/login", "/api/enquiry"]) {
    let r;
    for (let j = 0; j < 10; j++) r = await request(path, {});
    assert.equal(r.status, 429);
  }
  console.log("browser checks complete", issues.slice(0, 8));
  assert.equal(issues.length, 0);
} catch (e) {
  console.error(e);
  throw e;
} finally {
  await browser?.close();
  server?.close();
  await pool?.end();
  await pg.stop();
}
