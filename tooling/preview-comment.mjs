// Post or update the preview-images comment on a contribution issue.
//
// Env: GH_TOKEN, ISSUE_NUMBER, PREVIEW_SHA (bot commit the previews were
// committed in), MANIFEST (JSON written by render-templates.mjs), and
// RENDER_FAILED=1 with RUN_URL when rendering failed instead.
//
// The comment is found again on issue edits via a hidden marker, so editing an
// issue updates the same comment with fresh previews instead of stacking new ones.

import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

const MARKER = '<!-- rmg-templates-previews -->';
const { GH_TOKEN, ISSUE_NUMBER, PREVIEW_SHA, MANIFEST, AFFECTED_FILES, RENDER_FAILED, RUN_URL } = process.env;
const repo = process.env.GITHUB_REPOSITORY ?? 'railmapgen/rmg-templates';

const api = async (method, path, body) => {
    const res = await fetch(`https://api.github.com${path}`, {
        method,
        headers: {
            Accept: 'application/vnd.github+json',
            'X-GitHub-Api-Version': '2022-11-28',
            Authorization: `Bearer ${GH_TOKEN}`,
            'Content-Type': 'application/json',
        },
        body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) throw new Error(`${method} ${path} failed: ${res.status} ${await res.text()}`);
    return res.json();
};

const buildBody = async () => {
    if (RENDER_FAILED) {
        return [
            MARKER,
            '⚠️ Rendering preview images for this contribution failed, so there is no preview to check here.',
            '',
            `Maintainers: see the [workflow run](${RUN_URL}) for details. The template data and pull request are unaffected.`,
        ].join('\n');
    }
    const rendered = JSON.parse(await readFile(MANIFEST, 'utf-8'));
    // Templates whose param did not change are not re-rendered; include their
    // existing previews so the comment always shows the full set in the issue.
    const manifest = [...rendered];
    for (const file of (AFFECTED_FILES ?? '').split(',').filter(Boolean)) {
        const [company, filename] = file.split('/');
        const line = filename.replace(/\.json$/, '');
        if (rendered.some(preview => preview.company === company && preview.line === line)) continue;
        const previewDir = join('public/resources/previews', company);
        const existing = await readdir(previewDir).catch(() => []);
        for (const name of existing.filter(name => name.startsWith(`${line}-`) && name.endsWith('.png')).sort()) {
            const slug = name.slice(line.length + 1, -'.png'.length);
            const canvas =
                { 'running-in': 'Running-in', 'rail-map': 'Rail map' }[slug] ??
                slug.charAt(0).toUpperCase() + slug.slice(1).replaceAll('-', ' ');
            manifest.push({ company, line, canvas, path: `${previewDir}/${name}` });
        }
    }
    manifest.sort((a, b) => `${a.company}/${a.line}`.localeCompare(`${b.company}/${b.line}`));
    const lines = [
        MARKER,
        '🖼️ Preview rendered by the bot from PRD [Rail Map Generator](https://railmapgen.org/rmg/), one image per canvas at the current station. Please check it looks right:',
    ];
    let currentTemplate = '';
    for (const { company, line, canvas, path } of manifest) {
        if (`${company}/${line}` !== currentTemplate) {
            currentTemplate = `${company}/${line}`;
            lines.push('', `### ${currentTemplate}`);
        }
        const url = `https://raw.githubusercontent.com/${repo}/${PREVIEW_SHA}/${path}`;
        lines.push('', `**${canvas}**`, '', `![${currentTemplate} ${canvas}](${url})`);
    }
    return lines.join('\n');
};

const body = await buildBody();
const comments = await api('GET', `/repos/${repo}/issues/${ISSUE_NUMBER}/comments?per_page=100`);
const existing = comments.find(comment => comment.body?.includes(MARKER));
if (existing) {
    await api('PATCH', `/repos/${repo}/issues/comments/${existing.id}`, { body });
    console.log(`Updated preview comment ${existing.id} on issue #${ISSUE_NUMBER}`);
} else {
    const created = await api('POST', `/repos/${repo}/issues/${ISSUE_NUMBER}/comments`, { body });
    console.log(`Created preview comment ${created.id} on issue #${ISSUE_NUMBER}`);
}
