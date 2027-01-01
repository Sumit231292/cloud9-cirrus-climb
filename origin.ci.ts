import { origin } from "@origin/ci";

origin({
  on: { pull_request: true, push: { branches: ["main"] } },
  jobs: {
    test: {
      image: "node:22",
      inputs: [
        "src/**",
        "tests/**",
        "package.json",
        "package-lock.json",
        "tsconfig.json",
        "vite.config.ts",
        "vitest.config.ts",
        "index.html",
      ],
      egress: { allow: ["registry.npmjs.org"] },
      steps: ["npm ci", "npm test", "npm run build"],
    },
  },
});
