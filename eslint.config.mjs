import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["src/core/**/*.ts", "src/core/**/*.tsx"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["react", "react/*", "react-dom", "react-dom/*"],
              message: "src/core/ debe mantenerse libre de React.",
            },
            {
              group: ["next", "next/*"],
              message: "src/core/ debe mantenerse libre de Next.js.",
            },
            {
              group: ["@prisma/*", "prisma", "prisma/*", "@/generated/*"],
              message: "src/core/ debe mantenerse libre de Prisma.",
            },
            {
              group: ["@/infrastructure/*", "@/components/*", "@/app/*"],
              message: "src/core/ no puede importar capas externas.",
            },
          ],
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "src/generated/**",
  ]),
]);

export default eslintConfig;
