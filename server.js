import express from "express";
import helmet from "helmet";
import compression from "compression";
import fs from "node:fs";
import { ZodError } from "zod";
import { query } from "./db.js";
import api, { origin, guard } from "./api.js";
import { routes, brand, names, services, ids } from "./shared.js";
const app = express(),
  env = process.env,
  prod = process.argv.includes("production") || env.NODE_ENV === "production";
if (
  prod &&
  !origin.startsWith("https:") &&
  !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
)
  throw Error("HTTPS required");
if (env.TRUST_PROXY === "loopback") app.set("trust proxy", "loopback");
app.enable("case sensitive routing");
app.enable("strict routing");
app.disable("x-powered-by");
const expectedHost = new URL(origin).host;
app.use((req, res, next) => {
  if (req.headers.host?.toLowerCase() !== expectedHost)
    return res.sendStatus(400);
  next();
});
app.use(
  helmet({
    contentSecurityPolicy: prod
      ? {
          directives: {
            frameAncestors: ["'none'"],
            objectSrc: ["'none'"],
            baseUri: ["'none'"],
            formAction: ["'self'"],
            upgradeInsecureRequests: origin.startsWith("https") ? [] : null,
          },
        }
      : false,
  }),
  compression(),
);
app.use("/api", api, (_, res) => res.sendStatus(404));
app.get("/robots.txt", (_, res) =>
  res
    .type("text")
    .send(
      "User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nSitemap: " +
        origin +
        "/sitemap.xml",
    ),
);
app.get("/sitemap.xml", async (_, res) => {
  const pages = await query(
    "select route from page_seo where not noindex and (canonical='' or canonical=$1||route)",
    [origin],
  );
  res
    .type("xml")
    .send(
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
        pages
          .map((p) => "<url><loc>" + origin + p.route + "</loc></url>")
          .join("") +
        "</urlset>",
    );
});
const vite = prod
  ? null
  : await (
      await import("vite")
    ).createServer({
      server: {
        middlewareMode: true,
        fs: {
          deny: [
            ".env",
            ".env.*",
            "*.{crt,pem}",
            "**/.git/**",
            "**/.local*/**",
            "**/qa-output/**",
            "**/*.{sql,dump,bak,key,pfx,p12,log}",
            "**/{server,api,db,qa}.js",
            "**/*.mjs",
          ],
        },
      },
      appType: "custom",
    });
app.get("/index.html", (_, res) => res.redirect(301, "/"));
if (prod)
  app.get(
    /^\/(?:img\/(?:logo[1-4]|\d+-\d+)\.webp|assets\/[\w.-]+\.(?:css|js|woff2?))$/,
    express.static("dist/client", {
      index: false,
      redirect: false,
      maxAge: "1h",
      setHeaders(res, path) {
        if (path.endsWith(".html")) res.set("X-Robots-Tag", "noindex");
      },
    }),
  );
else app.use(vite.middlewares);
const esc = (x) =>
  String(x)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
const json = (x) => JSON.stringify(x).replaceAll("<", "\\u003c");
app.get(
  ["/admin", "/admin/seo", "/admin/blogs", "/admin/enquiries"],
  guard,
  (req, res, next) => next(),
);
app.get(
  [
    ...routes,
    "/admin/login",
    "/admin",
    "/admin/seo",
    "/admin/blogs",
    "/admin/enquiries",
  ],
  async (req, res) => {
    const path = req.path,
      i = routes.indexOf(path),
      admin = i < 0;
    if (admin)
      res.set({
        "X-Robots-Tag": "noindex, nofollow",
        "Cache-Control": "no-store",
      });
    const props = {
      path,
      service: ids.includes(req.query.service) ? req.query.service : "",
      contact: {
        ADDRESS: "Golra Mor, Rawalpindi, Pakistan",
        ...Object.fromEntries(
          ["PHONE", "EMAIL", "HOURS", "MAP_URL"].map((k) => [k, env[k] || ""]),
        ),
      },
    };
    const template = prod
      ? fs.readFileSync("dist/client/index.html", "utf8")
      : await vite.transformIndexHtml(
          path,
          fs.readFileSync("index.html", "utf8"),
        );
    let head =
      '<title>Private administration</title><meta name="robots" content="noindex,nofollow">';
    if (!admin) {
      const [p] = await query("select * from page_seo where route=$1", [path]);
      const url = p.canonical || origin + path,
        img = origin + "/img/" + p.image + "-800.webp";
      let graph = [
        {
          "@type": "Organization",
          name: brand,
          url: origin,
          address: {
            "@type": "PostalAddress",
            addressLocality: "Golra Mor, Rawalpindi",
            addressCountry: "PK",
          },
          areaServed: { "@type": "City", name: "Islamabad" },
          logo: origin + "/img/logo4.webp",
        },
        { "@type": "WebSite", name: brand, url: origin },
      ];
      if (i)
        graph.push({
          "@type": "BreadcrumbList",
          itemListElement: [0, i].map((k, j) => ({
            "@type": "ListItem",
            position: j + 1,
            name: names[k],
            item: origin + routes[k],
          })),
        });
      if (i === 2)
        graph.push(
          ...services.map((s, j) => ({
            "@type": "Service",
            name: s[0],
            description: s[2],
            url: url + "#" + ids[j],
            provider: { "@type": "Organization", name: brand },
          })),
        );
      head =
        "<title>" +
        esc(p.title) +
        '</title><link rel="canonical" href="' +
        esc(url) +
        '">' +
        Object.entries({
          description: p.description,
          robots: p.noindex ? "noindex,follow" : "index,follow",
          "og:title": p.og_title || p.title,
          "og:description": p.og_description || p.description,
          "og:url": url,
          "og:image": img,
          "og:type": "website",
          "twitter:card": "summary_large_image",
        })
          .map(
            ([k, v]) =>
              "<meta " +
              (k.startsWith("og:") ? "property" : "name") +
              '="' +
              k +
              '" content="' +
              esc(v) +
              '">',
          )
          .join("") +
        '<script type="application/ld+json">' +
        json({ "@context": "https://schema.org", "@graph": graph }) +
        "</script>";
    }
    const html = admin
      ? ""
      : (prod
          ? await import("./dist/server/render.js")
          : await vite.ssrLoadModule("/render.jsx")
        ).render(props);
    res.send(
      template
        .replace(
          "<!--head-->",
          () =>
            head +
            '<script id="data" type="application/json">' +
            json(props) +
            "</script>",
        )
        .replace("<!--app-->", () => html),
    );
  },
);
app.use((req, res) =>
  routes.slice(1).includes(req.path.slice(0, -1)) && req.path.endsWith("/")
    ? res.redirect(301, req.path.slice(0, -1))
    : res.status(404).send('<h1>Page not found</h1><a href="/">Home</a>'),
);
app.use((e, req, res, next) => {
  if (
    e instanceof ZodError ||
    e.status === 400 ||
    e.code === "23505" ||
    e.code === "23503"
  )
    return res
      .status(400)
      .json({ error: "Check your fields and unique slug." });
  console.error(e.name, e.code || e.status);
  res.sendStatus(e.status === 413 ? 413 : 500);
});
export const server = app.listen(Number(env.PORT || 3000), "127.0.0.1", () =>
  console.log("FR ready", origin),
);
