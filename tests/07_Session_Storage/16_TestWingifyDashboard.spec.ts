import { test, expect } from "@playwright/test";
import { existsSync } from "node:fs";
import * as path from "node:path";

const sessionState = path.resolve(process.cwd(), 'user-session.json');

test.use({ screenshot: 'only-on-failure' });

test.describe('Wingify dashboard with saved session', () => {
    test.skip(!existsSync(sessionState), 'Generate user-session.json with SessionStorage.ts before running these tests.');
    test.use({ storageState: sessionState });

    test("go directly to dashboard — Test1", async ({ page }) => {
        await page.goto("https://app.wingify.com/#/dashboard/get-started?accountId=1315884");
        await expect(page).toHaveURL(/dashboard/);
        console.log("Dashboard loaded — no login needed ✅");
    });

    test("go directly to dashboard2 — Test2", async ({ page }) => {
        await page.goto("https://app.wingify.com/#/dashboard?accountId=1281316");
        await expect(page).toHaveURL(/dashboard/);
        console.log("Dashboard loaded — no login needed ✅");
    });

    test("go directly to dashboard3 — Test3", async ({ page }) => {
        await page.goto("https://app.wingify.com/#/dashboard?accountId=1281316");
        await expect(page).toHaveURL(/dashboard/);
        console.log("Dashboard loaded — no login needed ✅");
    });
});