import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";

// pnpm on Windows runs each script inside cmd.exe. `pnpm dev` used to start
// two more pnpm scripts, so Ctrl+C asked "Terminate batch job?" once per
// window and left Next and the API running. This runner starts both itself
// and kills the whole tree on Ctrl+C.

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const demo = process.argv[2] === "demo";
const children = [];
let stopping = false;

function prefix(name, stream, target) {
  const lines = readline.createInterface({ input: stream });
  lines.on("line", (line) => {
    target.write(`[${name}] ${line}\n`);
  });
}

function killTree(pid) {
  if (!pid) {
    return;
  }
  if (process.platform === "win32") {
    spawnSync("taskkill.exe", ["/PID", String(pid), "/T", "/F"], {
      stdio: "ignore",
      windowsHide: true,
    });
    return;
  }
  try {
    process.kill(pid, "SIGTERM");
  } catch {
    // The process already exited.
  }
}

function stop(code = 0) {
  if (stopping) {
    return;
  }
  stopping = true;
  for (const child of children) {
    killTree(child.pid);
  }
  process.exit(code);
}

function start(name, command, args, cwd) {
  const child = spawn(command, args, {
    cwd,
    env: process.env,
    windowsHide: true,
    stdio: ["ignore", "pipe", "pipe"],
  });
  children.push(child);
  prefix(name, child.stdout, process.stdout);
  prefix(name, child.stderr, process.stderr);
  child.on("exit", (exitCode) => {
    if (!stopping) {
      process.stderr.write(`[${name}] exited with code ${exitCode ?? 1}\n`);
      stop(exitCode ?? 1);
    }
  });
}

const nextBin = path.join(root, "apps", "web", "node_modules", "next", "dist", "bin", "next");
if (!fs.existsSync(nextBin)) {
  process.stderr.write("Next.js is not installed. Run pnpm install from the repository root.\n");
  process.exit(1);
}

process.on("SIGINT", () => stop(0));
process.on("SIGTERM", () => stop(0));
process.on("SIGHUP", () => stop(0));
if (process.platform === "win32") {
  process.on("SIGBREAK", () => stop(0));
  if (process.stdin.isTTY) {
    const input = readline.createInterface({ input: process.stdin });
    input.on("SIGINT", () => stop(0));
  }
}

start("web", process.execPath, [nextBin, "dev"], path.join(root, "apps", "web"));

const apiArgs = ["run", "uvicorn", "auteur_api.main:app", "--host", "127.0.0.1", "--port", "8000"];
if (!demo) {
  apiArgs.push("--reload");
}
start("api", process.platform === "win32" ? "uv.exe" : "uv", apiArgs, path.join(root, "apps", "api"));
