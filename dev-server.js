export async function createViteServer() {
  return await (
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
          "**/{server,app-server,api,db,qa}.js",
          "**/*.{mjs,cjs}",
        ],
      },
    },
    appType: "custom",
  });
}
