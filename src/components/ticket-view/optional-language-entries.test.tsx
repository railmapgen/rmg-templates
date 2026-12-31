import { screen, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { render } from '../../test-utils';
import OptionalLanguageEntries from './optional-language-entries';

const mockCallbacks = {
    onChange: vi.fn(),
};

describe('OptionalLanguageEntries', () => {
    const user = userEvent.setup();

    afterEach(() => {
        vi.resetAllMocks();
    });

    it('Can disable existing languages as expected', async () => {
        render(
            <OptionalLanguageEntries
                optionalName={[
                    ['ko', 'aaa'],
                    ['ja', 'bbb'],
                ]}
                {...mockCallbacks}
            />
        );

        const language1 = screen.getAllByRole('combobox', { name: 'Translation language' })[0];
        expect(language1).toHaveValue('Korean');
        await user.click(language1);
        const listbox = screen
            .getAllByLabelText('Translation language')
            .find(el => el.role === 'listbox') as HTMLElement;
        ['English', 'Simplified Chinese', 'Traditional Chinese', 'Japanese', 'Korean'].forEach(lang => {
            expect(within(listbox).getByText(lang).parentElement).toHaveAttribute('data-combobox-disabled', 'true');
        });
    });

    it('Can add optional language (Korean) to optional name when empty', async () => {
        render(<OptionalLanguageEntries optionalName={[]} {...mockCallbacks} />);

        await user.click(screen.getByRole('button', { name: 'Add a name in another language' }));
        expect(mockCallbacks.onChange).toHaveBeenCalledTimes(1);
        expect(mockCallbacks.onChange).toHaveBeenCalledWith([['ko', '']]);
    });

    it('Can add first available language to optional name', async () => {
        render(
            <OptionalLanguageEntries
                optionalName={[
                    ['ko', ''],
                    ['ar', ''],
                ]}
                {...mockCallbacks}
            />
        );

        await user.click(screen.getByRole('button', { name: 'Add a name in another language' }));
        expect(mockCallbacks.onChange).toHaveBeenCalledTimes(1);
        expect(mockCallbacks.onChange).toHaveBeenCalledWith([
            ['ko', ''],
            ['ar', ''],
            ['az', ''],
        ]);
    });

    it('Can update translation language without change the order', async () => {
        render(
            <OptionalLanguageEntries
                optionalName={[
                    ['ko', 'aaa'],
                    ['ja', 'bbb'],
                ]}
                {...mockCallbacks}
            />
        );

        await user.click(screen.getAllByRole('combobox', { name: 'Translation language' })[0]);
        await user.click(screen.getAllByText('French')[0]);
        expect(mockCallbacks.onChange).toHaveBeenCalledTimes(1);
        expect(mockCallbacks.onChange).toHaveBeenCalledWith([
            ['fr', 'aaa'],
            ['ja', 'bbb'],
        ]);
    });
});
