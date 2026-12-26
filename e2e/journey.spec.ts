import { expect, test, type Browser, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

const stamp = Date.now(), EMAIL = `creator-${stamp}@funora.test`, OTHER = `other-${stamp}@funora.test`, PASSWORD = "correct-horse-battery";
const service = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
test.describe.configure({ mode: "serial" });
let page: Page, cardLink = "", quizLink = "";

const guest = async (browser: Browser) => (await browser.newContext()).newPage();
const publish = async (p: Page) => { await p.getByRole("button", { name: /^Publish/ }).click(); const link = p.getByRole("dialog").getByLabel("Link to your page"); await expect(link).toHaveValue(/\/s\//, { timeout: 20_000 }); const url = await link.inputValue(); await p.getByRole("button", { name: "Close", exact: true }).click(); return url; };
const register = async (p: Page, email: string, name: string) => { await p.getByLabel("Your name").fill(name); await p.getByLabel("Email").fill(email); await p.getByLabel("Password").fill(PASSWORD); await p.getByRole("button", { name: "Create account" }).click(); };
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mP8z8BQz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC", "base64");

test.beforeAll(async ({ browser }) => { page = await (await browser.newContext()).newPage(); });

test("a guest explores, starts a card without an account and keeps the draft through sign-up", async () => {
  await page.goto("/"); await expect(page.getByRole("heading", { level: 1 })).toHaveText("Make Every Moment More Fun.");
  await page.getByRole("searchbox", { name: "Search activities" }).fill("birthday"); await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page).toHaveURL(/explore\?q=birthday/); await page.getByRole("link", { name: /Birthday greeting/ }).first().click();
  await expect(page.getByRole("heading", { level: 1, name: "Birthday greeting" })).toBeVisible(); await page.getByRole("link", { name: "Make yours" }).click();
  await page.getByLabel("Who is it for?").fill("Zubin"); await page.getByLabel("Headline").fill("Happy birthday, Zubin!"); await page.getByLabel("Your message").fill("Cake at eight. <script>window.hacked=1</script>");
  await page.getByRole("button", { name: "Publish" }).click(); await page.getByRole("link", { name: "Create an account" }).click();
  await register(page, EMAIL, "Aditi Rao"); await expect(page).toHaveURL(/\/create\/birthday-greeting/, { timeout: 20_000 });
  await expect(page.getByLabel("Headline")).toHaveValue("Happy birthday, Zubin!"); await expect(page.getByText("Saved", { exact: true })).toBeVisible({ timeout: 15_000 });
});
test("customises, adds a photo, undoes, previews and publishes", async () => {
  await page.locator('input[type="file"]').first().setInputFiles({ name: "p.png", mimeType: "image/png", buffer: png }); await expect(page.getByRole("button", { name: "Change photo" })).toBeVisible({ timeout: 15_000 });
  await page.getByRole("tab", { name: "Design" }).click(); await page.getByRole("button", { name: "Royal Gold", exact: true }).click(); await expect(page.getByRole("button", { name: "Royal Gold", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Undo" }).click(); await expect(page.getByRole("button", { name: "Royal Gold", exact: true })).toHaveAttribute("aria-pressed", "false"); await page.getByRole("button", { name: "Royal Gold", exact: true }).click();
  await page.getByRole("button", { name: "Preview" }).click(); await expect(page.locator(".creation").getByText("Happy birthday, Zubin!")).toBeVisible();
  cardLink = await publish(page); expect(cardLink).toMatch(/\/s\/happy-birthday-zubin-[a-z2-9]{7}$/);
});
test("someone else opens the link without an account and writes back", async ({ browser }) => {
  const g = await guest(browser); const res = await g.goto(cardLink); expect(res!.status()).toBe(200);
  await expect(g.getByRole("heading", { name: "Happy birthday, Zubin!" }).last()).toBeVisible(); expect(await g.evaluate(() => (window as unknown as { hacked?: number }).hacked)).toBeUndefined(); await expect(g.getByText("<script>window.hacked=1</script>")).toBeVisible();
  const photo = g.locator('.creation img[src^="/api/media/"]'); await expect.poll(() => photo.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
  expect(await g.locator('meta[name="robots"]').getAttribute("content")).toContain("noindex"); const og = await g.locator('meta[property="og:image"]').getAttribute("content"); const img = await g.request.get(new URL(og!).pathname + new URL(og!).search); expect(img.status()).toBe(200); expect(img.headers()["content-type"]).toContain("image/png");
  await g.getByRole("button", { name: "Write back" }).click(); await g.getByLabel("Your message").fill("Best card ever!"); await g.getByLabel("Your name").fill("Zubin"); await g.getByRole("button", { name: "Send", exact: true }).click(); await expect(g.getByText("Only the person who made this page can read it.")).toBeVisible();
  await page.goto("/dashboard/responses"); await expect(page.getByText("Best card ever!")).toBeVisible(); await g.context().close();
});
test("a quiz scores on the server and never reveals answers beforehand", async ({ browser }) => {
  await page.goto("/create/who-knows-me-best"); await expect(page.getByRole("textbox", { name: "Question 4", exact: true })).toHaveValue("What was my first pet called?"); await page.getByLabel("Short introduction").fill("Good luck."); quizLink = await publish(page);
  const g = await guest(browser); await g.goto(quizLink); expect(await g.content()).not.toContain("bruno the dog"); const bodies: string[] = []; g.on("response", async (r) => { if (r.request().method() === "POST") bodies.push(await r.text().catch(() => "")); });
  await g.getByLabel("Your name").fill("Kabir"); await g.getByRole("button", { name: "Start" }).click();
  await g.getByRole("radio", { name: "Clean" }).click(); await g.getByRole("button", { name: "Next" }).click(); await g.getByRole("radio", { name: "Cricket" }).click(); await g.getByRole("button", { name: "Next" }).click(); await g.getByRole("radio", { name: "True" }).click(); await g.getByRole("button", { name: "Next" }).click();
  await g.getByLabel("What was my first pet called?").fill("BRUNO"); expect(bodies.join()).not.toContain("Bruno|"); await g.getByRole("button", { name: "See my result" }).click();
  await expect(g.getByText("3 out of 4")).toBeVisible(); await expect(g.getByRole("heading", { name: "Leaderboard" })).toBeVisible();
  await g.reload(); await g.getByLabel("Your name").fill("Kabir"); await g.getByRole("button", { name: "Start" }).click(); for (const n of ["Clean", "None of these", "True"]) { await g.getByRole("radio", { name: n }).click(); await g.getByRole("button", { name: "Next" }).click(); } await g.getByLabel("What was my first pet called?").fill("Bruno"); await g.getByRole("button", { name: "See my result" }).click(); await expect(g.getByText("You have already answered from this device.")).toBeVisible();
  await page.goto("/dashboard/responses"); await expect(page.getByText("3 out of 4")).toBeVisible(); await g.context().close();
});
test("a poll counts one changeable vote per device", async ({ browser }) => {
  await page.goto("/create/group-voting"); await page.getByLabel("Short introduction").fill("Vote please"); const link = await publish(page); const g = await guest(browser); await g.goto(link);
  await g.getByRole("radio", { name: "The peacock" }).click(); await g.getByRole("button", { name: "Vote" }).click(); await expect(g.getByText("100%")).toBeVisible(); await g.getByRole("button", { name: "Back" }).click(); await g.getByRole("radio", { name: "The geometric one" }).click(); await g.getByRole("button", { name: "Vote" }).click();
  await expect(g.locator("li", { hasText: "The geometric one" })).toContainText("100%"); await expect(g.locator("li", { hasText: "The peacock" })).toContainText("0%"); await g.context().close();
});
test("anonymous questions wait for approval, then appear with the reply", async ({ browser }) => {
  await page.goto("/create/anonymous-questions"); await page.getByLabel("Short introduction").fill("Go on."); const link = await publish(page); const g = await guest(browser); await g.goto(link);
  await g.getByLabel("What do you want to know?").fill("What is your secret talent?"); await g.getByRole("button", { name: "Send", exact: true }).click(); await expect(g.getByText("It will show here once approved.")).toBeVisible(); await g.reload(); await expect(g.getByText("What is your secret talent?")).toHaveCount(0);
  await page.goto("/dashboard/responses?status=pending"); const item = page.locator("li", { hasText: "What is your secret talent?" }); await expect(item).toContainText("Anonymous"); await item.getByRole("button", { name: "Reply" }).click(); await item.getByLabel("Your reply").fill("Parallel parking."); await item.getByRole("button", { name: "Save reply" }).click(); await expect(page.getByText("Your reply is on the page.")).toBeVisible();
  await g.reload(); await expect(g.getByText("What is your secret talent?")).toBeVisible(); await expect(g.getByText("Parallel parking.")).toBeVisible(); await g.context().close();
});
test("an invitation collects replies, and a letter stays sealed", async ({ browser }) => {
  await page.goto("/create/digital-invitation"); await page.getByLabel("Hosted by").fill("Nisha"); let link = await publish(page); const g = await guest(browser); await g.goto(link); await g.getByRole("button", { name: "Tap to open" }).count(); await g.getByLabel("Your name").fill("Omar"); await g.getByLabel("How many people?").fill("3"); await g.getByRole("button", { name: "Send", exact: true }).click(); await expect(g.getByText("Sent", { exact: true })).toBeVisible();
  await page.goto("/dashboard/responses"); await expect(page.getByText("Coming, 3 people")).toBeVisible();
  await page.goto("/create/open-when-letters"); await page.getByLabel("Keep sealed until").first().fill("2099-01-01"); link = await publish(page); await g.goto(link); await expect(g.getByRole("button", { name: /you miss home/ })).toBeDisabled(); expect(await g.content()).not.toContain("more ghee than you think"); await g.context().close();
});
test("other accounts cannot reach private work", async ({ browser }) => {
  await page.goto("/dashboard/creations"); const href = await page.getByRole("link", { name: /Preview Happy birthday, Zubin!/ }).getAttribute("href"); const id = href!.split("/").pop()!;
  const g = await guest(browser); await g.goto(`/preview/${id}`); await expect(g).toHaveURL(/\/login/); await g.goto(`/create/birthday-greeting?id=${id}`); await expect(g).toHaveURL(/\/login/);
  await g.goto("/register"); await register(g, OTHER, "Someone Else"); await expect(g).toHaveURL(/dashboard/, { timeout: 20_000 }); for (const u of [`/preview/${id}`, `/create/birthday-greeting?id=${id}`, "/admin", "/admin/users"]) { await g.goto(u); await expect(g.getByText("We could not find that page")).toBeVisible(); } await g.context().close();
});
test("the creator edits, unpublishes, duplicates and deletes", async ({ browser }) => {
  await page.goto("/dashboard/creations"); const row = () => page.locator("li.panel", { has: page.getByRole("heading", { name: "Happy birthday, Zubin!", exact: true }) }); await row().getByRole("link", { name: "Edit" }).click(); await page.getByLabel("Your message").fill("Changed my mind: cake at nine."); await publish(page);
  const g = await guest(browser); await g.goto(cardLink); await expect(g.getByText("cake at nine")).toBeVisible();
  await page.goto("/dashboard/creations"); await row().getByRole("button", { name: /More actions/ }).click(); await page.getByRole("button", { name: "Unpublish" }).click(); await expect(page.getByText("The link no longer opens.")).toBeVisible(); expect((await g.goto(cardLink))!.status()).toBe(404); await expect(g.getByText("This page has flown away")).toBeVisible();
  await row().getByRole("button", { name: /More actions/ }).click(); await page.getByRole("button", { name: "Duplicate" }).click(); await expect(page.getByRole("heading", { name: "Happy birthday, Zubin! (copy)" })).toBeVisible();
  await row().getByRole("button", { name: /More actions/ }).click(); await page.getByRole("button", { name: "Delete", exact: true }).click(); await page.getByRole("button", { name: "Delete it" }).click(); await expect(page.getByText("Deleted.")).toBeVisible(); await expect(row()).toHaveCount(0); await g.context().close();
});
test("a report reaches an administrator, who takes the page down and edits content", async ({ browser }) => {
  const g = await guest(browser); await g.goto(quizLink); await g.getByRole("button", { name: "Report" }).click(); await g.getByLabel("It is spam or a scam").check(); await g.getByLabel("Anything else we should know?").fill("Looks odd"); await g.getByRole("button", { name: "Send report" }).click(); await expect(g.getByText("A moderator will look at it.")).toBeVisible();
  const users = (await service().auth.admin.listUsers({ perPage: 1000 })).data.users; const me = users.find((u) => u.email === EMAIL)!; await service().from("admin_roles").insert({ user_id: me.id });
  await page.goto("/admin/reports"); const r = page.locator("li", { hasText: "Looks odd" }); await r.getByRole("button", { name: "Take page down" }).click(); await page.getByRole("button", { name: "Take it down" }).click(); await expect(page.getByText("The page is offline.")).toBeVisible(); expect((await g.goto(quizLink))!.status()).toBe(404);
  for (const u of ["/admin", "/admin/users", "/admin/templates"]) { await page.goto(u); await expect(page.getByRole("heading", { level: 1 })).toBeVisible(); }
  await page.goto("/admin/activities?q=Name%20art"); await page.getByRole("button", { name: "Page text" }).click(); await page.getByLabel(/Search title/).fill("Name art maker (edited)"); await page.getByRole("button", { name: "Save page text" }).click(); await expect(page.getByText("Saved.")).toBeVisible(); await expect(async () => { await g.goto("/creative-studio/name-art"); await expect(g).toHaveTitle(/Name art maker \(edited\)/, { timeout: 1000 }); }).toPass({ timeout: 15_000 });
  await page.goto("/admin/festivals"); await page.getByLabel("Starts").fill("2027-10-30"); await page.getByLabel("Approximate", { exact: true }).uncheck(); await page.getByRole("button", { name: "Save date" }).click(); await expect(page.getByText("Date saved.")).toBeVisible(); await g.context().close();
});
test("the account and everything in it can be deleted", async () => {
  await page.goto("/dashboard/profile"); await page.getByLabel("Username").fill(`aditi_${stamp % 100000}`); await page.getByRole("button", { name: "Save profile" }).click(); await expect(page.getByText("Profile saved.")).toBeVisible();
  await page.goto("/dashboard/settings"); await page.getByRole("button", { name: "Delete my account" }).click(); await page.getByLabel("Type DELETE to confirm").fill("DELETE"); await page.getByRole("button", { name: "Delete everything" }).click(); await expect(page).toHaveURL(/\/$/, { timeout: 20_000 });
  await page.goto("/dashboard"); await expect(page).toHaveURL(/\/login/); await page.getByLabel("Email").fill(EMAIL); await page.getByLabel("Password", { exact: true }).fill(PASSWORD); await page.getByRole("button", { name: "Sign in", exact: true }).click(); await expect(page.getByText("That email and password do not match.")).toBeVisible();
});
