import React from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import Site from "./Site.jsx";
import "@fontsource/poppins/latin-400.css";
import "@fontsource/poppins/latin-500.css";
const p = JSON.parse(document.querySelector("#data").textContent),
  root = document.querySelector("#root");
if (p.path.startsWith("/admin"))
  import("./Admin.jsx").then(({ default: Admin }) =>
    createRoot(root).render(<Admin path={p.path} />),
  );
else
  hydrateRoot(
    root,
    <BrowserRouter>
      <Site {...p} />
    </BrowserRouter>,
  );
