// Revisión de código (npm run lint): reglas recomendadas de Next.js y TypeScript.
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { FlatCompat } from "@eslint/eslintrc";

const compat = new FlatCompat({ baseDirectory: dirname(fileURLToPath(import.meta.url)) });

const config = [
  { ignores: ["node_modules/**", ".next/**", "v2-en-pausa/**", "next-env.d.ts", ".hallmark/**", ".impeccable/**"] },
  ...compat.extends("next/core-web-vitals", "next/typescript"),
];

export default config;
