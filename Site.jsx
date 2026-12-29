import { partners, projects, testimonials, team } from "./approved.js";
import React, { useState, useRef, useEffect } from "react";
import { Routes, Route } from "react-router";
import copy from "./copy.js";
import photos from "./photos.js";
import {
  brand,
  names,
  routes,
  services,
  ids,
  fields,
  options,
  errors,
} from "./shared.js";
const [home, about, work, contact] = copy;
const links = services.map(([name], i) => (
  <a key={name} href={"/services#" + ids[i]}>
    {name}
  </a>
));
const arrow = (
  <svg
    aria-hidden="true"
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
  >
    <path d="M4 20 20 4M5 4h15v15" />
  </svg>
);
function CTA({ href = "/contact-us", children }) {
  return (
    <a className="cta" href={href}>
      {children}
      {arrow}
    </a>
  );
}
function Logo({ n }) {
  return (
    <a href="/">
      <img
        className="logo"
        src={"/img/logo" + n + ".webp"}
        alt={brand}
        width="492"
        height="122"
      />
    </a>
  );
}
function Photo({ n, priority = false, small = false }) {
  const { width, height, widths, alt } = photos[n];
  return (
    <img
      className="photo"
      width={width}
      height={height}
      alt={alt}
      src={"/img/" + n + "-800.webp"}
      srcSet={widths
        .map((w) => "/img/" + n + "-" + w + ".webp " + w + "w")
        .join(",")}
      sizes={small ? "(max-width: 760px) 90vw, 43vw" : "90vw"}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
    />
  );
}
function Header({ path }) {
  const [menu, M] = useState(false),
    [drop, D] = useState(false),
    toggle = useRef(),
    sub = useRef();
  return (
    <header
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          if (drop) {
            D(false);
            sub.current.focus();
          } else {
            M(false);
            toggle.current.focus();
          }
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          M(false);
          D(false);
        }
      }}
    >
      <div className="wrap bar">
        <Logo n={1} />
        <button
          className="toggle"
          ref={toggle}
          aria-label={menu ? "Close Menu" : "Open Menu"}
          aria-expanded={menu}
          onClick={() => {
            M(!menu);
            D(false);
          }}
        >
          {menu ? "×" : "☰"}
        </button>
        <nav aria-label="Main" className={menu ? "open" : ""}>
          {routes.map((r, i) => (
            <div key={r}>
              <a aria-current={r === path ? "page" : undefined} href={r}>
                {names[i]}
              </a>
              {i === 2 && (
                <>
                  <button
                    ref={sub}
                    aria-expanded={drop}
                    aria-label="Service links"
                    onClick={() => D(!drop)}
                  >
                    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                      <path d="m2 4 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" />
                    </svg>
                  </button>
                  {drop && (
                    <div
                      className="drop"
                      onClick={() => {
                        D(false);
                        M(false);
                      }}
                    >
                      {links}
                    </div>
                  )}
                </>
              )}
            </div>
          ))}
        </nav>
        <CTA>Get in Touch</CTA>
      </div>
    </header>
  );
}
function Gallery() {
  const [i, I] = useState(0),
    x = useRef();
  const move = (d) => I((i + d + 3) % 3);
  return (
    <div
      className="gallery"
      role="region"
      aria-label="Construction gallery"
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") move(1);
        if (e.key === "ArrowLeft") move(-1);
      }}
      onTouchStart={(e) => (x.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        let d = x.current - e.changedTouches[0].clientX;
        if (Math.abs(d) > 50) move(Math.sign(d));
      }}
    >
      <Photo key={i} n={i} priority />
      <div className="controls">
        <button aria-label="Previous slide" onClick={() => move(-1)}>
          ←
        </button>
        <span aria-live="polite">0{i + 1} / 03</span>
        <button aria-label="Next slide" onClick={() => move(1)}>
          →
        </button>
      </div>
    </div>
  );
}
function Banner({ data }) {
  return (
    <aside>
      <div className="wrap bar">
        <div>
          <h2>{data[0]}</h2>
          <p>{data[1]}</p>
        </div>
        <CTA>{data[2]}</CTA>
      </div>
    </aside>
  );
}
function Grid({ data, step = false }) {
  const a = data.length % 2;
  return (
    <>
      {!a && <small>{data[0]}</small>}
      <h2>{data[1 - a]}</h2>
      <div className="grid">
        {data.slice(2 - a).map((t, i, b) =>
          i % 2 ? null : (
            <article key={t}>
              {step && <b>0{1 + i / 2}</b>}
              <h3>{t}</h3>
              <p>{b[i + 1]}</p>
            </article>
          ),
        )}
      </div>
    </>
  );
}
function FAQ() {
  const [open, O] = useState(2),
    f = home[5];
  return (
    <section className="wrap split">
      <Photo n={8} small />
      <div>
        <small>{f[0]}</small>
        <h2>{f[1]}</h2>
        {[2, 4, 6].map((j) => (
          <div className="faq" key={j}>
            <h3>
              <button
                aria-expanded={open === j}
                aria-controls={"a" + j}
                onClick={() => O(open === j ? 0 : j)}
              >
                {f[j]}
                <span>{open === j ? "−" : "+"}</span>
              </button>
            </h3>
            <div aria-hidden={open !== j} id={"a" + j}>
              <div>
                <p>{f[j + 1]}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function ApprovedGallery({ items, title }) {
  if (!items.length) return null;
  return (
    <section className="wrap">
      {title && <h2>{title}</h2>}
      <div className="grid">
        {items.map((x) => (
          <article key={x.name}>
            {x.src && (
              <img
                src={x.src}
                alt={title ? "" : x.name}
                width={x.width}
                height={x.height}
                loading="lazy"
              />
            )}
            {x.quote && <blockquote>{x.quote}</blockquote>}
            {title && (
              <>
                <h3>{x.name}</h3>
                <p>{x.role || x.category || x.type}</p>
                {x.bio && <p>{x.bio}</p>}
              </>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
function Home() {
  return (
    <>
      <div className="hero">
        <div className="wrap">
          <div className="intro">
            <h1>
              Construction
              <br /> and Design in
              <br /> <em>the Twin Cities</em>
            </h1>
            <div>
              <p>{home[1][1]}</p>
              <CTA>{home[1][2]}</CTA>
            </div>
          </div>
          <Gallery />
        </div>
      </div>
      <ApprovedGallery items={partners} />
      <section className="wrap">
        <small>{home[3][0]}</small>
        <h2>{home[3][1]}</h2>
        {services.map((s, i) => (
          <a
            title={home[3].at(-1)}
            className="service"
            key={s[0]}
            href={"/services#" + ids[i]}
          >
            <span className="service-preview">
              <Photo n={3 + i} small />
            </span>
            <h3>{s[0]}</h3>
            <p>{home[3][3 + 2 * i]}</p>
            {arrow}
          </a>
        ))}
        <div className="grid numbers">
          {[0, 2, 4].map((i) => (
            <article key={i}>
              <b>{home[4][i]}</b>
              {home[4][i + 1]}
            </article>
          ))}
        </div>
      </section>
      <FAQ />
      <section className="process">
        <Photo n={9} />
        <div className="wrap">
          <Grid data={home[6].slice(0, -1)} step />
          <CTA href="/about-us#approach">Learn More</CTA>
        </div>
      </section>
      <section className="wrap">
        <Grid data={home[7].slice(1)} />
      </section>
      <ApprovedGallery items={projects} title={home[8][1]} />
      <ApprovedGallery items={testimonials} title={home[10][1]} />
      <Banner data={home[9]} />
    </>
  );
}
function About() {
  return (
    <>
      {[2, 3, 4, 5, 6, 8].map((j) => {
        const d = about[j];
        return (
          <section
            className={"wrap " + ([2, 6].includes(j) ? "split" : "")}
            key={j}
            id={j === 5 ? "approach" : undefined}
            tabIndex={-1}
          >
            {[2, 6].includes(j) ? (
              <>
                <Photo small n={j === 2 ? 11 : 12} />
                <div>
                  <small>{d[0]}</small>
                  <h2>{d[1]}</h2>
                  <p>{d[2]}</p>
                  {d[3] && <CTA href="/services">{d[3]}</CTA>}
                </div>
              </>
            ) : (
              <Grid data={d} step={j === 5} />
            )}
          </section>
        );
      })}
      <ApprovedGallery items={team} title={about[7][1]} />
      <Banner data={about[9]} />
    </>
  );
}
function Services() {
  return (
    <>
      <section className="wrap">
        <h2>{work[1][3]}</h2>
        <p>{work[1][4]}</p>
      </section>
      {services.map((s, i) => (
        <section
          tabIndex={-1}
          className="wrap split detail"
          key={s[0]}
          id={ids[i]}
        >
          <div>
            <Photo small n={3 + i} />
            <p>{s[2]}</p>
          </div>
          <div>
            <h2>{s[0]}</h2>
            <h3>{s[1]}</h3>
            <p>{s[3]}</p>
            {[4, s.length - 5].map((k) => (
              <React.Fragment key={k}>
                <h3>{s[k]}</h3>
                <ul>
                  {s.slice(k + 1, k === 4 ? s.length - 5 : -1).map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </React.Fragment>
            ))}
            <CTA href={"/contact-us?service=" + ids[i] + "#enquiry"}>
              {s.at(-1)}
            </CTA>
          </div>
        </section>
      ))}
      <Banner data={work[7]} />
    </>
  );
}
function Details({ c }) {
  return (
    <>
      {c.PHONE && <a href={"tel:" + c.PHONE}>{c.PHONE}</a>}
      {c.EMAIL && <a href={"mailto:" + c.EMAIL}>{c.EMAIL}</a>}
      <p>
        {contact[2][5]}
        <br />
        {c.ADDRESS}
      </p>
      {c.HOURS && (
        <p>
          Office Hours
          <br />
          {c.HOURS}
        </p>
      )}
      {c.MAP_URL.startsWith("https://") && (
        <a href={c.MAP_URL}>{contact[5][0]}</a>
      )}
    </>
  );
}
function Contact({ service, contact: c }) {
  const t = contact[3],
    [err, E] = useState({}),
    [msg, S] = useState("");
  async function send(e) {
    e.preventDefault();
    const form = e.currentTarget,
      b = Object.fromEntries(new FormData(form)),
      bad = errors(b);
    E(bad);
    S("");
    if (Object.keys(bad).length)
      return form.elements[Object.keys(bad)[0]].focus();
    S("Sending…");
    try {
      const res = await fetch("/api/enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-FR": "1" },
        body: JSON.stringify(b),
      });
      if (!res.ok) throw Error();
      form.reset();
      S(t[14]);
    } catch {
      S(t[15]);
    }
  }
  return (
    <section className="wrap split contact">
      <div>
        <small>{contact[2][0]}</small>
        <h2>{contact[2][1]}</h2>
        <p>{contact[2][2]}</p>
        <Details c={c} />
        <CTA href={c.PHONE ? "tel:" + c.PHONE : "#enquiry"}>
          {c.PHONE ? contact[6][2] : "Get in Touch"}
        </CTA>
      </div>
      <form id="enquiry" tabIndex={-1} onSubmit={send} noValidate>
        <h2>{t[0]}</h2>
        <p>{t[1]}</p>
        <input hidden name="website" autoComplete="off" />
        {fields.map((k, i) => {
          const j = [2, 4, 6, 8, 11][i],
            props = {
              name: k,
              placeholder: t[j + 1],
              required: true,
              "aria-invalid": !!err[k],
              "aria-describedby": k + "error",
            };
          return (
            <label key={k}>
              {t[j]}
              {i === 3 ? (
                <select {...props} defaultValue={service}>
                  <option value="">{t[9]}</option>
                  {options.map((v, n) => (
                    <option key={v} value={v}>
                      {t[10].split(", ")[n]}
                    </option>
                  ))}
                </select>
              ) : i === 4 ? (
                <textarea {...props} rows={5} />
              ) : (
                <input {...props} type={["text", "email", "tel"][i]} />
              )}
              <span id={k + "error"}>{err[k]}</span>
            </label>
          );
        })}
        <p>
          By submitting, you agree that we may store your details and contact
          you about this enquiry.
        </p>
        <button disabled={msg === "Sending…"} className="cta">
          {t[13]}
          {arrow}
        </button>
        <p role="status">{msg}</p>
      </form>
    </section>
  );
}
export default function Site(p) {
  const i = routes.indexOf(p.path),
    d = copy[i][1];
  useEffect(() => {
    if (location.hash) document.getElementById(location.hash.slice(1))?.focus();
    if (!window.IntersectionObserver) return;
    const io = new IntersectionObserver((entries) =>
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("in");
          io.unobserve(e.target);
        }
      }),
    );
    document.querySelectorAll("section").forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, []);
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Header path={p.path} />
      <main id="main" tabIndex={-1}>
        {i > 0 && (
          <div className="inner">
            <div className="wrap split">
              <div>
                <nav aria-label="Breadcrumb">
                  <a href="/">Home</a> / {names[i]}
                </nav>
                <h1>{d[0]}</h1>
                <p>{d[1]}</p>
              </div>
              <Photo n={[0, 10, 1, 13][i]} priority small />
            </div>
          </div>
        )}
        <Routes>
          {[Home, About, Services, Contact].map((Page, j) => (
            <Route key={j} path={routes[j]} element={<Page {...p} />} />
          ))}
        </Routes>
      </main>
      <footer>
        <div className="wrap">
          <div className="grid">
            <div>
              <Logo n={3} />
              <p>
                {brand} brings 12 years of construction, renovation, interior
                and exterior design experience to projects across Islamabad
                and Rawalpindi, Pakistan.
              </p>
            </div>
            <div>
              <h3>Company</h3>
              {routes.map((r, j) => (
                <a key={r} href={r}>
                  {names[j]}
                </a>
              ))}
            </div>
            <div>
              <h3>Services</h3>
              {links}
            </div>
            <div>
              <h3>Get in Touch</h3>
              <Details c={p.contact} />
              <a href="/contact-us">Discuss Your Project ↗</a>
            </div>
          </div>
          © {new Date().getFullYear()} {brand}. All rights reserved.
        </div>
      </footer>
    </>
  );
}
