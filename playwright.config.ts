import { defineConfig } from "@playwright/test";

const env = {
  API_BASE_URL: "http://localhost:4100",
  NEXTAUTH_URL: "http://localhost:3100",
  NEXTAUTH_SECRET: "local-e2e-only",
};

export default defineConfig({
  testDir: "e2e",
  reporter: "list",
  use: { baseURL: env.NEXTAUTH_URL, channel: "chrome" },
  webServer: [
    { command: "npm run api", port: 4100 },
    { command: "npm run build && npm start -- -p 3100", port: 3100, env, timeout: 180_000 },
  ],
});
