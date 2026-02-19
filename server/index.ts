import express from "express";
import { serveStatic } from "./static";
import { createServer } from "http";
import { createProxyMiddleware } from "http-proxy-middleware";
import { spawn } from "child_process";
import path from "path";

const app = express();
const httpServer = createServer(app);

const PHP_PORT = process.env.PHP_PORT || "8080";

function startPhp(): Promise<void> {
  return new Promise((resolve, reject) => {
    const apiDir = path.resolve(import.meta.dirname, "..", "api");
    const phpProcess = spawn("php", [
      "-S", `127.0.0.1:${PHP_PORT}`,
      "-t", apiDir,
      path.join(apiDir, "index.php"),
    ], {
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env },
    });

    phpProcess.stdout.on("data", (data: Buffer) => {
      const msg = data.toString().trim();
      if (msg) console.log(`[php] ${msg}`);
    });

    phpProcess.stderr.on("data", (data: Buffer) => {
      const msg = data.toString().trim();
      if (msg) {
        console.log(`[php] ${msg}`);
        if (msg.includes("started")) {
          resolve();
        }
      }
    });

    phpProcess.on("error", (err) => {
      console.error("[php] Failed to start PHP:", err.message);
      reject(err);
    });

    phpProcess.on("exit", (code) => {
      console.error(`[php] PHP process exited with code ${code}`);
    });

    setTimeout(() => resolve(), 2000);

    process.on("exit", () => {
      phpProcess.kill();
    });
    process.on("SIGTERM", () => {
      phpProcess.kill();
      process.exit(0);
    });
    process.on("SIGINT", () => {
      phpProcess.kill();
      process.exit(0);
    });
  });
}

app.use(
  createProxyMiddleware({
    target: `http://127.0.0.1:${PHP_PORT}`,
    changeOrigin: true,
    pathFilter: "/api",
    on: {
      error: (err, _req, res) => {
        console.error("PHP proxy error:", err.message);
        if (res && "writeHead" in res) {
          (res as any).writeHead(502, { "Content-Type": "application/json" });
          (res as any).end(JSON.stringify({ message: "PHP backend unavailable" }));
        }
      },
    },
  })
);

export function log(message: string, source = "express") {
  const formattedTime = new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });
  console.log(`${formattedTime} [${source}] ${message}`);
}

(async () => {
  log("Starting PHP backend...");
  await startPhp();
  log(`PHP backend started on port ${PHP_PORT}`);

  if (process.env.NODE_ENV === "production") {
    serveStatic(app);
  } else {
    const { setupVite } = await import("./vite");
    await setupVite(httpServer, app);
  }

  const port = parseInt(process.env.PORT || "5000", 10);
  httpServer.listen(
    {
      port,
      host: "0.0.0.0",
      reusePort: true,
    },
    () => {
      log(`serving on port ${port} (proxying /api to PHP on port ${PHP_PORT})`);
    },
  );
})();
