import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright-core';

const EXT_DIR = path.resolve(process.cwd(), '.output', 'chrome-mv3');

async function main() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ts-prof-'));
  const ctx = await chromium.launchPersistentContext(dir, {
    channel: 'chromium',
    headless: true,
    args: [
      `--disable-extensions-except=${EXT_DIR}`,
      `--load-extension=${EXT_DIR}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--window-size=1440,900',
    ],
  });

  try {
    let [sw] = ctx.serviceWorkers();
    if (!sw) sw = await ctx.waitForEvent('serviceworker', { timeout: 15000 });
    const extId = sw.url().match(/chrome-extension:\/\/([^/]+)/)[1];
    const page = await ctx.newPage();
    await page.setViewportSize({ width: 1440, height: 900 });
    const cdp = await ctx.newCDPSession(page);

    await page.goto(`chrome-extension://${extId}/newtab.html`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-testid="tabscape-root"]');
    if (await page.locator('[data-testid="onboarding-modal"]').isVisible()) {
      await page.click('button:has-text("Skip setup")');
      await page.waitForSelector('[data-testid="onboarding-modal"]', { state: 'detached' });
    }
    // Wait briefly so idle preloads (in v2.1.0) have a chance to warm up
    await page.waitForTimeout(750);

    // Measure long tasks & frame timings via PerformanceObserver
    await page.evaluate(() => {
      window.__tsLongTasks = [];
      try {
        const obs = new PerformanceObserver((list) => {
          for (const e of list.getEntries()) {
            window.__tsLongTasks.push({ name: e.name, duration: Math.round(e.duration) });
          }
        });
        obs.observe({ entryTypes: ['longtask'] });
      } catch {
        // ignore if unsupported
      }
    });

    const measurePanel = async (buttonSelector, panelSelector, contentSelector) => {
      // First click (cold)
      const t0 = performance.now();
      await page.click(buttonSelector);
      await page.waitForSelector(panelSelector);
      if (contentSelector) await page.waitForSelector(contentSelector);
      const firstOpenMs = Number((performance.now() - t0).toFixed(1));
      await page.keyboard.press('Escape');
      await page.waitForSelector(panelSelector, { state: 'detached' });

      // 20 rapid open/close cycles
      const cycles = [];
      for (let i = 0; i < 20; i++) {
        const s = performance.now();
        await page.click(buttonSelector);
        await page.waitForSelector(panelSelector);
        if (contentSelector) await page.waitForSelector(contentSelector);
        cycles.push(performance.now() - s);
        await page.keyboard.press('Escape');
        await page.waitForSelector(panelSelector, { state: 'detached' });
      }
      const sorted = cycles.slice().sort((a, b) => a - b);
      const avgMs = Number((cycles.reduce((a, b) => a + b, 0) / cycles.length).toFixed(1));
      const p95Ms = Number(sorted[18].toFixed(1));
      return { firstOpenMs, avg20Ms: avgMs, p95Ms };
    };

    // Reveal Dual-Edge Navigation panel cleanly via its accessible left edge trigger, pin it, and expand Productivity
    await page.click('[data-testid="edge-nav-trigger-left"]');
    await page.waitForFunction(
      () => document.querySelector('[data-testid="edge-navigation-root"]')?.getAttribute('data-edge-visible') === 'true'
    );
    await page.click('[data-testid="edge-nav-pin-toggle"]');
    await page.click('[data-testid="nav-category-trigger-productivity"]');
    await page.waitForTimeout(240);

    const heapBefore = await page.evaluate(() =>
      performance.memory ? Number((performance.memory.usedJSHeapSize / 1048576).toFixed(2)) : null
    );

    const notes = await measurePanel(
      '[data-testid="edge-nav-dock"] button[aria-label="Quick Notes panel"]',
      '[data-testid="capsule-panel-notes"]',
      '[data-testid="capsule-panel-notes"] button'
    );
    const calendar = await measurePanel(
      '[data-testid="edge-nav-dock"] button[aria-label="Calendar panel"]',
      '[data-testid="capsule-panel-calendar"]',
      '[data-testid="capsule-panel-calendar"] button:has-text("Today")'
    );
    const tasks = await measurePanel(
      '[data-testid="edge-nav-dock"] button[aria-label="Tasks panel"]',
      '[data-testid="capsule-panel-tasks"]',
      '[data-testid="capsule-panel-tasks"] input'
    );

    // Optional Google panels (present in v2.1.0+)
    let googleApps = null;
    let googleAccount = null;
    if (await page.locator('button[aria-label="Google Apps"]').count()) {
      googleApps = await measurePanel(
        'button[aria-label="Google Apps"]',
        '[data-testid="google-apps-launcher"]',
        '[data-testid="google-apps-launcher"] a'
      );
    }
    if (await page.locator('button[aria-label="Google Account"]').count()) {
      googleAccount = await measurePanel(
        'button[aria-label="Google Account"]',
        '[data-testid="google-account-popover"]',
        '[data-testid="google-account-popover"] a'
      );
    }

    // Also measure under 4x CPU throttling (mid-range laptop simulation)
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const tThrot = performance.now();
    await page.click('[data-testid="edge-nav-dock"] button[aria-label="Calendar panel"]');
    await page.waitForSelector('[data-testid="capsule-panel-calendar"] button:has-text("Today")');
    const calendarCpu4xMs = Number((performance.now() - tThrot).toFixed(1));
    await page.keyboard.press('Escape');
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });

    const heapAfter = await page.evaluate(() =>
      performance.memory ? Number((performance.memory.usedJSHeapSize / 1048576).toFixed(2)) : null
    );
    const longTasks = await page.evaluate(() => window.__tsLongTasks || []);

    console.log(
      JSON.stringify(
        {
          notes,
          calendar,
          tasks,
          googleApps,
          googleAccount,
          calendarCpu4xMs,
          heapBeforeMb: heapBefore,
          heapAfterMb: heapAfter,
          longTasksCount: longTasks.length,
          longTasks,
        },
        null,
        2
      )
    );
  } finally {
    await ctx.close().catch(() => {});
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
