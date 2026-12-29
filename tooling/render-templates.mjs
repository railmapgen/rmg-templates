// Render preview PNGs for contributed templates by driving PRD RMG with Playwright.
//
// Usage: node ./tooling/render-templates.mjs <manifest.json> <template.json...>
// Each template is public/resources/templates/<company>/<line>.json; previews are
// written to public/resources/previews/<company>/<line>-<canvas>.png, one image
// per canvas (the current station only, never the all-stations download), and the
// manifest lists what was rendered for the issue comment step.
//
// RMG is driven through accessibility labels only, so UI restyles should not break
// this. The browser locale is pinned to en-US to keep those labels in English.

import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';

import { chromium } from 'playwright';

const RMG_URL = process.env.RMG_URL ?? 'https://railmapgen.org/rmg/';
const PREVIEWS_DIR = resolve('public/resources/previews');

const slugify = text =>
    text
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');

const renderTemplate = async (browser, templatePath) => {
    const line = basename(templatePath, '.json');
    const company = basename(dirname(templatePath));
    const context = await browser.newContext({
        viewport: { width: 1600, height: 1000 },
        locale: 'en-US',
        colorScheme: 'light',
        acceptDownloads: true,
    });
    try {
        const page = await context.newPage();
        await page.goto(RMG_URL, { waitUntil: 'domcontentloaded', timeout: 60000 });

        const [chooser] = await Promise.all([
            page.waitForEvent('filechooser', { timeout: 30000 }),
            page.getByRole('button', { name: 'Import project' }).click({ timeout: 30000 }),
        ]);
        await chooser.setFiles(resolve(templatePath));

        // Wait for the editor, then for fonts and theme updates to settle before
        // downloading, so text is not rendered in a fallback font.
        await page.getByRole('button', { name: 'Downloads' }).waitFor({ timeout: 60000 });
        await page.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => {});
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(1000);

        // Enumerate the canvases from the download dialog itself: styles expose
        // different canvas sets, and this stays correct if RMG adds one.
        const openDownloadDialog = async () => {
            await page.getByRole('button', { name: 'Downloads' }).click();
            await page.getByRole('menuitem', { name: 'Image' }).click();
            const dialog = page.getByRole('dialog', { name: 'Download images' });
            await dialog.waitFor({ timeout: 30000 });
            return dialog;
        };

        let dialog = await openDownloadDialog();
        const canvases = await dialog.getByLabel('Canvas').locator('option:not([disabled])').allTextContents();
        if (!canvases.length) throw new Error('No canvas options in download dialog');

        // Clear this line's old previews first, so a canvas removed by a style
        // change does not leave a stale image behind. Deletions are only
        // committed if rendering succeeds, so a failure keeps the old previews.
        const previewDir = join(PREVIEWS_DIR, company);
        await mkdir(previewDir, { recursive: true });
        for (const existing of await readdir(previewDir)) {
            if (existing.startsWith(`${line}-`) && existing.endsWith('.png')) {
                await rm(join(previewDir, existing));
            }
        }

        const previews = [];
        for (const [index, canvas] of canvases.entries()) {
            if (index > 0) dialog = await openDownloadDialog();
            await dialog.getByLabel('Canvas').selectOption({ label: canvas });
            const [download] = await Promise.all([
                page.waitForEvent('download', { timeout: 60000 }),
                dialog.getByRole('button', { name: 'Download current station', exact: true }).click(),
            ]);
            const filename = `${line}-${slugify(canvas)}.png`;
            await download.saveAs(join(previewDir, filename));
            previews.push({ company, line, canvas, path: `public/resources/previews/${company}/${filename}` });
            console.log(`Rendered ${company}/${line} canvas "${canvas}" -> ${filename}`);
            // The dialog closes itself after a download.
            await dialog.waitFor({ state: 'hidden', timeout: 30000 }).catch(() => {});
        }
        return previews;
    } finally {
        await context.close();
    }
};

const [manifestPath, ...templatePaths] = process.argv.slice(2);
if (!manifestPath) {
    console.error('Usage: node ./tooling/render-templates.mjs <manifest.json> <template.json...>');
    process.exit(1);
}

const browser = await chromium.launch();
const manifest = [];
let failures = 0;
for (const templatePath of templatePaths) {
    // One retry: PRD RMG or the network can hiccup, and a missing preview is
    // better than a failed contribution, but two failures mean something real.
    for (let attempt = 1; attempt <= 2; attempt++) {
        try {
            manifest.push(...(await renderTemplate(browser, templatePath)));
            break;
        } catch (error) {
            console.error(`Attempt ${attempt} failed for ${templatePath}: ${error.message}`);
            if (attempt === 2) failures++;
        }
    }
}
await browser.close();
await writeFile(manifestPath, JSON.stringify(manifest, null, 4));
console.log(`Rendered ${manifest.length} preview(s) for ${templatePaths.length} template(s), ${failures} failure(s)`);
if (failures) process.exit(1);
