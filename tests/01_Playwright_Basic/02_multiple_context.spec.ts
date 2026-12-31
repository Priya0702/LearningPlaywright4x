import { test } from '@playwright/test';

test('admin and viewer use separate sessions', async ({ browser }) => {
  // Admin
  const adminContext = await browser.newContext();
  const adminPage = await adminContext.newPage();
  await adminPage.goto('https://app.vwo.com/login');
  console.log('Admin: on login page');

  // Viewer
  const viewerContext = await browser.newContext();
  const viewerPage = await viewerContext.newPage();
  await viewerPage.goto('https://app.vwo.com/login');
  console.log('Viewer: on login page');

  await adminContext.close();
  await viewerContext.close();
});
