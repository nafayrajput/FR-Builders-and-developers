import express from "express";
import { rateLimit } from "express-rate-limit";
import { randomBytes, createHash, randomUUID } from "node:crypto";
import argon from "argon2";
import { z } from "zod";
import sharp from "sharp";
import { query } from "./db.js";
import { routes, fields, errors } from "./shared.js";
import { marked } from "marked";
import sanitize from "sanitize-html";
export const origin = new URL(process.env.SITE_URL).origin;
const secure = origin.startsWith("https:");
const hash = (v) => createHash("sha256").update(v).digest("hex");
const limit = (limit) =>
  rateLimit({
    windowMs: 900000,
    limit,
    message: { error: "Too many attempts. Try later." },
  });
const dummyHash = argon.hash(randomBytes(32));
const cookie = secure ? "__Host-fr" : "fr";
export async function guard(req, res, next) {
  res.set({
    "Cache-Control": "private,no-store",
    "X-Robots-Tag": "noindex, nofollow",
  });
  req.token = hash(
    req.headers.cookie
      ?.split(/; */)
      .find((x) => x.startsWith(cookie + "="))
      ?.slice(cookie.length + 1) || "",
  );
  const [row] = await query(
    "select admins.id from sessions join admins on admins.id=admin_id where token=$1 and expires>now() and active and role='admin'",
    [req.token],
  );
  if (!row)
    return req.originalUrl.startsWith("/api/")
      ? res.sendStatus(401)
      : res.redirect("/admin/login");
  req.uid = row.id;
  next();
}
const api = express.Router();
export default api;
api.use(
  (req, res, next) => {
    res.set({ "Cache-Control": "no-store", "X-Robots-Tag": "noindex" });
    if (
      req.method !== "GET" &&
      (req.headers.origin !== origin || req.headers["x-fr"] !== "1")
    )
      return res.sendStatus(403);
    next();
  },
  express.json({ limit: "150kb" }),
);
api.post("/enquiry", limit(6), async ({ body: b }, res) => {
  if (!b || b.website || Object.keys(errors(b)).length)
    return res.sendStatus(400);
  await query(
    "insert into enquiries(name,email,phone,service,message) values($1,$2,$3,$4,$5)",
    fields.map((k) => b[k].trim()),
  );
  res.json({ ok: true });
});
api.post("/login", limit(8), async (req, res) => {
  let { email, password } = z
    .object({ email: z.email().max(254), password: z.string().min(1).max(256) })
    .parse(req.body);
  const [a] = await query(
    "select * from admins where email=$1 and active and role='admin'",
    [email.toLowerCase()],
  );
  const dummy = await dummyHash;
  if (!(await argon.verify(a?.password_hash || dummy, password)) || !a)
    return res.sendStatus(401);
  const token = randomBytes(32).toString("hex");
  await query("delete from sessions where expires<=now() or token=$1", [
    hash(
      req.headers.cookie
        ?.split(/; */)
        .find((x) => x.startsWith(cookie + "="))
        ?.slice(cookie.length + 1) || "",
    ),
  ]);
  await query("insert into sessions values($1,$2,now()+interval '8 hours')", [
    hash(token),
    a.id,
  ]);
  res
    .cookie(cookie, token, {
      httpOnly: true,
      secure,
      sameSite: "strict",
      maxAge: 28800000,
    })
    .json({ ok: true });
});
api.use("/admin", guard);
api.post("/admin/logout", async (req, res) => {
  await query("delete from sessions where token=$1", [req.token]);
  res.clearCookie(cookie, { secure }).json({ ok: true });
});
api.get("/admin", async (req, res) =>
  res.json(
    (
      await query(
        "select (select count(*) from private_posts) as posts,(select count(*) from enquiries where status='new') as unread",
      )
    )[0],
  ),
);
for (const [path, sql] of Object.entries({
  seo: "select * from page_seo order by route",
  blogs:
    "select p.*,m.alt from private_posts p left join media m on p.cover=m.id order by p.updated_at desc",
  enquiries: "select * from enquiries order by submitted_at desc",
}))
  api.get("/admin/" + path, async (req, res) => res.json(await query(sql)));
const str = (n) =>
    z
      .string()
      .trim()
      .max(n)
      .refine((v) => !v.includes("\0")),
  id = z.number().int().positive().max(2147483647);
api.post("/admin/seo", async (req, res) => {
  const b = z
    .object({
      title: str(200).min(1),
      description: str(800).min(1),
      canonical: z
        .string()
        .refine((v) => !v || routes.some((r) => origin + r === v)),
      noindex: z.boolean(),
      og_title: str(200),
      og_description: str(800),
      image: z.number().int().min(0).max(13),
      route: z.enum(routes),
    })
    .parse(req.body);
  await query(
    "update page_seo set title=$1,description=$2,canonical=$3,noindex=$4,og_title=$5,og_description=$6,image=$7,updated_at=now() where route=$8",
    [
      b.title,
      b.description,
      b.canonical,
      b.noindex,
      b.og_title,
      b.og_description,
      b.image,
      b.route,
    ],
  );
  res.json({ ok: true });
});
api.post("/admin/enquiries", async (req, res) => {
  const b = z
    .object({ status: z.enum(["new", "read", "closed"]), id })
    .parse(req.body);
  if (
    !(
      await query("update enquiries set status=$1 where id=$2 returning id", [
        b.status,
        b.id,
      ])
    ).length
  )
    return res.sendStatus(404);
  res.json({ ok: true });
});
api.post("/admin/blogs", async (req, res) => {
  const b = z
    .object({
      title: str(200).min(1),
      slug: str(150).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
      excerpt: str(1000),
      body: str(50000).min(1),
      tags: str(300),
      status: z.enum(["draft", "review", "archived"]),
      cover: id.nullable(),
      id: id.optional(),
    })
    .parse(req.body);
  const args = [b.title, b.slug, b.excerpt, b.body, b.tags, b.status, b.cover];
  const [row] = b.id
    ? await query(
        "update private_posts set title=$1,slug=$2,excerpt=$3,body=$4,tags=$5,status=$6,cover=$7,updated_at=now() where id=$8 returning id",
        [...args, b.id],
      )
    : await query(
        "insert into private_posts(title,slug,excerpt,body,tags,status,cover,author) values($1,$2,$3,$4,$5,$6,$7,$8) returning id",
        [...args, req.uid],
      );
  if (!row) return res.sendStatus(404);
  res.json(row);
});
api.post("/admin/preview", (req, res) =>
  res.json({
    html: sanitize(marked.parse(str(50000).parse(req.body.body)), {
      allowedTags: [
        "p",
        "h2",
        "h3",
        "em",
        "strong",
        "ul",
        "ol",
        "li",
        "blockquote",
        "code",
        "pre",
        "br",
      ],
      allowedAttributes: {},
    }),
  }),
);
api.post(
  "/admin/media",
  express.raw({
    type: ["image/jpeg", "image/png", "image/webp"],
    limit: "5mb",
  }),
  async (req, res) => {
    const alt = str(250).min(1).parse(req.query.alt);
    let bytes;
    try {
      if (!Buffer.isBuffer(req.body)) throw Error();
      const s = sharp(req.body, { limitInputPixels: 20000000 });
      if (
        "image/" + (await s.metadata()).format !==
        req.headers["content-type"]
      )
        throw Error();
      bytes = await s
        .rotate()
        .resize({ width: 1600, withoutEnlargement: true })
        .webp()
        .toBuffer();
    } catch {
      return res.sendStatus(400);
    }
    res.json(
      (
        await query(
          "insert into media(filename,bytes,alt) values($1,$2,$3) returning id",
          [randomUUID() + ".webp", bytes, alt],
        )
      )[0],
    );
  },
);
api.get("/admin/media/:id", async (req, res) => {
  const [m] = await query("select bytes from media where id=$1", [
    id.parse(Number(req.params.id)),
  ]);
  if (!m) return res.sendStatus(404);
  res.type("image/webp").send(m.bytes);
});
