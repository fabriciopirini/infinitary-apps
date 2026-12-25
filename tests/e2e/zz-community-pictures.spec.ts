import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "@playwright/test";
import { scratchDir } from "../helpers/scratchDirs";
import { redirectGitClones } from "./homeFixtures";
import { launchApp } from "./launch";
import { resizeWindow } from "./layout";
import { AUTHOR, authorRepository, listing, standInIndex } from "./listedItems";
import { heroShot, windowShot } from "./pictures";
import { setThemeViaSettings } from "./theme";
import { runFromSearch } from "./windowKeys";

const TAG = "after";

test("pictures", async ({}, info) => {
  const OUT = info.outputPath("evidence");
  mkdirSync(OUT, { recursive: true });
  test.setTimeout(240_000);
  const repo = authorRepository();
  const v = { version: "1.0.0", commit: repo.listed, listedOn: "2026-12-24" };
  const index = await standInIndex([
    listing({ id: "standup-notes", kind: "runbook", name: "Standup notes", description: "Gathers what each task did yesterday into one morning note.", versions: [v] }),
    listing({ id: "receipt-filer", kind: "runbook", name: "Receipt filer", description: "Files receipts from your inbox into a spreadsheet you name.", author: "sam-r", repository: "https://github.com/sam-r/receipt-filer", versions: [{ ...v, version: "0.4.1" }] }),
    listing({ id: "build-watch", kind: "panel", name: "Build watch", description: "Your newest builds, with the ones that need a look first.", author: "sam-r", repository: "https://github.com/sam-r/build-watch", versions: [{ ...v, version: "1.3.0" }] }),
    listing({ id: "tokyo-clock", kind: "panel", versions: [v] }),
  ]);
  const homeDir = scratchDir("infinitary-pictures-home-");
  redirectGitClones(homeDir, [{ origin: repo.address, local: repo.local }]);
  const at = await launchApp({
    withMockProvider: true,
    homeDir,
    env: { INFINITARY_LISTINGS_URL: index.url, GIT_CONFIG_GLOBAL: join(homeDir, ".gitconfig"), GIT_CONFIG_NOSYSTEM: "1" },
  });
  void AUTHOR;
  try {
    const { app, page } = at;
    await resizeWindow(app, page, { width: 1200, height: 900 });
    for (const theme of ["dark", "light"] as const) {
      await runFromSearch(app, page, "settings.community");
      await setThemeViaSettings(page, theme, { close: false });
      for (const [command, name] of [["settings.community", "community"], ["settings.runbooks", "runbooks"], ["settings.panels", "panels"]] as const) {
        await runFromSearch(app, page, command);
        await page.locator(`[data-settings-section="${name}"]`).waitFor();
        await page.waitForTimeout(800);
        // The new row is low on both tabs, so the tab is photographed at its end as well.
        await windowShot(page, join(OUT, `${name}-${TAG}-${theme}.png`));
        if (name !== "community") {
          const row = page.locator(`[data-setting="${name}-community"]`);
          if (await row.count()) await row.scrollIntoViewIfNeeded();
          await page.locator('[data-screen-label="Settings"]').evaluate((el) => el.scrollTo(0, el.scrollHeight));
          await page.waitForTimeout(300);
          await windowShot(page, join(OUT, `${name}-end-${TAG}-${theme}.png`));
        }
      }
    }

    if (TAG !== "before") {
      await setThemeViaSettings(page, "dark", { close: false });
      await runFromSearch(app, page, "settings.community");
      await page.locator('[data-shared-item="tokyo-clock"]').waitFor();
      await heroShot(app, page, { region: page.locator("[data-community-lists]"), name: "community-lists", dir: OUT });
      for (const [id, wait] of [["standup-notes", "runbook"], ["tokyo-clock", "panel"]] as const) {
        await page.locator(`[data-shared-item="${id}"] button[aria-expanded]`).click();
        await page.locator(`[data-shared-details="${wait}"]`).waitFor({ timeout: 30_000 });
        await page.waitForTimeout(500);
        await windowShot(page, join(OUT, `community-${wait}-details-${TAG}-dark.png`));
      }
      await page.locator('[data-shared-item="tokyo-clock"]').getByRole("button", { name: "Add Tokyo clock" }).click();
      await page.getByRole("button", { name: "Add it", exact: true }).click({ timeout: 30_000 });
      await page.waitForTimeout(3000);
      index.fail(true);
      await runFromSearch(app, page, "settings.community");
      await page.locator('[data-community-notice="out-of-reach"]').waitFor({ timeout: 30_000 });
      await page.waitForTimeout(500);
      await windowShot(page, join(OUT, `community-out-of-reach-${TAG}-dark.png`));
    }
  } finally {
    await at.close();
    await index.close();
  }
});
