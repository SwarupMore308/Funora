import { expect, test } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
test("a password can be reset from an emailed link, once", async ({ page }) => {
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } }), email = `reset-${Date.now()}@funora.test`;
  await db.auth.admin.createUser({ email, password: "old-password-123", email_confirm: true });
  await page.goto("/forgot-password"); await page.getByLabel("Email").fill(email); await page.getByRole("button", { name: "Send reset link" }).click(); await expect(page.getByText("a reset link is on its way")).toBeVisible();
  const { data } = await db.auth.admin.generateLink({ type: "recovery", email }), link = `/auth/confirm?type=recovery&token_hash=${data.properties!.hashed_token}`;
  await page.goto(link); await expect(page).toHaveURL(/reset-password/); await page.getByLabel("New password").fill("new-password-456"); await page.getByRole("button", { name: "Save password" }).click(); await expect(page.getByRole("heading", { name: /Hello/ })).toBeVisible();
  await page.goto(link); await expect(page.getByText("That link has expired or was already used.")).toBeVisible();
});
test("status codes, caching rules and security headers", async ({ request }) => {
  for (const [path, code] of [["/greetings/nope", 404], ["/festivals/nope", 404], ["/s/not-a-real-page", 404], ["/api/media/00000000-0000-4000-8000-000000000000", 404]] as const) expect((await request.get(path)).status(), path).toBe(code);
  const moved = await request.get("/creative-studio/digital-guestbook", { maxRedirects: 0 }); expect(moved.status()).toBe(308); expect(moved.headers().location).toBe("/social/digital-guestbook");
  expect((await request.get("/festivals/mothers-day", { maxRedirects: 0 })).status()).toBe(308);
  expect((await request.post("/api/upload", { data: "x" })).status()).toBe(401);
  const h = (await request.get("/")).headers(); expect(h["content-security-policy"]).toContain("frame-ancestors 'none'"); expect(h["x-content-type-options"]).toBe("nosniff");
  expect(await (await request.get("/explore?q=eid")).text()).toMatch(/name="robots" content="noindex/); expect(await (await request.get("/robots.txt")).text()).toContain("Disallow: /dashboard");
});
