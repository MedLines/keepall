// Starts the relay under `wrangler dev` on a free port for tests.
import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

const READY = /Ready on (http:\/\/127\.0\.0\.1:(\d+))/;
const START_TIMEOUT_MS = 60_000;

export async function startDevRelay(vars: Record<string, string> = {}) {
  const state = await mkdtemp(path.join(tmpdir(), "keepall-relay-"));
  // Port 0: wrangler binds free ports itself and reports the one it got. A port picked here and handed over could be
  // taken by another relay starting in parallel before wrangler binds it.
  const child = spawn("pnpm", ["exec", "wrangler", "dev", "--ip", "127.0.0.1", "--port", "0", "--persist-to", state, "--inspector-port", "0", "--show-interactive-dev-session=false", ...Object.entries(vars).flatMap(([key, value]) => ["--var", `${key}:${value}`])], {
    cwd: path.resolve(import.meta.dirname, ".."), stdio: ["ignore", "pipe", "pipe"], detached: true,
  });
  async function stop() {
    try {
      if (child.pid) process.kill(-child.pid, "SIGTERM");
    } catch {
      // Already exited.
    }
    await rm(state, { recursive: true, force: true });
  }
  try {
    const ready = await new Promise<RegExpExecArray>((resolve, reject) => {
      let output = "";
      let started = false;
      const timer = setTimeout(() => reject(new Error(`wrangler dev did not start:\n${output}`)), START_TIMEOUT_MS);
      // Keeps reading after startup so wrangler never blocks on a full pipe, but stops collecting.
      function read(chunk: Buffer) {
        if (started) return;
        output += chunk;
        const match = READY.exec(output);
        if (!match) return;
        started = true;
        clearTimeout(timer);
        resolve(match);
      }
      child.stdout.on("data", read);
      child.stderr.on("data", read);
      child.once("exit", (code) => {
        clearTimeout(timer);
        reject(new Error(`wrangler dev exited with code ${code}:\n${output}`));
      });
    });
    return { url: ready[1], port: Number(ready[2]), stop };
  } catch (error) {
    await stop();
    throw error;
  }
}
