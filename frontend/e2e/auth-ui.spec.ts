import { expect, test } from "@playwright/test";

test("landing page communicates the product clearly across breakpoints", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));

  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /make your next move with evidence/i })).toBeVisible();
  const brandLink = page.getByRole("link", { name: "SkillSync home" }).first();
  await expect(brandLink).toContainText("skillsync");
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute("href", "/brand/skillsync-mark.svg");
  expect((await page.request.get("/brand/skillsync-mark.svg")).ok()).toBe(true);
  await expect(page.getByRole("link", { name: "Get started" }).first()).toHaveCSS("background-color", "rgb(17, 17, 17)");
  const heroSignup = page.getByRole("region", { name: /make your next move with evidence/i })
    .getByRole("link", { name: "Join beta", exact: true });
  await expect(heroSignup).toBeVisible();
  await expect(heroSignup).toHaveAttribute("href", "/signup");
  await expect(page.getByText("Requirement & evidence")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  await page.getByRole("button", { name: "Switch to dark mode" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await expect(page.getByRole("heading", { name: "Know what’s working. See what’s next." })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  await page.setViewportSize({ width: 812, height: 375 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  await page.setViewportSize({ width: 1440, height: 1000 });
  await expect(page.getByRole("link", { name: "Sign in", exact: true }).first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Clarity for every career move." })).toBeVisible();
  const footerBrand = page.getByRole("contentinfo").getByRole("link", { name: "SkillSync home" });
  await expect(footerBrand).toContainText("skillsync");
  await expect(page.getByRole("contentinfo").getByRole("link", { name: "Privacy policy" })).toBeVisible();
  const instagram = page.getByRole("contentinfo").getByRole("link", { name: "Instagram" });
  await expect(instagram).toBeVisible();
  await expect(instagram).toHaveAttribute("href", "https://www.instagram.com/skillsync.ai/");
  await expect(instagram).toHaveAttribute("target", "_blank");
  expect(errors).toEqual([]);
});

test("public legal pages are readable, linked, and available without signing in", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));

  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/privacy-policy");
  await expect(page).toHaveURL(/\/privacy-policy$/);
  await expect(page.getByRole("heading", { name: "Privacy policy", exact: true })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Privacy policy table of contents" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Optional AI processing" })).toBeVisible();
  await expect(page.getByText("Akyra Studios operates SkillSync", { exact: false })).toBeVisible();
  await expect(page.getByRole("link", { name: "mann@akyrastudios.com" }).first()).toHaveAttribute("href", "mailto:mann@akyrastudios.com");
  await expect(page.getByText("Effective December 22, 2026")).toBeVisible();
  expect(await page.locator('[id="main-content"]').count()).toBe(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  await page.getByRole("link", { name: "Optional AI processing" }).click();
  await expect(page).toHaveURL(/#ai-processing$/);
  await page.getByRole("button", { name: "Switch to dark mode" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/terms");
  await expect(page).toHaveURL(/\/terms$/);
  await expect(page.getByRole("heading", { name: "Terms & conditions", exact: true })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Terms & conditions table of contents" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "AI output and career guidance" })).toBeVisible();
  await expect(page.getByText("SkillSync is currently free to use.", { exact: false })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Legal and support" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Read the privacy policy" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test("login and signup notices open the public legal pages", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  for (const route of ["/login", "/signup"]) {
    await page.goto(route);
    await page.getByRole("link", { name: "Privacy policy", exact: true }).click();
    await expect(page).toHaveURL(/\/privacy-policy$/);
    await expect(page.getByRole("heading", { name: "Privacy policy", exact: true })).toBeVisible();
    await page.goto(route);
    await page.getByRole("link", { name: "Terms & conditions", exact: true }).click();
    await expect(page).toHaveURL(/\/terms$/);
    await expect(page.getByRole("heading", { name: "Terms & conditions", exact: true })).toBeVisible();
  }
  await page.goto("/terms-and-conditions");
  await expect(page).toHaveURL(/\/terms$/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("a returning user can close their account or declare eligibility, use the dashboard and sign out", async ({ page }) => {
  await page.setViewportSize({ width: 812, height: 375 });
  const user = { id: "ca3c5e53-36b9-4ed0-95cb-5843f7d6a9eb", aud: "authenticated", role: "authenticated", email: "candidate@example.com", app_metadata: { provider: "email", providers: ["email"] }, user_metadata: { adult_beta_terms: "", full_name: "Browser Candidate" }, created_at: new Date().toISOString() };
  const token = () => [Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url"), Buffer.from(JSON.stringify({ sub: user.id, user_metadata: user.user_metadata, aud: "authenticated", iss: "https://fixture.supabase.co/auth/v1", exp: Math.floor(Date.now() / 1000) + 3600, iat: Math.floor(Date.now() / 1000) })).toString("base64url"), "c2lnbmF0dXJl"].join(".");
  // All auth requests are intercepted: these fixture credentials never leave
  // the browser test and do not exercise a real hosted Supabase account.
  await page.route("**/auth/v1/**", async route => {
    const pathname = new URL(route.request().url()).pathname;
    if (pathname.endsWith("/logout")) await route.fulfill({ status: 204 });
    else if (pathname.endsWith("/user")) {
      if (route.request().method() === "PUT") {
        expect(route.request().postDataJSON().data.adult_beta_terms).toBe("2026-12-22");
        user.user_metadata.adult_beta_terms = "2026-12-22";
      }
      await route.fulfill({ json: user });
    }
    else await route.fulfill({ json: { access_token: token(), refresh_token: "fixture-refresh-token", token_type: "bearer", expires_in: 3600, user } });
  });
  await page.route("**/resume/**", route => route.fulfill({ json: new URL(route.request().url()).pathname.endsWith("/all") ? [] : { gapAnalysis: [] } }));
  await page.route("**/learning/plans/latest", route => route.fulfill({ json: { tasks: [] } }));
  await page.route("**/dashboard/summary", route => route.fulfill({ json: { recentHistory: [], historyCursor: null } }));
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login$/);
  await page.getByLabel("Email", { exact: true }).fill(user.email);
  await page.getByLabel("Password", { exact: true }).fill("fixture-password-never-sent");
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("button", { name: "Continue to career tools" })).toBeDisabled();
  await page.getByRole("link", { name: "Export data or close your account" }).click();
  await expect(page.getByRole("link", { name: "Request account closure by email" })).toHaveAttribute("href", /mailto:mann@akyrastudios.com\?subject=Close/);
  await page.goBack();
  await page.getByRole("checkbox", { name: /18 or older/ }).check();
  await page.getByRole("button", { name: "Continue to career tools" }).click();
  await expect(page.getByRole("heading", { name: "Welcome, Browser Candidate!" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.getByRole("button", { name: "Toggle menu" }).click();
  await expect(page.locator("#mobile-navigation").getByRole("link", { name: "Dashboard", exact: true })).toHaveAttribute("aria-current", "page");
  await page.getByRole("button", { name: "Toggle menu" }).click();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Welcome, Browser Candidate!" })).toBeVisible();
  await page.getByRole("button", { name: "Toggle menu" }).click();
  await page.locator("#mobile-navigation").getByRole("button", { name: "Log out", exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
});

for (const viewport of [{ width: 375, height: 812 }, { width: 812, height: 375 }, { width: 1440, height: 900 }]) {
  test(`auth screens remain readable at ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto("/login");
    await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
    await expect(page.locator("html")).not.toHaveClass(/dark/);
    await page.getByRole("button", { name: "Switch to dark mode" }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    const input = page.getByLabel("Email", { exact: true });
    await expect(input).toHaveCSS("background-color", "rgb(20, 20, 23)");
    await expect(input).toHaveCSS("color", "rgb(250, 250, 250)");
    expect(await input.evaluate(element => getComputedStyle(element, "::placeholder").color)).toBe("rgb(161, 161, 170)");
    await input.fill("candidate@example.com");
    await page.getByLabel("Password", { exact: true }).fill("display-only-password");
    await page.getByRole("button", { name: "Show password" }).click();
    await expect(page.getByLabel("Password", { exact: true })).toHaveAttribute("type", "text");
    await page.getByRole("button", { name: "Hide password" }).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.screenshot({ path: `test-results/login-dark-${viewport.width}.png`, fullPage: true, animations: "disabled" });
    await page.getByRole("link", { name: "Forgot password?" }).click();
    await expect(page.getByRole("heading", { name: "Reset your password" })).toBeVisible();
    await expect(page.getByLabel("Email", { exact: true })).toHaveCSS("background-color", "rgb(20, 20, 23)");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.goto("/reset-password");
    await expect(page.getByRole("alert")).toContainText("missing or has expired");
    await page.goto("/signup");
    await expect(page.getByRole("heading", { name: "Create your account" })).toBeVisible();
    await expect(page.getByLabel("Full Name")).toHaveCSS("background-color", "rgb(20, 20, 23)");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.screenshot({ path: `test-results/signup-dark-${viewport.width}.png`, fullPage: true, animations: "disabled" });
    await page.getByRole("button", { name: "Switch to light mode" }).click();
    await expect(page.getByLabel("Full Name")).toHaveCSS("background-color", "rgb(255, 255, 255)");
    expect(errors).toEqual([]);
  });
}
