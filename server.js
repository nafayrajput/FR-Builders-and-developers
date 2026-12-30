// Hostinger may require server.js directly without setting NODE_ENV.
const development =
  process.env.npm_lifecycle_event === "dev" || process.argv[2] === "dev";
if (!development) process.env.NODE_ENV = "production";

export const ready = import("./app-server.js").then(({ prod, listen }) => {
  if (prod) {
    console.log("FR production entry: server.js");
    return listen(null);
  }
  return import("./dev-server.js")
    .then(({ createViteServer }) => createViteServer())
    .then((vite) => {
      const server = listen(vite);
      server.once("close", () => vite.close());
      return server;
    });
});
