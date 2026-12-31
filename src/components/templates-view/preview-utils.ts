import lastUpdatedIndexJson from '../../generated/last-updated-index.json';
import previewIndexJson from '../../generated/preview-index.json';

export type PreviewIndex = Record<string, Record<string, string[]>>;

export const previewIndex = previewIndexJson as PreviewIndex;

/** Canvas display labels, keyed by the canvas slug used in preview filenames. */
export const CANVAS_LABELS: Record<string, string> = {
    'rail-map': 'Rail map',
    'running-in': 'Running-in',
    destination: 'Destination',
    indoor: 'Indoor',
    'platform-number': 'Platform number',
};

/**
 * Canvases available for a template, in display priority order
 * (rail-map first, running-in fallback). Empty when no previews exist.
 */
export function getPreviewCanvases(company: string, filename: string, index: PreviewIndex = previewIndex): string[] {
    return index[company]?.[filename] ?? [];
}

export function getPreviewUrl(company: string, filename: string, canvas: string): string {
    return `/rmg-templates/resources/previews/${company}/${filename}-${canvas}.png`;
}

export type LastUpdatedIndex = Record<string, Record<string, string>>;

export const lastUpdatedIndex = lastUpdatedIndexJson as LastUpdatedIndex;

/**
 * ISO date of the most recent commit touching the template, generated from
 * git history at build time. Undefined when unknown.
 */
export function getLastUpdated(
    company: string,
    filename: string,
    index: LastUpdatedIndex = lastUpdatedIndex
): string | undefined {
    return index[company]?.[filename];
}
