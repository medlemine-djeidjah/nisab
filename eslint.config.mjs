import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // PocketBase JSVM files run in goja (not Node) and use PocketBase's own
    // type conventions — lint them with PocketBase tooling, not Next's ESLint.
    "pocketbase/**",
  ]),
]);

export default eslintConfig;
