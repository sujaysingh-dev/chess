import { createServer } from "node:http";
import next from "next";
import { Server } from "socket.io";
import { registerGameSockets } from "./server/sockets/gameSocket.js";

const dev = !process.argv.includes("--prod");
const port = Number(process.env.PORT || 3000);
const app = next({ dev });
const handle = app.getRequestHandler();

await app.prepare(); // also loads .env files

const server = createServer((req, res) => handle(req, res));
// destroyUpgrade: false leaves Next.js hot reload connections alone.
const io = new Server(server, {
  destroyUpgrade: false,
  cors: { origin: process.env.CLIENT_ORIGIN?.split(",") || false },
});
registerGameSockets(io, new Map(), Number(process.env.INITIAL_TIME_MS || 300000));

server.listen(port, () => console.log(`Sujay Chess running at http://localhost:${port}`));
