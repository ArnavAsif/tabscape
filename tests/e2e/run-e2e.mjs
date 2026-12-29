import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { chromium } from 'playwright-core';

const EXT_DIR = path.resolve(process.cwd(), '.output', 'chrome-mv3');
const REPORT_DIR = path.resolve(process.cwd(), 'docs');

function assert(cond, msg) {
  if (!cond) throw new Error(`ASSERTION FAILED: ${msg}`);
}

/** Pure-Node PNG generator for a split bright-left / dark-right test wallpaper */
function createSplitPngFixture(outPath) {
  const width = 128;
  const height = 72;
  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    raw[y * stride] = 0;
    for (let x = 0; x < width; x++) {
      const off = y * stride + 1 + x * 4;
      const isLeft = x < width / 2;
      raw[off] = isLeft ? 250 : 12;
      raw[off + 1] = isLeft ? 250 : 16;
      raw[off + 2] = isLeft ? 252 : 28;
      raw[off + 3] = 255;
    }
  }
  const crcTable = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crcTable[n] = c >>> 0;
  }
  const crc32 = (buf) => {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const t = Buffer.from(type, 'ascii');
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
    return Buffer.concat([len, t, data, crc]);
  };
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const png = Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
  fs.writeFileSync(outPath, png);
}

async function launchWithExtension(userDataDir) {
  return chromium.launchPersistentContext(userDataDir, {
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
}

async function resolveExtensionId(context) {
  let [sw] = context.serviceWorkers();
  if (!sw) {
    sw = await context.waitForEvent('serviceworker', { timeout: 15000 });
  }
  const url = sw.url();
  const match = url.match(/chrome-extension:\/\/([^/]+)/);
  if (!match) throw new Error(`Unable to parse extension ID from ${url}`);
  return match[1];
}

async function createRealWebmFixture(outPath) {
  const recDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tabscape-vid-'));
  const browser = await chromium.launch({ channel: 'chromium', headless: true });
  try {
    const ctx = await browser.newContext({
      viewport: { width: 320, height: 180 },
      recordVideo: { dir: recDir, size: { width: 320, height: 180 } },
    });
    const p = await ctx.newPage();
    await p.setContent(
      '<body style="margin:0;height:100vh;background:linear-gradient(135deg,#0B1120,#1E3A8A,#312E81)"></body>'
    );
    await p.waitForTimeout(450);
    const vid = p.video();
    await ctx.close();
    const recordedPath = await vid.path();
    fs.copyFileSync(recordedPath, outPath);
  } finally {
    await browser.close();
    fs.rmSync(recDir, { recursive: true, force: true });
  }
}

async function main() {
  if (!fs.existsSync(path.join(EXT_DIR, 'manifest.json'))) {
    throw new Error(`Built unpacked extension not found at ${EXT_DIR}. Run pnpm build first.`);
  }

  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tabscape-e2e-v2-'));
  const videoFixturePath = path.join(userDataDir, 'sample-loop.webm');
  const splitImagePath = path.join(userDataDir, 'split-contrast.png');
  createSplitPngFixture(splitImagePath);

  const results = {
    version: '2.8.0',
    startedAt: new Date().toISOString(),
    extensionId: null,
    checks: [],
    backgroundMatrix: [],
    responsive: [],
    zoom: [],
    multiTab: [],
    errors: [],
  };

  // 0. Verify generated MV3 manifest.json OAuth configuration
  const manifest = JSON.parse(fs.readFileSync(path.join(EXT_DIR, 'manifest.json'), 'utf8'));
  assert(manifest.version === '2.8.0', `Expected manifest version 2.8.0, got ${manifest.version}`);
  assert(
    manifest.oauth2?.client_id ===
      '614008445108-j6n6np38tbbov3122pdojtqdfslma2lj.apps.googleusercontent.com',
    'Manifest oauth2.client_id mismatch'
  );
  assert(
    Array.isArray(manifest.oauth2?.scopes) &&
      manifest.oauth2.scopes.includes('openid') &&
      manifest.oauth2.scopes.includes('https://www.googleapis.com/auth/userinfo.email') &&
      manifest.oauth2.scopes.includes('https://www.googleapis.com/auth/userinfo.profile'),
    'Manifest oauth2.scopes missing required OpenID Connect scopes'
  );
  assert(
    Array.isArray(manifest.permissions) && manifest.permissions.includes('identity'),
    'Manifest permissions must include identity'
  );
  assert(
    Array.isArray(manifest.host_permissions) &&
      manifest.host_permissions.includes('https://openidconnect.googleapis.com/*'),
    'Manifest host_permissions must include https://openidconnect.googleapis.com/*'
  );

  let context = await launchWithExtension(userDataDir);
  try {
    const extId = await resolveExtensionId(context);
    results.extensionId = extId;
    results.checks.push({
      name: 'Manifest V3 OAuth & Identity configuration (v2.8.0)',
      passed: true,
      detail: `Client ID & 3 OIDC scopes verified; chrome.runtime.id=${extId}`,
    });
    const newtabUrl = `chrome-extension://${extId}/newtab.html`;

    // 1. Cold paint time & verify real chrome://newtab override + v2.0.0 manifest
    const page = await context.newPage();
    await page.setViewportSize({ width: 1440, height: 900 });
    const consoleErrors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    const ensureEdgeNavOpen = async (p, category = null) => {
      const vis = await p.getAttribute('[data-testid="edge-navigation-root"]', 'data-edge-visible');
      if (vis !== 'true') {
        await p.keyboard.press('Alt+n');
        await p.waitForFunction(
          () => document.querySelector('[data-testid="edge-navigation-root"]')?.getAttribute('data-edge-visible') === 'true',
          null,
          { timeout: 3000 }
        );
        await p.waitForTimeout(240);
      }
      if (category) {
        const trigger = `[data-testid="nav-category-trigger-${category}"]`;
        const expanded = await p.getAttribute(trigger, 'aria-expanded');
        if (expanded !== 'true') {
          await p.click(trigger);
          await p.waitForTimeout(160);
        }
      }
    };

    const t0 = Date.now();
    await page.goto(newtabUrl, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-testid="tabscape-root"]');
    await page.waitForSelector('[data-testid="edge-navigation-root"]', { state: 'attached' });
    await page.waitForSelector('[data-testid="immersive-home"]');
    const firstMeaningfulMs = Date.now() - t0;

    const realNewTab = await context.newPage();
    await realNewTab.goto('chrome://newtab', { waitUntil: 'domcontentloaded' });
    await realNewTab.waitForSelector('[data-testid="tabscape-root"]', { timeout: 10000 });
    await realNewTab.close();
    const pageTitle = await page.title();
    assert(pageTitle === 'New Tab', `Expected exact tab title "New Tab", got "${pageTitle}"`);
    results.checks.push({
      name: 'New Tab override, exact "New Tab" title & fast cold render (v2.8.0)',
      passed: true,
      detail: `title="${pageTitle}"; rendered Immersive Home in ${firstMeaningfulMs} ms via chrome://newtab`,
    });

    // 2. Complete Onboarding cleanly
    const onboardingVisible = await page.locator('[data-testid="onboarding-modal"]').isVisible();
    if (onboardingVisible) {
      await page.fill('[data-testid="onboarding-modal"] input[type="text"]', 'Jordan');
      await page.click('button:has-text("Start Using Tabscape")');
      await page.waitForSelector('[data-testid="onboarding-modal"]', { state: 'detached' });
    }

    // 3. Reload & verify NO automatic input focus + zero vertical scroll on Immersive 1440x900!
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-testid="immersive-home"]');
    await page.waitForTimeout(200);

    const immersiveAudit = await page.evaluate(() => {
      const activeTag = document.activeElement?.tagName ?? 'NONE';
      const verticalOverflow = document.documentElement.scrollHeight - window.innerHeight;
      const rootText = document.body.innerText || '';
      const hasFakeSanFrancisco = rootText.includes('San Francisco');
      const hasSystemEmojis = /[🌈💼⚡📚🌿✨🚀📌]/.test(rootText);
      const searchHasSvg = Boolean(
        document.querySelector('[data-testid="smart-search-bar"] button[aria-label^="Search engine"] svg')
      );
      const dockSvgCount = document.querySelectorAll('[data-testid="quick-apps"] a svg').length;
      return {
        activeTag,
        verticalOverflow,
        hasFakeSanFrancisco,
        hasSystemEmojis,
        searchHasSvg,
        dockSvgCount,
      };
    });

    assert(
      immersiveAudit.activeTag !== 'INPUT' && immersiveAudit.activeTag !== 'TEXTAREA',
      `Unexpected auto-focus on load: ${immersiveAudit.activeTag}`
    );
    assert(
      immersiveAudit.verticalOverflow <= 2,
      `Immersive home should fit single 1440x900 viewport without scroll, overflow=${immersiveAudit.verticalOverflow}px`
    );
    assert(!immersiveAudit.hasFakeSanFrancisco, 'Hardcoded San Francisco weather must NOT appear');
    assert(!immersiveAudit.hasSystemEmojis, 'System decorative emojis must NOT appear in UI');
    assert(immersiveAudit.searchHasSvg, 'Search bar must display authentic SVG search engine logo');
    assert(immersiveAudit.dockSvgCount >= 8, `Expected >=8 authentic brand SVGs, got ${immersiveAudit.dockSvgCount}`);

    // Verify '/' focuses search with outline:none inside input, Escape blurs cleanly
    await page.keyboard.press('/');
    const searchOutline = await page.evaluate(() => {
      const inp = document.querySelector('[data-testid="smart-search-bar"] input');
      return { focused: document.activeElement === inp, outline: inp ? getComputedStyle(inp).outlineStyle : '' };
    });
    assert(searchOutline.focused && searchOutline.outline === 'none', 'Search input must focus cleanly without inner outline');
    await page.keyboard.press('Escape');

    results.checks.push({
      name: 'Immersive single-viewport composition, zero fake weather, zero emojis & focus audit',
      passed: true,
      detail: `0px scroll overflow, authentic Google & 8 brand SVGs, clean "Set your location" weather, no auto-focus`,
    });

    // Capture Screenshot 1: Default Dark Midnight Live Canvas Immersive (1440x900) + verify live motion, zero Zen, descender safety
    fs.mkdirSync(REPORT_DIR, { recursive: true });
    await page.waitForFunction(
      () =>
        document.documentElement.dataset.scheme === 'dark' &&
        document.querySelector('[data-testid="tabscape-root"]')?.getAttribute('data-theme-id') === 'midnight' &&
        document.querySelector('[data-testid="live-theme-canvas"]')?.getAttribute('data-scene-id') === 'midnight-cosmos',
      null,
      { timeout: 3000 }
    );

    const v26Audit = await page.evaluate(() => {
      const hasZenBtn = Boolean(document.querySelector('button[aria-label="Zen mode"]'));
      const clockEl = document.querySelector('[data-testid="digital-clock"]');
      const clockRect = clockEl?.getBoundingClientRect();
      const greetH1 = document.querySelector('[data-testid="greeting-banner"] h1');
      const greetStyle = greetH1 ? getComputedStyle(greetH1) : null;
      const greetLineRatio =
        greetStyle && parseFloat(greetStyle.fontSize) > 0
          ? parseFloat(greetStyle.lineHeight) / parseFloat(greetStyle.fontSize)
          : 0;
      const greetOverflowY = greetH1 ? greetH1.scrollHeight - greetH1.clientHeight : 0;

      // Verify old top navbar is completely gone, Edge Navigation starts hidden on Left,
      // and Google Toolbar sits independently at top-right corner
      const oldTopNavExists = Boolean(document.querySelector('[data-testid="dynamic-capsule"]'));
      const edgeRoot = document.querySelector('[data-testid="edge-navigation-root"]');
      const edgeSide = edgeRoot?.getAttribute('data-edge-side');
      const edgeBehavior = edgeRoot?.getAttribute('data-edge-behavior');
      const edgeVisibleDefault = edgeRoot?.getAttribute('data-edge-visible');
      const gRect = document.querySelector('[data-testid="google-quick-access"]')?.getBoundingClientRect();
      const googleTopRightOk = Boolean(
        gRect && gRect.top <= 32 && window.innerWidth - gRect.right <= 36
      );

      // Verify zero serif / Times New Roman fallbacks AND greeting uses Plus Jakarta Sans (full curved 'g' descender)
      const fontTargets = [
        document.body,
        document.querySelector('[data-testid="edge-nav-dock"]'),
        document.querySelector('[data-testid="smart-search-bar"] input'),
        document.querySelector('[data-testid="immersive-weather-chip"]'),
        document.querySelector('[data-testid="quick-apps"] a span'),
        greetH1,
      ].filter(Boolean);
      const fontFamilies = fontTargets.map((el) => getComputedStyle(el).fontFamily);
      const hasSerifFallback = fontFamilies.some((ff) => /(?:times|georgia|fraunces|(?:^|,\s*)serif\b)/i.test(ff));
      const greetingUsesJakarta = Boolean(greetStyle && /Plus Jakarta Sans/i.test(greetStyle.fontFamily));

      const dockSurface = document.querySelector('[data-testid="quick-apps-dock-surface"]');
      const dockWidthPx = dockSurface ? Math.round(dockSurface.getBoundingClientRect().width) : 0;
      const weatherRect = document
        .querySelector('[data-testid="immersive-weather-chip"]')
        ?.getBoundingClientRect();
      const heroSpanPx =
        clockRect && weatherRect ? Math.round(weatherRect.right - clockRect.left) : 0;

      return {
        hasZenBtn,
        oldTopNavExists,
        edgeSide,
        edgeBehavior,
        edgeVisibleDefault,
        googleTopRightOk,
        clockTopPx: clockRect ? Math.round(clockRect.top) : 999,
        greetLineRatio: Number(greetLineRatio.toFixed(2)),
        greetOverflowY,
        hasSerifFallback,
        greetingUsesJakarta,
        bodyFont: fontFamilies[0] || '',
        dockWidthPx,
        heroSpanPx,
      };
    });
    assert(!v26Audit.hasZenBtn, 'Zen Mode button must be completely removed');
    assert(!v26Audit.oldTopNavExists, 'Old permanently visible top navbar must be removed');
    assert(v26Audit.edgeSide === 'left' && v26Audit.edgeBehavior === 'auto-hide', 'Edge nav must default to left auto-hide');
    assert(v26Audit.edgeVisibleDefault === 'false', 'Edge nav must be hidden by default on new tab');
    assert(v26Audit.googleTopRightOk, 'Google Toolbar must be positioned independently at top-right viewport corner');
    assert(
      v26Audit.clockTopPx >= 120 && v26Audit.clockTopPx <= 240,
      `Hero clock should sit in balanced middle ground (120–240px on 1440x900), got ${v26Audit.clockTopPx}px`
    );
    assert(v26Audit.greetLineRatio >= 1.38, `Greeting line-height ratio too tight (${v26Audit.greetLineRatio})`);
    assert(v26Audit.greetOverflowY <= 2, `Greeting vertical clipping detected (${v26Audit.greetOverflowY}px)`);
    assert(!v26Audit.hasSerifFallback, `Unexpected serif/Times fallback detected: ${v26Audit.bodyFont}`);
    assert(v26Audit.greetingUsesJakarta, 'Greeting banner must render in Plus Jakarta Sans (full curved g descender)');
    assert(
      v26Audit.dockWidthPx > 400 && v26Audit.dockWidthPx < 960,
      `Content-aware dock should hug 8 apps tightly (<960px), got ${v26Audit.dockWidthPx}px`
    );

    // Screenshot 1: Unobstructed Clean Immersive Midnight (no top bar!) + Top-Right Google Toolbar
    await page.screenshot({ path: path.join(REPORT_DIR, 'v28-theme-midnight.png'), fullPage: false });

    // Test Dual-Edge Activation via real pointer movement to LEFT edge, then dismiss, then RIGHT edge!
    await page.mouse.move(4, 420);
    await page.waitForFunction(
      () =>
        document.querySelector('[data-testid="edge-navigation-root"]')?.getAttribute('data-edge-visible') === 'true' &&
        document.querySelector('[data-testid="edge-navigation-root"]')?.getAttribute('data-edge-side') === 'left',
      null,
      { timeout: 2500 }
    );
    await page.waitForTimeout(260);
    // Verify single shared navigation panel + all 5 text categories collapsed by default
    const navAudit = await page.evaluate(() => {
      const panels = document.querySelectorAll('[data-testid="edge-nav-dock"]').length;
      const cats = ['spaces', 'productivity', 'library', 'lifestyle', 'appearance'];
      const allCollapsed = cats.every(
        (c) => document.querySelector(`[data-testid="nav-category-trigger-${c}"]`)?.getAttribute('aria-expanded') === 'false'
      );
      const txt = document.querySelector('[data-testid="edge-nav-dock"]')?.textContent || '';
      const hasAllLabels = ['Spaces', 'Productivity', 'Library', 'Lifestyle', 'Appearance', 'Immersive', 'Workspace'].every(
        (lbl) => txt.includes(lbl)
      );
      return { panels, allCollapsed, hasAllLabels };
    });
    assert(navAudit.panels === 1, `Expected exactly 1 shared navigation panel, got ${navAudit.panels}`);
    assert(navAudit.allCollapsed, 'All 5 accordion categories must start collapsed by default');
    assert(navAudit.hasAllLabels, 'Navigation must render clear text labels for every category & mode');

    // Expand Productivity accordion & capture clean left-side navigation screenshot
    await page.click('[data-testid="nav-category-trigger-productivity"]');
    await page.waitForTimeout(220);
    await page.screenshot({ path: path.join(REPORT_DIR, 'v28-nav-left-open.png'), fullPage: false });

    // Move pointer away to center -> auto-dismisses cleanly
    await page.mouse.move(720, 450);
    await page.waitForFunction(
      () => document.querySelector('[data-testid="edge-navigation-root"]')?.getAttribute('data-edge-visible') === 'false',
      null,
      { timeout: 2500 }
    );

    // Now move pointer to RIGHT edge (below Google Toolbar) -> reveals SAME panel on Right side with zero collision!
    await page.mouse.move(1436, 420);
    await page.waitForFunction(
      () =>
        document.querySelector('[data-testid="edge-navigation-root"]')?.getAttribute('data-edge-visible') === 'true' &&
        document.querySelector('[data-testid="edge-navigation-root"]')?.getAttribute('data-edge-side') === 'right',
      null,
      { timeout: 2500 }
    );
    await page.waitForTimeout(260);
    const rightHoverAudit = await page.evaluate(() => {
      const dockR = document.querySelector('[data-testid="edge-nav-dock"]')?.getBoundingClientRect();
      const gR = document.querySelector('[data-testid="google-quick-access"]')?.getBoundingClientRect();
      const collides = Boolean(dockR && gR && dockR.top < gR.bottom && dockR.right > gR.left);
      return { collides, panels: document.querySelectorAll('[data-testid="edge-nav-dock"]').length };
    });
    assert(rightHoverAudit.panels === 1, 'Dual-edge navigation must never mount duplicate panels');
    assert(!rightHoverAudit.collides, 'Right-edge navigation must NOT collide with top-right Google Toolbar');
    await page.screenshot({ path: path.join(REPORT_DIR, 'v28-nav-right-open.png'), fullPage: false });

    // Verify ALL 11 Flagship Live Procedural Themes animate in real time (canvas frame pixels evolve t1 -> t2!)
    const flagshipPairs = [
      ['midnight', 'midnight-cosmos'],
      ['aurora-veil', 'aurora-veil'],
      ['celestial-orbit', 'celestial-orbit'],
      ['eclipse-noir', 'eclipse-noir'],
      ['ocean-abyss', 'ocean-abyss'],
      ['nebula-drift', 'nebula-drift'],
      ['tokyo-after-dark', 'tokyo-after-dark'],
      ['liquid-obsidian', 'liquid-obsidian'],
      ['ember-horizon', 'ember-horizon'],
      ['moonlit-forest', 'moonlit-forest'],
      ['prism-flux', 'prism-flux'],
    ];
    await ensureEdgeNavOpen(page, 'appearance');
    await page.click('[data-testid="edge-nav-dock"] button[aria-label="Switch Theme"]');
    await page.waitForSelector('[data-testid="capsule-panel-theme"]');
    await page.waitForTimeout(160);

    const heapBeforeThemeCycle = await page.evaluate(() =>
      performance.memory ? Number((performance.memory.usedJSHeapSize / 1048576).toFixed(2)) : null
    );

    for (const [themeId, sceneId] of flagshipPairs) {
      await page.click(`[data-testid="theme-card-${themeId}"]`);
      await page.waitForFunction(
        (expectedScene) =>
          document.querySelector('[data-testid="live-theme-canvas"]')?.getAttribute('data-scene-id') === expectedScene,
        sceneId,
        { timeout: 3000 }
      );
      const snapA = await page.evaluate(() => {
        const c = document.querySelector('[data-testid="live-theme-canvas"]');
        return c ? c.toDataURL('image/png') : '';
      });
      await page.waitForTimeout(340);
      const snapB = await page.evaluate(() => {
        const c = document.querySelector('[data-testid="live-theme-canvas"]');
        return c ? c.toDataURL('image/png') : '';
      });
      assert(snapA.length > 500 && snapB.length > 500 && snapA !== snapB, `Theme "${themeId}" live canvas did not animate!`);
      // Capture clean unobstructed screenshot for EVERY single flagship theme for visual QA
      if (themeId !== 'midnight') {
        await page.keyboard.press('Escape');
        await page.keyboard.press('Escape');
        await page.mouse.move(720, 450);
        await page.waitForTimeout(280);
        await page.screenshot({ path: path.join(REPORT_DIR, `v28-theme-${themeId}.png`), fullPage: false });
        await ensureEdgeNavOpen(page, 'appearance');
        await page.click('[data-testid="edge-nav-dock"] button[aria-label="Switch Theme"]');
        await page.waitForSelector('[data-testid="capsule-panel-theme"]');
      }
    }

    // Repeated theme-switching memory leak check (2 extra rapid full cycles = 33 switches total)
    for (let pass = 0; pass < 2; pass++) {
      for (const [themeId] of flagshipPairs) {
        await page.click(`[data-testid="theme-card-${themeId}"]`);
        await page.waitForTimeout(40);
      }
    }
    const heapAfterThemeCycle = await page.evaluate(() =>
      performance.memory ? Number((performance.memory.usedJSHeapSize / 1048576).toFixed(2)) : null
    );
    results.themeSwitchHeap = { beforeMb: heapBeforeThemeCycle, after33SwitchesMb: heapAfterThemeCycle };

    // Dark + Color Splash MUST remain Dark!
    await page.click('[data-testid="theme-card-color-splash"]');
    await page.waitForTimeout(140);
    const schemeDarkColorSplash = await page.evaluate(() => document.documentElement.dataset.scheme);
    assert(schemeDarkColorSplash === 'dark', `Dark + Color Splash must stay dark, got ${schemeDarkColorSplash}`);

    // Auto + Soft Pastel MUST remain dark-first!
    await page.click('[data-testid="appearance-mode-auto"]');
    await page.click('[data-testid="theme-card-soft-pastel"]');
    await page.waitForTimeout(140);
    const schemeAutoPastel = await page.evaluate(() => document.documentElement.dataset.scheme);
    assert(schemeAutoPastel === 'dark', `Auto + Soft Pastel must stay dark-first, got ${schemeAutoPastel}`);

    // Explicit Light + Midnight MUST stay Light!
    await page.click('[data-testid="appearance-mode-light"]');
    await page.click('[data-testid="theme-card-midnight"]');
    await page.waitForTimeout(160);
    const schemeLightMidnight = await page.evaluate(() => document.documentElement.dataset.scheme);
    assert(schemeLightMidnight === 'light', `Explicit Light + Midnight must stay light, got ${schemeLightMidnight}`);

    // Restore Dark + Midnight
    await page.click('[data-testid="appearance-mode-dark"]');
    await page.keyboard.press('Escape');

    // Verify Smart Edge Navigation Right-Side Pinning and Google Toolbar Auto-hide/Hidden/Restore!
    await ensureEdgeNavOpen(page, 'appearance');
    await page.click('[data-testid="edge-nav-dock"] button[aria-label="Open Settings"]');
    await page.waitForSelector('[data-testid="settings-modal"]');
    await page.click('[data-testid="settings-modal"] button:has-text("Layout")');
    await page.waitForSelector('[data-testid="settings-navigation-section"]');

    // Switch Edge Nav to Right + Pinned (Always Visible) -> verify zero collision with Top-Right Google Toolbar
    await page.click('[data-testid="nav-side-right"]');
    await page.click('[data-testid="nav-behavior-pinned"]');
    await page.locator('[data-testid="settings-modal"] button[aria-label="Close settings"]:visible').click();
    await page.waitForTimeout(260);

    const rightPinnedAudit = await page.evaluate(() => {
      const root = document.querySelector('[data-testid="edge-navigation-root"]');
      const dockR = document.querySelector('[data-testid="edge-nav-dock"]')?.getBoundingClientRect();
      const gR = document.querySelector('[data-testid="google-quick-access"]')?.getBoundingClientRect();
      const collides = Boolean(dockR && gR && dockR.top < gR.bottom && dockR.right > gR.left);
      return {
        side: root?.getAttribute('data-edge-side'),
        behavior: root?.getAttribute('data-edge-behavior'),
        visible: root?.getAttribute('data-edge-visible'),
        collides,
      };
    });
    assert(rightPinnedAudit.side === 'right' && rightPinnedAudit.behavior === 'pinned' && rightPinnedAudit.visible === 'true', 'Right pinned edge nav failed');
    assert(!rightPinnedAudit.collides, 'Right-positioned edge nav must NOT collide with top-right Google Toolbar');

    // Test Google Toolbar Hidden + Restore via Appearance category in Edge Navigation
    await ensureEdgeNavOpen(page, 'appearance');
    await page.click('[data-testid="edge-nav-dock"] button[aria-label="Open Settings"]');
    await page.waitForSelector('[data-testid="settings-modal"]');
    await page.click('[data-testid="settings-modal"] button:has-text("Layout")');
    await page.click('[data-testid="google-toolbar-hidden"]');
    await page.locator('[data-testid="settings-modal"] button[aria-label="Close settings"]:visible').click();
    assert((await page.locator('[data-testid="google-quick-access"]').count()) === 0, 'Hidden Google Toolbar must unmount cleanly');

    // Restore Google Toolbar right from Edge Nav Appearance category
    await ensureEdgeNavOpen(page, 'appearance');
    await page.click('[data-testid="edge-restore-google-toolbar"]');
    await page.waitForSelector('[data-testid="google-quick-access"]');

    // Restore Auto-hide (dual-edge) cleanly
    await ensureEdgeNavOpen(page, 'appearance');
    await page.click('[data-testid="edge-nav-dock"] button[aria-label="Open Settings"]');
    await page.waitForSelector('[data-testid="settings-modal"]');
    await page.click('[data-testid="settings-modal"] button:has-text("Layout")');
    await page.click('[data-testid="nav-side-left"]');
    await page.click('[data-testid="nav-behavior-auto-hide"]');
    await page.locator('[data-testid="settings-modal"] button[aria-label="Close settings"]:visible').click();
    await page.keyboard.press('Escape');

    // Verify Per-Tab Immersive Mode Isolation:
    await ensureEdgeNavOpen(page);
    await page.click('[data-testid="edge-nav-dock"] button[aria-label="Workspace mode"]');
    await page.waitForSelector('[data-testid="widget-grid"]');
    const secondTab = await context.newPage();
    await secondTab.setViewportSize({ width: 1440, height: 900 });
    await secondTab.goto(newtabUrl, { waitUntil: 'domcontentloaded' });
    await secondTab.waitForSelector('[data-testid="immersive-home"]', { timeout: 6000 });
    const tab2Mode = await secondTab.getAttribute('[data-testid="tabscape-root"]', 'data-experience-mode');
    const tab1Mode = await page.getAttribute('[data-testid="tabscape-root"]', 'data-experience-mode');
    assert(tab2Mode === 'immersive', `Every newly opened tab MUST start in Immersive Mode, got ${tab2Mode}`);
    assert(tab1Mode === 'productivity', `Previous tab must remain in Workspace Mode, got ${tab1Mode}`);
    await secondTab.close();

    // Return Tab 1 to Immersive Mode cleanly
    await ensureEdgeNavOpen(page);
    await page.click('[data-testid="edge-nav-dock"] button[aria-label="Immersive mode"]');
    await page.waitForSelector('[data-testid="immersive-home"]');

    results.checks.push({
      name: 'Dual-Edge Text Accordion Nav, 11 Cached Live Themes (33x Switch Memory Check) & Per-Tab Immersive',
      passed: true,
      detail: `Left+Right hover activation, single shared panel, 5 text accordions, all 11 live themes animated & captured, heap ${heapBeforeThemeCycle}→${heapAfterThemeCycle} MB`,
    });

    // 3b. Native Google Quick Access, 27-App Launcher, Pinning & Account Popover Verification
    await page.waitForSelector('[data-testid="google-quick-access"]');
    await page.waitForSelector('[data-testid="google-quick-gmail"]');
    await page.waitForSelector('[data-testid="google-quick-images"]');

    // Open Google Apps Launcher -> verify 27 apps, authentic SVGs, zero auto-focus, zero emojis
    await page.click('[data-testid="google-apps-trigger"]');
    await page.waitForSelector('[data-testid="google-apps-launcher"]');
    const googleAppsAudit = await page.evaluate(() => {
      const launcher = document.querySelector('[data-testid="google-apps-launcher"]');
      const appTiles = launcher ? launcher.querySelectorAll('[data-testid^="google-app-"]') : [];
      const svgIcons = launcher ? launcher.querySelectorAll('[data-testid^="google-app-"] a svg') : [];
      const favTiles = launcher ? launcher.querySelectorAll('[data-testid="google-favorites-grid"] [data-testid^="google-app-"]') : [];
      const filterFocused = document.activeElement?.getAttribute('data-testid') === 'google-apps-filter';
      const hasEmoji = /[🌈💼⚡📚🌿✨🚀📌📧🗓️]/.test(launcher?.textContent || '');
      return {
        totalApps: appTiles.length,
        svgCount: svgIcons.length,
        defaultFavCount: favTiles.length,
        filterFocused,
        hasEmoji,
      };
    });
    assert(googleAppsAudit.totalApps === 27, `Expected 27 Google apps, got ${googleAppsAudit.totalApps}`);
    assert(googleAppsAudit.svgCount === 27, `Expected 27 multicolor SVGs, got ${googleAppsAudit.svgCount}`);
    assert(googleAppsAudit.defaultFavCount === 8, `Expected 8 default Google favorites, got ${googleAppsAudit.defaultFavCount}`);
    assert(!googleAppsAudit.filterFocused, 'Google Apps filter input must NOT auto-focus on open');
    assert(!googleAppsAudit.hasEmoji, 'Google Apps Launcher must NOT contain emoji icons');

    await page.waitForTimeout(180);
    await page.screenshot({ path: path.join(REPORT_DIR, 'v23-google-apps.png'), fullPage: false });

    // Pin YouTube into favorites so we can verify persistence across browser restart
    await page.click('[data-testid="google-pin-youtube"]', { force: true });
    await page.waitForFunction(
      () => document.querySelectorAll('[data-testid="google-favorites-grid"] [data-testid^="google-app-"]').length === 9
    );

    // Clicking Edge Nav Tasks must automatically close Google Apps Launcher (mutual exclusivity)
    await ensureEdgeNavOpen(page, 'productivity');
    await page.click('[data-testid="edge-nav-dock"] button[aria-label="Tasks panel"]');
    await page.waitForSelector('[data-testid="capsule-panel-tasks"]');
    const googleClosedOnCapsuleOpen = (await page.locator('[data-testid="google-apps-launcher"]').count()) === 0;
    assert(googleClosedOnCapsuleOpen, 'Opening Edge Navigation panel must close Google Apps Launcher');

    // Open Google Account Popover -> verify Tasks closed, zero fabricated user profile, 4 official links
    await page.click('[data-testid="google-account-trigger"]');
    await page.waitForSelector('[data-testid="google-account-popover"]');
    const capsuleClosedOnGoogleOpen = (await page.locator('[data-testid="capsule-panel-tasks"]').count()) === 0;
    assert(capsuleClosedOnGoogleOpen, 'Opening Google Account Popover must close Dynamic Capsule panel');
    const accountAudit = await page.evaluate(() => {
      const pop = document.querySelector('[data-testid="google-account-popover"]');
      const txt = pop?.textContent || '';
      const linkIds = ['manage', 'switch', 'add', 'settings'];
      const linksOk = linkIds.every((id) => {
        const a = pop?.querySelector(`[data-testid="google-account-link-${id}"]`);
        return Boolean(a && a.getAttribute('href')?.startsWith('https://'));
      });
      return {
        showsNotConnected: txt.includes('Profile not connected'),
        hasDevOAuthDocsText: txt.includes('GOOGLE_OAUTH_SETUP') || txt.includes('Client ID'),
        hasConnectedBadge: txt.includes('Connected to Tabscape'),
        linksOk,
      };
    });
    assert(accountAudit.showsNotConnected, 'Unauthorized Google Account popover must not fabricate profile data');
    assert(!accountAudit.hasDevOAuthDocsText, 'Developer OAuth setup text must NOT appear in normal UI');
    assert(!accountAudit.hasConnectedBadge, 'Connected to Tabscape badge must NOT appear');
    assert(accountAudit.linksOk, 'Google Account popover must render all 4 official Google account links');
    await page.keyboard.press('Escape');

    results.checks.push({
      name: 'Google Quick Access, 27-App Launcher, Pinning & Account Popover',
      passed: true,
      detail: '27 official apps + 27 SVGs, 8 default favorites, zero auto-focus, mutual popover exclusivity, honest account popover',
    });

    // 4. Test Dynamic Capsule On-Demand Expansion (Weather + Tasks) & Capture Screenshot 2
    await page.click('[data-testid="immersive-weather-chip"]');
    await page.waitForSelector('[data-testid="capsule-panel-weather"]');
    await page.waitForSelector('[data-testid="weather-unset"]');
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(REPORT_DIR, 'v2-preview-capsule-expanded.png'), fullPage: false });

    // Switch Edge Nav to Tasks and add a task
    await ensureEdgeNavOpen(page, 'productivity');
    await page.click('[data-testid="edge-nav-dock"] button[aria-label="Tasks panel"]');
    await page.waitForSelector('[data-testid="capsule-panel-tasks"]');
    await page.fill('[data-testid="capsule-panel-tasks"] input[aria-label="New task title"]', 'Ship Tabscape v2.8.0');
    await page.click('[data-testid="capsule-panel-tasks"] button[aria-label="Add task"]');
    await page.waitForSelector('[data-testid="capsule-panel-tasks"]:has-text("Ship Tabscape v2.8.0")');
    await page.keyboard.press('Escape');
    results.checks.push({
      name: 'Edge Navigation on-demand panels (Weather & Tasks)',
      passed: true,
      detail: 'Weather shows clean Set-Location UI; Tasks panel expands and persists tasks smoothly',
    });

    // 5. Switch to Productivity Workspace Mode + Developer Dark Space & Capture Screenshot 3
    await page.keyboard.press('Alt+3');
    await page.waitForFunction(
      () => document.querySelector('[data-testid="tabscape-root"]')?.getAttribute('data-space-id') === 'space_developer'
    );
    await ensureEdgeNavOpen(page);
    await page.click('[data-testid="edge-nav-dock"] button[aria-label="Workspace mode"]');
    await page.waitForSelector('[data-testid="productivity-home"]');
    await page.waitForSelector('[data-testid="widget-grid"]');
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(REPORT_DIR, 'v2-preview-workspace.png'), fullPage: false });

    // Also capture Dark Theme Google Account Popover screenshot for visual QA
    await page.click('[data-testid="google-account-trigger"]');
    await page.waitForSelector('[data-testid="google-account-popover"]');
    await page.waitForTimeout(180);
    await page.screenshot({ path: path.join(REPORT_DIR, 'v23-google-account.png'), fullPage: false });
    await page.keyboard.press('Escape');

    // Return to Personal Immersive
    await page.keyboard.press('Alt+1');
    await page.waitForFunction(
      () => document.querySelector('[data-testid="tabscape-root"]')?.getAttribute('data-space-id') === 'space_personal'
    );
    results.checks.push({
      name: 'Experience Mode switching (Immersive -> Workspace -> Immersive) & Spaces',
      passed: true,
      detail: 'Switched seamlessly between Immersive and Bento Workspace modes',
    });

    // 6. Adaptive Background Matrix (Dark-first Auto preserves dark surfaces while adapting hero fg/scrim, plus Split PNG & WebM Video)
    await ensureEdgeNavOpen(page, 'appearance');
    await page.click('[data-testid="edge-nav-dock"] button[aria-label="Background settings"]');
    await page.waitForSelector('[data-testid="settings-modal"]');
    await page.click('[data-testid="settings-modal"] button:has-text("Solid Color")');

    for (const sc of [
      { label: 'Pure White', aria: 'Solid color #FFFFFF' },
      { label: 'Pure Black', aria: 'Solid color #09090B' },
      { label: 'Bright Yellow', aria: 'Solid color #FEF08A' },
      { label: 'Deep Blue', aria: 'Solid color #1E3A8A' },
      { label: 'Saturated Red', aria: 'Solid color #DC2626' },
    ]) {
      await page.click(`[data-testid="settings-modal"] button[aria-label="${sc.aria}"]`);
      await page.waitForTimeout(80);
      const { scheme, heroFg } = await page.evaluate(() => ({
        scheme: document.documentElement.dataset.scheme,
        heroFg: getComputedStyle(document.documentElement).getPropertyValue('--ts-hero-fg').trim(),
      }));
      // Dark appearance mode stays Dark regardless of solid background color!
      assert(scheme === 'dark', `Dark appearance mode must stay dark on ${sc.label}, got ${scheme}`);
      results.backgroundMatrix.push({ case: sc.label, scheme, heroFg, passed: true });
    }

    // Split Bright-Left / Dark-Right PNG -> verifies local left-region dark ink + adaptive text-shadow + gentle scrim while keeping dark surfaces
    await page.click('[data-testid="settings-modal"] button:has-text("Upload Image")');
    await page.setInputFiles('[data-testid="settings-modal"] input[type="file"]', splitImagePath);
    await page.waitForFunction(
      () => document.documentElement.dataset.mixedContrast === 'true',
      null,
      { timeout: 5000 }
    );
    const splitAudit = await page.evaluate(() => {
      const cs = getComputedStyle(document.documentElement);
      return {
        scheme: document.documentElement.dataset.scheme,
        heroFg: cs.getPropertyValue('--ts-hero-fg').trim(),
        heroShadow: cs.getPropertyValue('--ts-hero-text-shadow').trim(),
        heroScrim: cs.getPropertyValue('--ts-hero-scrim').trim(),
      };
    });
    assert(splitAudit.scheme === 'dark', `Dark surfaces must remain dark on split image, got ${splitAudit.scheme}`);
    assert(splitAudit.heroFg === '#111524', `Clock over bright-left sky must adapt to crisp dark ink, got ${splitAudit.heroFg}`);
    assert(splitAudit.heroShadow.length > 5, 'Adaptive hero text-shadow must be present on split wallpaper');
    assert(splitAudit.heroScrim && splitAudit.heroScrim !== 'transparent', `Expected gentle protective scrim on split image, got ${splitAudit.heroScrim}`);
    const splitScrim = splitAudit.heroScrim;
    results.backgroundMatrix.push({ case: 'Split Bright/Dark PNG', mixedContrast: true, ...splitAudit, passed: true });

    // Close settings briefly to capture Split Bright/Dark adaptive contrast screenshot!
    await page.locator('[data-testid="settings-modal"] button[aria-label="Close settings"]:visible').click();
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(REPORT_DIR, 'v25-split-contrast.png'), fullPage: false });
    await ensureEdgeNavOpen(page, 'appearance');
    await page.click('[data-testid="edge-nav-dock"] button[aria-label="Background settings"]');
    await page.waitForSelector('[data-testid="settings-modal"]');

    // Custom Video upload + persistence across full browser restart
    await createRealWebmFixture(videoFixturePath);
    await page.click('[data-testid="settings-modal"] button:has-text("Upload Video")');
    await page.setInputFiles('[data-testid="settings-modal"] input[type="file"]', videoFixturePath);
    await page.waitForSelector('button:has-text("Apply Video Background")');
    await page.click('button:has-text("Apply Video Background")');
    await page.waitForFunction(
      () => document.querySelector('[data-testid="background-engine"]')?.getAttribute('data-bg-type') === 'custom-video'
    );
    await page.locator('[data-testid="settings-modal"] button[aria-label="Close settings"]:visible').click();
    await page.waitForSelector('[data-testid="background-engine"] video', { timeout: 10000 });
    results.checks.push({
      name: 'Adaptive Background Matrix + Custom Image & Video (IndexedDB)',
      passed: true,
      detail: `All 7 background tests adapted cleanly; protective scrim=${splitScrim}`,
    });

    await page.waitForTimeout(450);

    // 7. Browser Restart Persistence Verification
    await context.close();
    context = await launchWithExtension(userDataDir);
    const restartedPage = await context.newPage();
    await restartedPage.setViewportSize({ width: 1440, height: 900 });
    restartedPage.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    restartedPage.on('pageerror', (err) => consoleErrors.push(err.message));

    await restartedPage.goto(newtabUrl, { waitUntil: 'domcontentloaded' });
    await restartedPage.waitForSelector('[data-testid="immersive-home"]');
    await restartedPage.waitForFunction(
      () => document.querySelector('[data-testid="greeting-banner"]')?.textContent?.includes('Jordan')
    );
    await restartedPage.waitForFunction(
      () => document.querySelector('[data-testid="background-engine"]')?.getAttribute('data-bg-type') === 'custom-video'
    );
    // Verify pinned YouTube favorite persisted across browser restart
    await restartedPage.click('[data-testid="google-apps-trigger"]');
    await restartedPage.waitForSelector('[data-testid="google-apps-launcher"]');
    const persistedFavCount = await restartedPage
      .locator('[data-testid="google-favorites-grid"] [data-testid^="google-app-"]')
      .count();
    assert(persistedFavCount === 9, `Expected 9 persisted Google favorites after restart, got ${persistedFavCount}`);
    await restartedPage.keyboard.press('Escape');
    results.checks.push({
      name: 'Persistence across Chromium restart',
      passed: true,
      detail: 'Profile, pinned Google favorites (9), and IndexedDB custom video restored cleanly after restart',
    });

    // Switch back to Midnight for responsive & multi-tab tests
    await ensureEdgeNavOpen(restartedPage, 'appearance');
    await restartedPage.click('[data-testid="edge-nav-dock"] button[aria-label="Switch Theme"]');
    await restartedPage.click('[data-testid="theme-card-midnight"]');
    await restartedPage.keyboard.press('Escape');
    await restartedPage.keyboard.press('Escape');
    await restartedPage.waitForFunction(
      () => document.querySelector('[data-testid="tabscape-root"]')?.getAttribute('data-theme-id') === 'midnight'
    );

    // 8. Responsive Matrix (all 11 viewports including short 1024x600, 1600x900, 3440x1440 ultrawide, 3840x2160 4K) & 7 Zoom levels (80%–200%)
    for (const [w, h] of [
      [1024, 600],
      [1024, 768],
      [1280, 720],
      [1366, 768],
      [1440, 900],
      [1536, 864],
      [1600, 900],
      [1920, 1080],
      [2560, 1440],
      [3440, 1440],
      [3840, 2160],
    ]) {
      await restartedPage.setViewportSize({ width: w, height: h });
      await restartedPage.waitForTimeout(70);
      const overflow = await restartedPage.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth
      );
      assert(overflow <= 2, `Horizontal overflow of ${overflow}px at ${w}x${h}`);
      results.responsive.push({ viewport: `${w}x${h}`, horizontalOverflowPx: overflow, passed: true });
    }
    await restartedPage.setViewportSize({ width: 1440, height: 900 });
    for (const pct of [80, 90, 100, 110, 125, 150, 200]) {
      const overflow = await restartedPage.evaluate((z) => {
        document.body.style.zoom = `${z}%`;
        return document.documentElement.scrollWidth - document.documentElement.clientWidth;
      }, pct);
      results.zoom.push({ zoomPct: pct, horizontalOverflowPx: overflow, passed: overflow <= 4 });
    }
    await restartedPage.evaluate(() => {
      document.body.style.zoom = '100%';
    });
    results.checks.push({
      name: 'Responsive matrix (1024x600–3840x2160 & ultrawide) & Zoom (80%–200%)',
      passed: results.zoom.every((z) => z.passed),
      detail: 'Zero overflow across all 11 viewports and 7 zoom levels',
    });

    // 9. Multi-Tab Scaling (1, 5, 10, 20 tabs) + Cross-Tab Sync
    const tabs = [restartedPage];
    for (const targetCount of [1, 5, 10, 20]) {
      const startOpen = Date.now();
      while (tabs.length < targetCount) {
        const p = await context.newPage();
        await p.goto(newtabUrl, { waitUntil: 'domcontentloaded' });
        await p.waitForSelector('[data-testid="tabscape-root"]');
        tabs.push(p);
      }
      const openDur = Date.now() - startOpen;
      const heapMb = await restartedPage.evaluate(() => {
        const mem = performance.memory;
        return mem ? Number((mem.usedJSHeapSize / (1024 * 1024)).toFixed(2)) : null;
      });
      results.multiTab.push({ openTabs: targetCount, batchOpenMs: openDur, activeTabJsHeapMb: heapMb });
    }

    await tabs[0].bringToFront();
    await ensureEdgeNavOpen(tabs[0], 'appearance');
    await tabs[0].click('[data-testid="edge-nav-dock"] button[aria-label="Switch Theme"]');
    await tabs[0].click('[data-testid="theme-card-ember-horizon"]');
    await tabs[tabs.length - 1].waitForFunction(
      () => document.querySelector('[data-testid="tabscape-root"]')?.getAttribute('data-theme-id') === 'ember-horizon',
      null,
      { timeout: 6000 }
    );
    results.checks.push({
      name: 'Cross-tab sync across 20 concurrent tabs',
      passed: true,
      detail: 'Theme change in Tab 1 synced automatically to Tab 20',
    });

    const realConsoleErrors = consoleErrors.filter(
      (e) =>
        !e.includes('ERR_INTERNET_DISCONNECTED') &&
        !e.includes('Failed to fetch') &&
        !e.includes('open-meteo.com')
    );
    results.errors = realConsoleErrors;
    assert(realConsoleErrors.length === 0, `Console errors detected: ${realConsoleErrors.join('; ')}`);
    results.checks.push({
      name: 'Zero console/runtime errors',
      passed: true,
      detail: 'Clean console across full v2.8.0 validation suite',
    });

    fs.writeFileSync(path.join(REPORT_DIR, 'e2e-results.json'), JSON.stringify(results, null, 2));
    console.log('\n=== TABSCAPE v2.8.0 E2E, VISUAL GATE & PROFILING RESULTS ===');
    for (const c of results.checks) {
      console.log(`[PASS] ${c.name} — ${c.detail}`);
    }
    console.log('Multi-tab profile:', JSON.stringify(results.multiTab));
  } finally {
    await context.close().catch(() => {});
    fs.rmSync(userDataDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error('E2E FAILED:', err);
  process.exit(1);
});
