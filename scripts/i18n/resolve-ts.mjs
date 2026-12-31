// Lets Node read the dictionaries as they are: `import "./account"` finds
// account.ts (Node strips the types itself). Import this first.
import { registerHooks } from "node:module";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

registerHooks({
  resolve(specifier, context, next) {
    if (/^\.\.?\//.test(specifier) && !/\.\w+$/.test(specifier) && context.parentURL) {
      const base = new URL(specifier, context.parentURL);
      for (const end of [".ts", "/index.ts"]) {
        const url = new URL(base.href + end);
        if (existsSync(fileURLToPath(url))) return next(url.href, context);
      }
    }
    return next(specifier, context);
  },
});
