import { screen } from '@testing-library/react';
import { render } from '../../test-utils';
import { getInitialJustification, type Justification } from './justification';
import SubmitModalStepJustification from './submit-modal-step-justification';

const mockCallbacks = {
    onJustificationUpdate: vi.fn(),
    onNext: vi.fn(),
};

describe('SubmitModalStepJustification', () => {
    it('Can disable next button if source is internet but link is empty', () => {
        const justification: Justification = {
            hasDiagramInStation: true,
            isOpened: true,
            soonToBeOpened: false,
            source: 'STATION_WEB_IMAGE',
            link: '',
            comments: 'Some justification',
            majorUpdateComments: {},
        };
        render(<SubmitModalStepJustification justification={justification} {...mockCallbacks} />);
        expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
    });

    it('Can enable next button if source is upload but link is empty', () => {
        const justification: Justification = {
            hasDiagramInStation: true,
            isOpened: true,
            soonToBeOpened: false,
            source: 'STATION_UPLOAD_IMAGE',
            link: '',
            comments: 'Some justification',
            majorUpdateComments: {},
        };
        render(<SubmitModalStepJustification justification={justification} {...mockCallbacks} />);
        expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled();
    });

    it('Do not render justification fields if acceptance criteria is not met', () => {
        const justification = {
            ...getInitialJustification(),
            hasDiagramInStation: false,
            isOpened: true,
            soonToBeOpened: false,
        };
        render(<SubmitModalStepJustification justification={justification} {...mockCallbacks} />);
        expect(screen.getByText(/Sorry/)).toBeInTheDocument();
    });
});
