import React, { useState, useEffect } from "react";
import photos from "./photos.js";
import { brand } from "./shared.js";
async function call(path, b) {
  const r = await fetch(
    "/api/" + path,
    b
      ? {
          method: "POST",
          headers: {
            "X-FR": "1",
            "Content-Type": b instanceof File ? b.type : "application/json",
          },
          body: b instanceof File ? b : JSON.stringify(b),
        }
      : {},
  );
  if (!r.ok) {
    if (r.status === 401 && path !== "login") location.assign("/admin/login");
    throw Error(
      r.status === 429
        ? "Too many attempts. Try later."
        : r.status === 401
          ? "Invalid credentials."
          : r.status === 400
            ? "Check all fields, image type, canonical URL and slug uniqueness."
            : "Could not complete request.",
    );
  }
  return r.json();
}
const empty = {
  title: "",
  slug: "",
  body: "",
  tags: "",
  excerpt: "",
  status: "draft",
  cover: null,
};
const statuses = ["draft", "review", "archived"];
export default function Admin({ path }) {
  const [data, set] = useState(),
    [item, edit] = useState(),
    [msg, M] = useState(""),
    [busy, B] = useState(false),
    [q, Q] = useState(""),
    [filter, F] = useState(""),
    [preview, P] = useState("");
  const type = path.split("/")[2],
    login = type === "login",
    url = path.slice(1);
  const matches =
    type === "blogs" && data
      ? data.filter(
          (x) =>
            (!filter || x.status === filter) &&
            [x.title, x.tags, x.slug]
              .join(" ")
              .toLowerCase()
              .includes(q.toLowerCase()),
        )
      : [];
  async function run(task) {
    M("");
    B(true);
    try {
      await task();
    } catch (e) {
      M(e.message);
    } finally {
      B(false);
    }
  }
  const refresh = async () => set(await call(url));
  useEffect(() => {
    if (!login) run(refresh);
  }, []);
  function select(x) {
    P("");
    M("");
    edit(x);
  }
  function field(key, label, kind = "text", required = false) {
    const props = {
      required,
      value: item?.[key] ?? "",
      onChange: (e) => {
        P("");
        edit({ ...item, [key]: e.target.value });
      },
    };
    return (
      <label>
        {label}
        {kind === "textarea" ? (
          <textarea {...props} rows={key === "body" ? 12 : 3} />
        ) : (
          <input {...props} type={kind} name={key} />
        )}
      </label>
    );
  }
  function save(e) {
    e.preventDefault();
    run(async () => {
      if (login) {
        await call("login", item);
        location.assign("/admin");
        return;
      }
      await call(url, item);
      select(null);
      await refresh();
      M("Saved.");
    });
  }
  const notice = <p role="status">{busy ? "Working…" : msg}</p>;
  return (
    <main className="wrap admin">
      <img
        src={"/img/logo" + (login ? 4 : 2) + ".webp"}
        className="logo"
        alt={brand}
      />
      {login ? (
        <form onSubmit={save}>
          <h1>Admin sign in</h1>
          {field("email", "Email", "email", true)}
          {field("password", "Password", "password", true)}
          <button disabled={busy}>Sign in</button>
          {notice}
        </form>
      ) : (
        <>
          <h1>
            {{
              seo: "Page SEO",
              blogs: "Private posts",
              enquiries: "Enquiries",
            }[type] || "Dashboard"}
          </h1>
          <nav>
            {["", "/seo", "/blogs", "/enquiries"].map((x, i) => (
              <a key={x} href={"/admin" + x}>
                {["Dashboard", "Page SEO", "Private posts", "Enquiries"][i]}
              </a>
            ))}
            <button
              onClick={() =>
                run(async () => {
                  await call("admin/logout", {});
                  location.assign("/admin/login");
                })
              }
            >
              Sign out
            </button>
          </nav>
          {!item && notice}
          {data && !type && (
            <div className="panel">
              {data.unread} new enquiries · {data.posts} private posts
            </div>
          )}
          {data &&
            !item &&
            type === "seo" &&
            data.map((x) => (
              <div className="panel" key={x.route}>
                <h2>{x.title}</h2>
                <button onClick={() => select(x)}>Edit {x.route}</button>
              </div>
            ))}
          {data &&
            type === "enquiries" &&
            (!data.length
              ? "No enquiries yet."
              : data.map((x) => (
                  <article className="panel" key={x.id}>
                    <h2>{x.name}</h2>
                    {new Date(x.submitted_at).toLocaleString()} · {x.service}
                    <p>
                      {x.email} · {x.phone}
                    </p>
                    <p>{x.message}</p>
                    <label>
                      Status
                      <select
                        value={x.status}
                        disabled={busy}
                        onChange={(e) =>
                          run(async () => {
                            await call(url, {
                              id: x.id,
                              status: e.target.value,
                            });
                            await refresh();
                            M("Saved.");
                          })
                        }
                      >
                        {["new", "read", "closed"].map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    </label>
                  </article>
                )))}
          {data && !item && type === "blogs" && (
            <>
              <div className="tools">
                <button onClick={() => select(empty)}>New post</button>
                <label>
                  Search
                  <input value={q} onChange={(e) => Q(e.target.value)} />
                </label>
                <label>
                  Filter
                  <select value={filter} onChange={(e) => F(e.target.value)}>
                    <option value="">All</option>
                    {statuses.map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </label>
              </div>
              {!matches.length && <p>No matching posts.</p>}
              {matches.map((x) => (
                <article className="panel" key={x.id}>
                  <h2>{x.title}</h2>
                  <p>
                    {x.status} · {x.tags}
                  </p>
                  <button onClick={() => select(x)}>Edit post</button>
                </article>
              ))}
            </>
          )}
          {item && (
            <form onSubmit={save}>
              {type === "seo" ? (
                <>
                  <h2>{item.route}</h2>
                  {field(
                    "title",
                    "Title (" +
                      item.title.length +
                      " characters, aim for 50 to 60)",
                    "text",
                    true,
                  )}
                  {field(
                    "description",
                    "Description (" +
                      item.description.length +
                      " characters, aim for 150 to 160)",
                    "textarea",
                    true,
                  )}
                  {field(
                    "canonical",
                    "Canonical override (same site public URL)",
                    "url",
                  )}
                  <label>
                    Indexing
                    <select
                      value={String(item.noindex)}
                      onChange={(e) =>
                        edit({ ...item, noindex: e.target.value === "true" })
                      }
                    >
                      <option value="false">Index</option>
                      <option value="true">Noindex</option>
                    </select>
                  </label>
                  {field("og_title", "Social title")}
                  {field("og_description", "Social description", "textarea")}
                  <label>
                    Social image
                    <select
                      value={item.image}
                      onChange={(e) =>
                        edit({ ...item, image: Number(e.target.value) })
                      }
                    >
                      {photos.map((p, i) => (
                        <option key={i} value={i}>
                          {p.alt}
                        </option>
                      ))}
                    </select>
                  </label>
                  <img
                    src={"/img/" + item.image + "-480.webp"}
                    alt={photos[item.image].alt}
                  />
                </>
              ) : (
                <>
                  {field("title", "Title", "text", true)}
                  {field(
                    "slug",
                    "Private slug (lowercase letters, numbers and hyphens)",
                    "text",
                    true,
                  )}
                  {field("excerpt", "Excerpt", "textarea")}
                  {field("tags", "Tags")}
                  <label>
                    Internal status
                    <select
                      value={item.status}
                      onChange={(e) =>
                        edit({ ...item, status: e.target.value })
                      }
                    >
                      {statuses.map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </label>
                  {field("body", "Body (Markdown)", "textarea", true)}
                  <button
                    type="button"
                    onClick={() =>
                      run(async () =>
                        P(
                          (await call("admin/preview", { body: item.body }))
                            .html,
                        ),
                      )
                    }
                  >
                    Preview
                  </button>
                  <div dangerouslySetInnerHTML={{ __html: preview }} />
                  {field("alt", "Enter cover description before uploading")}
                  <label>
                    Private cover (JPEG, PNG or WebP up to 5 MB)
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      disabled={!item.alt || busy}
                      onChange={(e) => {
                        let file = e.target.files[0];
                        if (file)
                          run(async () => {
                            const r = await call(
                              "admin/media?alt=" + encodeURIComponent(item.alt),
                              file,
                            );
                            edit((old) => ({ ...old, cover: r.id }));
                          });
                      }}
                    />
                  </label>
                  {item.cover && (
                    <>
                      <img
                        src={"/api/admin/media/" + item.cover}
                        alt={item.alt || "Private cover"}
                      />
                      <button
                        type="button"
                        onClick={() => edit({ ...item, cover: null })}
                      >
                        Remove cover
                      </button>
                    </>
                  )}
                </>
              )}
              <div className="tools">
                <button disabled={busy}>Save</button>
                <button
                  disabled={busy}
                  type="button"
                  onClick={() => select(null)}
                >
                  Cancel
                </button>
              </div>
              {notice}
            </form>
          )}
        </>
      )}
    </main>
  );
}
