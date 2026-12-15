import { createServer } from "node:http";
import next from "next";

const hostname = "localhost";
const port = 3100;
const server = createServer((request, response) => {
  void app.getRequestHandler()(request, response);
});
const app = next({ dev: true, hostname, port, httpServer: server });
await app.prepare();
server.listen(port, hostname);
