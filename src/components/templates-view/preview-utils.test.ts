import { getLastUpdated, getPreviewCanvases, getPreviewUrl, type PreviewIndex } from './preview-utils';

const index: PreviewIndex = {
    gzmtr: { gz1: ['rail-map', 'running-in'] },
    shmetro: { shjc: ['running-in', 'destination', 'platform-number'] },
};

describe('preview-utils', () => {
    it('returns canvases in priority order, rail-map first', () => {
        expect(getPreviewCanvases('gzmtr', 'gz1', index)).toEqual(['rail-map', 'running-in']);
    });

    it('falls back to running-in when there is no rail map', () => {
        expect(getPreviewCanvases('shmetro', 'shjc', index)[0]).toBe('running-in');
    });

    it('returns empty for templates without previews', () => {
        expect(getPreviewCanvases('gzmtr', 'gz2', index)).toEqual([]);
        expect(getPreviewCanvases('unknown', 'gz1', index)).toEqual([]);
    });

    it('builds the hosted preview URL', () => {
        expect(getPreviewUrl('gzmtr', 'gz1', 'rail-map')).toBe(
            '/rmg-templates/resources/previews/gzmtr/gz1-rail-map.png'
        );
    });
});

describe('getLastUpdated', () => {
    it('returns the generated date for a template', () => {
        expect(getLastUpdated('gzmtr', 'gz1', { gzmtr: { gz1: '2026-12-29T17:57:59+08:00' } })).toBe(
            '2026-12-29T17:57:59+08:00'
        );
    });

    it('returns undefined when unknown', () => {
        expect(getLastUpdated('gzmtr', 'gz99', {})).toBeUndefined();
    });
});
