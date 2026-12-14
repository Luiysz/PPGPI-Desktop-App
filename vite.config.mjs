import os from "node:os";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Shows the address to open on a phone (same Wi-Fi) right in the terminal.
function hostBanner() {
  return {
    name: "host-banner",
    apply: "serve",
    configureServer(server) {
      server.httpServer?.once("listening", () => {
        const port = server.config.server.port;
        const lanIps = [];
        for (const list of Object.values(os.networkInterfaces())) {
          for (const net of list ?? []) {
            if (net.family === "IPv4" && !net.internal) lanIps.push(net.address);
          }
        }
        const lines = [
          "",
          "  Database PPGPI Imanuel Danaweria - mode web (dev)",
          `  Laptop ini   : http://localhost:${port}/`
        ];
        if (lanIps.length) {
          for (const ip of lanIps) lines.push(`  HP / Wi-Fi   : http://${ip}:${port}/`);
          lines.push("  Buka alamat HP di browser HP (Wi-Fi harus sama).");
        } else {
          lines.push("  HP / Wi-Fi   : (IP jaringan tidak ditemukan, sambungkan Wi-Fi dulu)");
        }
        lines.push("");
        console.log(lines.join("\n"));
      });
    }
  };
}

export default defineConfig({
  base: "./",
  plugins: [react(), hostBanner()],
  build: {
    outDir: "renderer",
    emptyOutDir: true
  },
  server: {
    host: true,
    port: 5173
  },
  preview: {
    host: true,
    port: 4173
  }
});
