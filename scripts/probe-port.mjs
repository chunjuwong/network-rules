import { createServer } from "node:net";
import { createSocket } from "node:dgram";
import { once } from "node:events";

// Windows may reserve a port for TCP but allow UDP on it, or vice versa.
export async function freePort(exclude = []) {
  const host = "127.0.0.1";
  for (let attempt = 0; attempt < 16; attempt++) {
    const tcp = createServer(),
      udp = createSocket("udp4");
    let bound = false;
    try {
      tcp.listen(0, host);
      await once(tcp, "listening");
      const port = tcp.address().port;
      if (exclude.includes(port)) continue;
      udp.bind(port, host);
      await once(udp, "listening");
      bound = true;
      return port;
    } catch (error) {
      if (!["EADDRINUSE", "EACCES"].includes(error.code)) throw error;
    } finally {
      if (tcp.listening) await new Promise((resolve) => tcp.close(resolve));
      if (bound) await new Promise((resolve) => udp.close(resolve));
    }
  }
  throw Error("No shared TCP and UDP loopback port");
}
