
import { test, expect} from '@playwright/test';

test('Task 1', async ({ page }) => {
    await page.goto("https://app.thetestingacademy.com/playwright/webtable");
    const checkbox = page.getByRole('row').filter({ hasText: 'Kabir Khan'}).getByRole('checkbox');
    await checkbox.check();
    await expect(checkbox).toBeChecked();
   
});

