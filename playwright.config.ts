import { defineConfig, devices } from "@playwright/test";
/** Runs against a site that is already up, connected to a Supabase project with email confirmation switched off. */
export default defineConfig({ testDir: "e2e", timeout: 90_000, workers: 1, retries: 0, reporter: "list", use: { baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000", trace: "retain-on-failure" }, projects: [{ name: "phone", use: { ...devices["Pixel 7"], launchOptions: { executablePath: process.env.E2E_CHROME || undefined } } }] });
