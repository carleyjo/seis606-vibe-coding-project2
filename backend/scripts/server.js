import { createTravelBuddyServer } from "../src/api/http-server.js";
import { createServerAuthStore } from "../src/storage/server-auth-store.js";

const authStore = await createServerAuthStore();
const server = createTravelBuddyServer(authStore);
const port = Number(process.env.PORT) || 8000;
const host = process.env.HOST || "127.0.0.1";

server.listen(port, host, () => {
  console.log(`Travel Buddy running at http://localhost:${port}`);
});
