import { expect, test } from '@playwright/test';

const routes = [
	'/our-mission',
	'/alerts',
	'/alerts/spx-profit-pulse',
	'/mentorship',
	'/live-trading-rooms/day-trading',
	'/live-trading-rooms/small-accounts',
	'/live-trading-rooms/swing-trading'
];

for (const route of routes) {
	test(`${route} keeps reveal content visible without JavaScript`, async ({ browser, baseURL }) => {
		const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
		const page = await context.newPage();
		await page.goto(route);
		const heading = page.locator('h1[data-gsap]');
		await expect(heading).toBeVisible();
		await expect(heading).toHaveCSS('opacity', '1');
		await context.close();
	});
}

test('mission reveals and subsequent marketing navigation stay visible', async ({ page }) => {
	await page.goto('/our-mission');
	await expect(page.locator('h1[data-gsap]')).toHaveCSS('opacity', '1');
	await page.waitForLoadState('networkidle');

	// Use client-side navigation so route CSS remains loaded in the document.
	await page.evaluate(() => {
		Reflect.set(window, '__marketingNavigationTest', true);
		const link = document.createElement('a');
		link.href = '/alerts';
		link.textContent = 'Alerts test navigation';
		document.body.append(link);
		link.click();
	});
	await expect(page).toHaveURL(/\/alerts$/);
	expect(await page.evaluate(() => Reflect.get(window, '__marketingNavigationTest'))).toBe(true);
	await expect(page.locator('h1[data-gsap]')).toHaveCSS('opacity', '1');
});
