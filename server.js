/* eslint-disable @typescript-eslint/no-require-imports -- cPanel loads the startup file as CommonJS. */
const { createServer } = require("node:http");
const next = require("next");

process.env.NODE_ENV = "production";
const port = Number(process.env.PORT || 3000);
const app = next({ dev: false, port, dir: __dirname });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const server = createServer((request, response) => {
    handle(request, response).catch(() => {
      console.error("Mission Noir request failed.");
      if (!response.headersSent) response.statusCode = 500;
      response.end();
    });
  });
  server.on("error", error => {
    console.error("Mission Noir could not start:", error.code);
    process.exitCode = 1;
  });
  server.listen(port);
}).catch(error => {
  console.error("Mission Noir could not prepare the production build:", error.message);
  process.exitCode = 1;
});
