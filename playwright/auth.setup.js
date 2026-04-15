import { chromium } from '@playwright/test';
import { authKey, authUsername } from './auth.consts';

export default async () => {
  const browser = await chromium.launch();

  const context = await browser.newContext({
    ignoreHTTPSErrors: true,
  });

  const page = await context.newPage();

  await page.goto('https://ui');

  await page.getByPlaceholder('Username').fill(authUsername);
  await page.getByRole('button', { name: 'Login' }).click();

  await page.waitForTimeout(1000);
  await page.keyboard.type(authKey);
  await page.keyboard.press('Enter');

  await page.getByText('Data Map').waitFor();

  await page.context().storageState({ path: 'storageState.json' });

  await browser.close();
};