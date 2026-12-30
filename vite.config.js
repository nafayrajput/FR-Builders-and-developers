import { existsSync } from "node:fs";

if (process.env.NODE_ENV === "production") {
  const present = existsSync(new URL("./startup.cjs", import.meta.url));
  console.log("FR build: startup.cjs at project root:", present);
}

export default {
  // Browser configuration is supplied explicitly by server.js.
  envPrefix: [],
};
