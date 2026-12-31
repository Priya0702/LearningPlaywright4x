import { test, expect } from '@playwright/test';

test('Task 2: print Luca Greco role and email', async ({ page }) => {
  await page.goto('https://app.thetestingacademy.com/playwright/tables/webtable'); 

  // go to page 2
  await page.getByTestId('page-2').click();

  // find Luca Greco's row in the employees table
  const row = page.locator('#employees-tbody tr').filter({ hasText: 'Luca Greco' });
  await expect(row).toHaveCount(1);

  const role = await row.locator('td[data-col="role"]').innerText();
  const email = await row.locator('td[data-col="email"]').innerText();

  console.log(`Role: ${role}`);
  console.log(`Email: ${email}`);
});
