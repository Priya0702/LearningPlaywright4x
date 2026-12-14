import { chromium } from "playwright";
import dotenv from 'dotenv';

dotenv.config();

function requireEnv(name: string): string {
    const value = process.env[name];
    if (!value) {
        throw new Error(`Missing required environment variable: ${name}`);
    }
    return value;
}

const VWO_USER = requireEnv('VWO_USER');
const VWO_PASS = requireEnv('VWO_PASS');

async function saveSession(): Promise<void> {
    const browser = await chromium.launch({ headless: false });
    try {
        const context = await browser.newContext();
        const page = await context.newPage();
        await page.goto("https://app.wingify.com/#/login");
        await page.fill("#login-username", VWO_USER);
        await page.fill("#login-password", VWO_PASS);
        await page.click("#js-login-btn");
        await page.waitForURL(/#\/(dashboard|home)/, { timeout: 15000 });
        await context.storageState({ path: "./user-session.json" });
        console.log("Session saved to user-session.json ✅");
    } finally {
        await browser.close();
    }
}

saveSession().catch((error: unknown) => {
    console.error('Failed to save the Wingify session:', error);
    process.exitCode = 1;
});