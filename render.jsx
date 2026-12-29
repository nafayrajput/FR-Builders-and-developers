import React from "react";
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router";
import Site from "./Site.jsx";
export const render = (p) =>
  renderToString(
    <StaticRouter location={p.path}>
      <Site {...p} />
    </StaticRouter>,
  );
