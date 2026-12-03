const assert = require('node:assert/strict');
const { test } = require('node:test');
const { chromium } = require('playwright');

test('Stage task status icons', async (t) => {
  assert.ok(process.env.STORYBOOK_URL, 'Set STORYBOOK_URL to the Storybook preview');
  const url = new URL(`${process.env.STORYBOOK_URL.replace(/\/$/, '')}/iframe.html`);
  url.searchParams.set('id', 'apollo-react-canvas-components-nodes-stagenode--task-status-action');
  url.searchParams.set('viewMode', 'story');

  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH });
  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(10000);
    await page.goto(url.href, { waitUntil: 'domcontentloaded' });

    for (const [id, group] of [
      ['review', 'sequential'],
      ['manual', 'manually triggered'],
      ['event', 'event-triggered'],
    ]) {
      await t.test(`hovering the ${group} task name reveals the Stop icon`, async () => {
        const card = page.getByTestId(`stage-task-card-${id}`);
        const stop = card.getByTestId('stage-task-stop-icon');
        const spinner = card.locator('[data-slot="spinner"]');

        await page.mouse.move(0, 0);
        await spinner.waitFor({ state: 'visible' });
        await stop.waitFor({ state: 'attached' });
        await stop.waitFor({ state: 'hidden' });

        await card.getByTestId(`stage-task-label-${id}`).hover();
        await stop.waitFor({ state: 'visible' });
        await spinner.waitFor({ state: 'hidden' });
      });
    }

    await t.test('the running status has no separate text in the accessibility tree', async () => {
      const card = page.getByTestId('stage-task-card-review');
      assert.doesNotMatch(await card.ariaSnapshot(), /^\s*- text: In progress\s*$/m);
    });

    await t.test('hovering a stopped task status shows only its tooltip', async () => {
      const card = page.getByTestId('stage-task-card-request');
      const stopped = card.getByRole('button', { name: 'Stopped', exact: true });

      await stopped.hover();
      await page
        .getByRole('tooltip', { name: 'Stopped', exact: true })
        .waitFor({ state: 'visible' });
      const { cursor, backgroundColor } = await stopped.evaluate((element) => {
        const style = getComputedStyle(element);
        return { cursor: style.cursor, backgroundColor: style.backgroundColor };
      });

      assert.equal(cursor, 'default');
      assert.equal(backgroundColor, 'rgba(0, 0, 0, 0)');
      assert.equal(await card.getByTestId('stage-task-duration-request').textContent(), '4s');
    });
  } finally {
    await browser.close();
  }
});
