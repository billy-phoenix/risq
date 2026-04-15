const { test, expect } = require('@playwright/test');

test('should show the login page', async ({ page }) => {
  await page.goto('/');
  const title = await page.title();
  expect(title).toBe('RISQ');
  await expect(page.getByPlaceholder('Username')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Login' })).toBeVisible();
});

test('should not allow a non-existent user to login', async ({ page }) => {
    await page.goto('/');
  
    // Enter username that doesn't exist
    await page.getByPlaceholder('Username').fill('nonexistentuser');
    await page.getByRole('button', { name: 'Login' }).click();
  
    // Enter incorrect security key
    await expect(page.getByText('Enter your Security Key, then authenticate')).toBeVisible();
    await page.locator('input[name="authkey"]').fill('aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa');
    await page.keyboard.press('Enter');

    // Check that the form resets
    await expect(page.getByPlaceholder('Username')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Login' })).toBeVisible();
});
