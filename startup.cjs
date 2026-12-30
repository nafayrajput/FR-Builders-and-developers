process.env.NODE_ENV = "production";

async function start() {
  const { ready } = await import("./server.js");
  return ready;
}

module.exports = start().catch((error) => {
  console.error("FR startup failed", error.name, error.code || "initialization");
  process.exit(1);
});
