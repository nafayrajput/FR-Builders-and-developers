// Hostinger requires this entry synchronously. Keep async modules behind import().
export const ready = import("./app-server.js").then(({ server }) => server);
