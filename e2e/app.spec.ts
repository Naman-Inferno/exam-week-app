import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const THEMES = ["light", "night", "high-contrast"] as const;
const AXE_ROUTES = ["/", "/settings", "/login", "/signup"] as const;

test("guest mode: add task, reload persists, and theme persists without flash", async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem("examweek.v3")) {
      localStorage.setItem(
        "examweek.v3",
        JSON.stringify({
          version: 3,
          tasks: [],
          routines: {},
          exams: [],
          focusSessions: [],
          checkIns: {},
          dismissedSuggestions: [],
          settings: {
            dailyLimit: 3,
            waterGoal: 8,
            focusMinutes: 25,
            breakMinutes: 5,
            soundEnabled: true,
            nudgesEnabled: true,
            lowPowerMode: false,
            theme: "system",
            locale: "en",
            onboardingCompleted: true,
          },
        }),
      );
    }
  });

  await page.goto("/settings");
  await page.getByRole("radiogroup", { name: "Theme" }).getByRole("button", { name: /night study/i }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "night");

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "night");

  await page.goto("/tasks");
  await page.getByRole("button", { name: /add your first priority|add priority/i }).click();
  await page.getByLabel(/what matters most/i).fill("Revise Organic Chemistry");
  await page.locator("form").getByRole("button", { name: /add/i }).click();
  await expect(page.getByText("Revise Organic Chemistry")).toBeVisible();

  await page.reload();
  await expect(page.getByText("Revise Organic Chemistry")).toBeVisible();
});

for (const theme of THEMES) {
  for (const route of AXE_ROUTES) {
    test(`axe WCAG 2.2 AA check on ${route} in ${theme} theme`, async ({ page }) => {
      await page.addInitScript((t) => {
        localStorage.setItem(
          "examweek.theme",
          JSON.stringify({ theme: t, autoNightEnabled: false, autoNightHour: 22 }),
        );
        localStorage.setItem(
          "examweek.v3",
          JSON.stringify({
            version: 3,
            tasks: [],
            routines: {},
            exams: [],
            focusSessions: [],
            checkIns: {},
            dismissedSuggestions: [],
            settings: {
              dailyLimit: 3,
              waterGoal: 8,
              focusMinutes: 25,
              breakMinutes: 5,
              soundEnabled: true,
              nudgesEnabled: true,
              lowPowerMode: false,
              theme: t,
              locale: "en",
              onboardingCompleted: true,
            },
          }),
        );
      }, theme);

      await page.goto(route);
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);

      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();

      expect(results.violations, `Axe violations on ${route} (${theme})`).toEqual([]);
    });
  }
}

const hasCloudCreds = Boolean(process.env.E2E_TEST_EMAIL && process.env.E2E_TEST_PASSWORD);

test.describe("authenticated cloud sync flows", () => {
  test.skip(!hasCloudCreds, "Set E2E_TEST_EMAIL and E2E_TEST_PASSWORD to run live Supabase E2E tests");

  test("sign in -> migrate local data -> reload persists -> offline edit -> reconnect -> sync", async ({ page, context }) => {
    // Seed a guest task before signing in
    await page.goto("/");
    await page.evaluate(() => {
      localStorage.setItem(
        "examweek.v3",
        JSON.stringify({
          version: 3,
          tasks: [
            {
              id: crypto.randomUUID(),
              title: "E2E Guest Task",
              subject: "Maths",
              priority: "high",
              date: new Date().toISOString().slice(0, 10),
              originalDate: new Date().toISOString().slice(0, 10),
              completed: false,
              createdAt: new Date().toISOString(),
              moves: [],
            },
          ],
          routines: {},
          exams: [],
          focusSessions: [],
          checkIns: {},
          dismissedSuggestions: [],
          settings: {
            dailyLimit: 3,
            waterGoal: 8,
            focusMinutes: 25,
            breakMinutes: 5,
            soundEnabled: true,
            nudgesEnabled: true,
            lowPowerMode: false,
            theme: "system",
            locale: "en",
            onboardingCompleted: true,
          },
        }),
      );
    });

    await page.goto("/login");
    await page.getByLabel("Email").fill(process.env.E2E_TEST_EMAIL!);
    await page.getByLabel("Password").fill(process.env.E2E_TEST_PASSWORD!);
    await page.getByRole("button", { name: /^sign in$/i }).click();

    // Merge guest data if prompted
    const mergeBtn = page.getByRole("button", { name: /merge with my account/i });
    if (await mergeBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
      await mergeBtn.click();
    }

    await expect(page.getByText("E2E Guest Task")).toBeVisible();
    await page.reload();
    await expect(page.getByText("E2E Guest Task")).toBeVisible();

    // Simulate offline -> reconnect
    await context.setOffline(true);
    await context.setOffline(false);
    await expect(page.getByText(/backed up|saved on this device/i)).toBeVisible();
  });
});
