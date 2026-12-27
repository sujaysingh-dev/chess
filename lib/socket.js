import { io } from "socket.io-client";

// Same origin as the page, so no server URL or CORS setup is needed.
// Set NEXT_PUBLIC_SOCKET_URL when the game server runs on a different host.
const socket = io(process.env.NEXT_PUBLIC_SOCKET_URL || undefined, { transports: ["websocket", "polling"] });

export default socket;
