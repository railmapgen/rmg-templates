import { RMPage } from '@railmapgen/mantine-components';
import PageHeader from './page-header';
import TemplatesGrid from './templates-grid';

export default function TemplatesView() {
    return (
        <RMPage>
            <PageHeader />
            <TemplatesGrid />
        </RMPage>
    );
}
