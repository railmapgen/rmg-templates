import { getPreviewCanvases, getPreviewUrl, type PreviewIndex } from './preview-utils';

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
