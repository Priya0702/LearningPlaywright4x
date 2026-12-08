import { test, expect, type Locator } from '@playwright/test';

test ( 'Verify the Business Email', async({page})=>{

    await page.goto("https://wingify.com/free-trial/");
    let emailInput: Locator = page.locator("#free-trial-step1-email");
    await emailInput.fill("test@gmail.com");
      
    let communicationcheckbox : Locator= page.locator("#free-trial-step1-gdpr-consent-checkboxcu-marketing-consent-checkbox");
    await communicationcheckbox .click();

let consentcheckbox : Locator = page.locator("#free-trial-step1-gdpr-consent-checkboxcu-gdpr-consent-checkbox");
await consentcheckbox.click();

let submitbutton : Locator = await page.getByRole('button', { name: 'Create a Free Trial Account' });
await submitbutton.click();

let error_msg = page.locator('.invalid-reason').first();

await expect(error_msg).toContainText("gmail.com doesn't look like a business domain. Please use your business email.");


}
)