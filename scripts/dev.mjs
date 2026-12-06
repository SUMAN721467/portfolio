import { spawn } from "node:child_process";
import path from "node:path";

const root = process.cwd();
const viteBin = path.join(root, "node_modules", "vite", "bin", "vite.js");
const tsxBin = path.join(root, "node_modules", "tsx", "dist", "cli.mjs");

const serverProc = spawn(process.execPath, [tsxBin, "watch", "server/index.ts"], {
  stdio: "inherit",
  cwd: root,
});

const clientProc = spawn(process.execPath, [viteBin], {
  stdio: "inherit",
  cwd: root,
});

function shutdown(code = 0) {
  if (!serverProc.killed) serverProc.kill();
  if (!clientProc.killed) clientProc.kill();
  process.exit(code);
}

serverProc.on("exit", (code) => {
  if (code !== null && code !== 0) shutdown(code);
});

clientProc.on("exit", (code) => {
  if (code !== null && code !== 0) shutdown(code);
});

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));
