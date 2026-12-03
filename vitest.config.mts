import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { defineConfig, type Plugin } from "vitest/config";
import react from "@vitejs/plugin-react";

const ICONS = "@hugeicons/core-free-icons";

// The icon package's entry re-exports about 6,000 files. Node loads every one of them, and each test file loads
// it afresh: 2 to 7 seconds per file, most of a library test file's import time. next.config.ts avoids this in
// the app with optimizePackageImports; this does the same for tests, rewriting
// `import { Add01Icon as Add01 } from "@hugeicons/core-free-icons"` to `import Add01 from ".../Add01Icon"`.
function iconDeepImports(): Plugin {
  const entry = join(dirname(createRequire(import.meta.url).resolve(`${ICONS}/package.json`)), "dist/esm/index.js");
  const fileByName = new Map<string, string>();
  for (const [, names, file] of readFileSync(entry, "utf8").matchAll(/export \{([^}]*)\} from '\.\/([\w-]+)\.js'/g)) {
    for (const name of names.split(",")) fileByName.set(name.trim().replace(/^default as /, ""), file);
  }
  const importPattern = new RegExp(`import\\s*\\{([^}]*)\\}\\s*from\\s*["']${ICONS}["'];?`, "g");
  return {
    name: "keepall:icon-deep-imports",
    enforce: "pre",
    transform(code, id) {
      if (id.includes("/node_modules/") || !code.includes(ICONS)) return null;
      const rewritten = code.replace(importPattern, (statement, specifiers: string) => {
        const values = specifiers.split(",").map(s => s.trim()).filter(s => s && !s.startsWith("type "));
        const imports = values.map(specifier => {
          const [name, local = name] = specifier.split(/\s+as\s+/);
          const file = fileByName.get(name);
          if (!file) throw new Error(`${id}: ${ICONS} has no export named ${name}`);
          return `import ${local} from "${ICONS}/${file}";`;
        });
        // Keep the statement's line count, so line numbers after it stay right.
        return imports.join(" ") + "\n".repeat(statement.split("\n").length - 1);
      });
      return rewritten === code ? null : { code: rewritten, map: null };
    },
  };
}

export default defineConfig({
  plugins: [iconDeepImports(), react()],
  resolve: {
    tsconfigPaths: true,
    alias: { "server-only": "next/dist/compiled/server-only/empty.js" },
  },
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["./vitest.setup.ts"],
    // CI runs on its own 4-CPU runner: Vitest's default of 3 workers and the 5 s test limit stay, so a test that
    // turns slow still fails there. A local machine is shared with other work, and Vitest's default (one
    // worker per logical CPU but one) starts 31 jsdom workers on 32 CPUs, slowing every test by about 2x before
    // anything else runs. Locally: half the CPUs, and a limit sized from the slowest test measured with the
    // machine loaded (7.4 s at a load average of about 50, over 11 s at about 85). docs/ci.md has the numbers.
    ...(process.env.CI ? {} : { maxWorkers: "50%", testTimeout: 15_000, hookTimeout: 15_000 }),
  },
});
