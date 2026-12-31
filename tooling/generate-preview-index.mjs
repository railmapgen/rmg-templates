#!/usr/bin/env node
// Generate src/generated/preview-index.json from public/resources/previews/.
//
// The app cannot enumerate the previews directory at runtime, so the index
// is generated before dev/build/test (see predev/prebuild/pretest scripts)
// and gitignored. It is always derived from the PNGs actually present, so
// bot contributions and backfill runs need no extra bookkeeping: previews
// merged to main appear in the index at the next build.
//
// Index shape: { [company]: { [filename]: [canvas, ...] } }
// Canvas order is display priority: rail-map first (the card image), then
// running-in (fallback for styles without a rail map, e.g. shsubrwy),
// destination, indoor, platform-number, then any unknown canvas by name.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const CANVAS_PRIORITY = ['rail-map', 'running-in', 'destination', 'indoor', 'platform-number'];

export function parsePreviewFilename(file) {
    if (!file.endsWith('.png')) return undefined;
    const stem = file.slice(0, -'.png'.length);
    for (const canvas of CANVAS_PRIORITY) {
        if (stem.endsWith(`-${canvas}`)) {
            return { filename: stem.slice(0, -(canvas.length + 1)), canvas };
        }
    }
    // Unknown canvas: treat the last hyphen segment as the canvas name.
    const idx = stem.lastIndexOf('-');
    if (idx <= 0) return undefined;
    return { filename: stem.slice(0, idx), canvas: stem.slice(idx + 1) };
}

export function buildPreviewIndex(previewsRoot) {
    const index = {};
    let companies = [];
    try {
        companies = readdirSync(previewsRoot, { withFileTypes: true })
            .filter(entry => entry.isDirectory())
            .map(entry => entry.name)
            .sort();
    } catch {
        return index;
    }
    for (const company of companies) {
        const byTemplate = {};
        for (const file of readdirSync(path.join(previewsRoot, company)).sort()) {
            const parsed = parsePreviewFilename(file);
            if (!parsed) continue;
            byTemplate[parsed.filename] ??= [];
            if (!byTemplate[parsed.filename].includes(parsed.canvas)) {
                byTemplate[parsed.filename].push(parsed.canvas);
            }
        }
        for (const canvases of Object.values(byTemplate)) {
            canvases.sort((a, b) => {
                const pa = CANVAS_PRIORITY.indexOf(a);
                const pb = CANVAS_PRIORITY.indexOf(b);
                return (
                    (pa === -1 ? CANVAS_PRIORITY.length : pa) - (pb === -1 ? CANVAS_PRIORITY.length : pb) ||
                    a.localeCompare(b)
                );
            });
        }
        if (Object.keys(byTemplate).length) {
            index[company] = byTemplate;
        }
    }
    return index;
}

// Last-updated date per template, derived from git history: the committer
// date of the most recent commit touching each template JSON. There is no
// date in the template metadata itself. Shape:
// { [company]: { [filename]: '2026-12-31T14:45:15+08:00' } }
// Returns {} when git history is unavailable (e.g. no checkout), in which
// case the app simply omits the date. Release builds check out with
// fetch-depth: 0, so production always has the full history.
export function buildLastUpdatedIndex(root) {
    let log;
    try {
        log = execFileSync('git', ['log', '--format=%cI', '--name-only', '--', 'public/resources/templates'], {
            cwd: root,
            encoding: 'utf8',
            maxBuffer: 64 * 1024 * 1024,
        });
    } catch {
        return {};
    }
    const index = {};
    let date;
    for (const line of log.split('\n')) {
        if (/^\d{4}-\d{2}-\d{2}T/.test(line)) {
            date = line.trim();
            continue;
        }
        const match = line.match(/^public\/resources\/templates\/([^/]+)\/(.+)\.json$/);
        if (!match || !date) continue;
        const [, company, filename] = match;
        if (filename === '00config') continue;
        // git log is newest first, so the first sighting is the latest change.
        index[company] ??= {};
        index[company][filename] ??= date;
    }
    return index;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
    const index = buildPreviewIndex(path.join(root, 'public/resources/previews'));
    const outDir = path.join(root, 'src/generated');
    mkdirSync(outDir, { recursive: true });
    writeFileSync(path.join(outDir, 'preview-index.json'), JSON.stringify(index, null, 4) + '\n');
    const templates = Object.values(index).reduce((sum, byTemplate) => sum + Object.keys(byTemplate).length, 0);
    console.log(`preview-index: ${templates} template(s) across ${Object.keys(index).length} company(ies)`);
    const lastUpdated = buildLastUpdatedIndex(root);
    writeFileSync(path.join(outDir, 'last-updated-index.json'), JSON.stringify(lastUpdated, null, 4) + '\n');
    const dated = Object.values(lastUpdated).reduce((sum, byTemplate) => sum + Object.keys(byTemplate).length, 0);
    console.log(`last-updated-index: ${dated} template(s)`);
}
