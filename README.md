# FR Builders & Developers

React 19, React Router, Vite, Express 5 and PostgreSQL. Express renders the public HTML for /, /about-us, /services and /contact-us. Each navigation requests fresh metadata. The client hydrates the interactive controls. The admin loads separately.

## Local development

Use Node 24 LTS or a compatible newer Node with npm. Tested with Node 25 on Windows x64. From the workspace run

```powershell
npm ci
npm run local
```

Local mode starts the bundled PostgreSQL 16 instance on loopback port 55941, creates a random database password in .env on first use, applies migrations and serves http://localhost:3000. Keep that terminal open. Reuse the existing .env and .local-db together. Do not run a second copy. This workspace has already been initialized. Use the exact host in SITE_URL because writes check Origin. Development servers must stay private.

Create your first real administrator in a second terminal with the database running

```powershell
npm run admin
```

Enter the email and a unique password of at least 16 characters twice at the masked password prompts. There are no default credentials. Use /admin/login. To revoke access set active=false on the relevant admins record and remove its sessions in a transaction. Create a new named account for each operator. Sessions expire after eight hours.

## Existing PostgreSQL and production

1. Install with npm ci. Use a dedicated PostgreSQL database and role. Set DATABASE_URL and SITE_URL through a secret manager or a protected .env using .env.example as the field list. Use verified TLS for a remote database. SITE_URL must be the exact HTTPS origin with no path. PORT defaults to 3000.
2. Back up existing data. Run npm run migrate with a migration role. The transaction in db.js records version 1 from 001.sql and seeds four SEO rows once. Runtime needs access to tables and sequences, no DDL. Tables cover admins, sessions, page_seo, private_posts, media and enquiries.
3. Run npm run admin once for initial access. For development against that database use npm run dev only with nonproduction data.
4. Run npm run lint, npm run build and npm test. The production command is npm start. Run under a process supervisor with NODE_ENV=production. Keep server source, 001.sql, dist/client and dist/server together. Never expose the workspace as a static directory.
5. Terminate TLS at a reverse proxy on the same machine forwarding to 127.0.0.1 on PORT. Redirect HTTP to HTTPS and enforce the configured hostname. Have the proxy overwrite forwarded client headers and set TRUST_PROXY=loopback only with this setup. Allow 5 MB image uploads. Avoid caching HTML, API and admin responses. Rate limits use memory in one process. Use shared limits at the proxy before scaling out. Check login, cookies, sitemap, robots and form storage on the final host before launch.

## Admin guide

- Dashboard shows new enquiries and private post counts. Enquiries lets an operator read a submission and change its status to read or closed. Success means the database committed the record. No outbound mail is enabled.
- Page SEO controls titles, descriptions, social preview images, indexability and canonical overrides. Leave canonical blank for the page URL. Overrides must match one of the four absolute public URLs. Check view source after saving. The sitemap omits noindex and alternate canonical pages.
- Private posts support search, filters, Markdown preview and draft, review and archived states. Use a unique lowercase hyphenated slug. Enter a cover description before selecting an image. Files are decoded and re-encoded as WebP in PostgreSQL and fetched only through the authenticated media endpoint. No state publishes a post. Private posts have no direct search ranking benefit.
- Sign out after use. Set access, backup and retention policies before accepting personal information. Limit access to authorized staff. Review closed enquiries, expired sessions, unreferenced media and backup expiry regularly. Approve a deletion schedule and privacy wording with management before launch.

## Testing and assets

npm test requires the production build, Edge on Windows or Playwright Chromium elsewhere, and free ports 3910 and 55942. It creates a fresh isolated .local-test-* cluster with synthetic test records. These ignored directories remain after testing. Screenshots in qa-output use page indices 0 Home, 1 About, 2 Services and 3 Contact, followed by viewport width. Admin screenshots use synthetic records only. The suite checks every specified width plus 1180 × 820, axe at desktop, reduced motion, keyboard interaction, submission, access control, media, sessions, rate limits, admin editing and SSR output. Local timing diagnostics are not field performance scores.

See ASSETS.md and photos.js for image usage. Bundled images are ready to serve. prepare.mjs and assets.mjs are one-time import utilities and are not needed to run the project. Keep original files outside the public directory.

## Before launch

- Supply properly licensed Monument Extended Regular and UltraBold WOFF2 files. Add @font-face declarations with family Monument Extended for weights 400 and 800 in style.css. The display token already names this family first. Recheck wrapping after installation. Supply an approved standalone favicon to replace the empty icon in index.html.
- Confirm property scope, service offerings, process, values, mission and vision. Only populate approved.js with cleared public material. Supply contact values through PHONE, ADDRESS, EMAIL, HOURS and an HTTPS MAP_URL. Restart after configuration. No fabricated contact details, projects, people, endorsements or partners are shown.
- Verify the domain and privacy requirements. Confirm the recipient inbox and provider before adding email notification delivery. No public deployment has been performed.

## Local security

npm run local builds the site and runs the production server on loopback. Restart and rebuild after source changes. Use npm run dev only for private development with PostgreSQL already running. Keep the proxy Host header consistent with SITE_URL. Use HTTPS for public deployments.

Keep database credentials and API keys in server environment variables. Never put secrets in public files, contact settings, client code or URLs. The local database uses the embedded PostgreSQL administrator. Use a separate least-privilege application role and separate migration credentials when deploying.
