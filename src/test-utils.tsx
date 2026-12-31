import '@testing-library/jest-dom/vitest';
import { MantineProvider } from '@mantine/core';
import type { Store } from '@reduxjs/toolkit';
import { type RenderOptions, render, renderHook } from '@testing-library/react';
import type { ReactElement, ReactNode } from 'react';
import { I18nextProvider } from 'react-i18next';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import i18n from './i18n/config';
import { createTestStore } from './setupTests';

interface CustomRenderOptions extends Omit<RenderOptions, 'wrapper'> {
    store: Store;
    route?: string;
}

const initialOptions: CustomRenderOptions = {
    store: createTestStore(),
};

interface TestingProviderProps {
    children?: ReactNode;
    store: Store;
    route?: string;
}

export const TestingProvider = (props: TestingProviderProps) => {
    const { children, store, route } = props;

    return (
        <I18nextProvider i18n={i18n}>
            <Provider store={store}>
                <MemoryRouter initialEntries={[route ?? '/']}>
                    <MantineProvider>{children}</MantineProvider>
                </MemoryRouter>
            </Provider>
        </I18nextProvider>
    );
};

const customRender = (ui: ReactElement, { store, route, ...renderOptions } = initialOptions) => {
    return render(ui, {
        wrapper: props => <TestingProvider store={store} route={route} {...props} />,
        ...renderOptions,
    });
};

const customRenderHook = <Props, Result>(
    render: (initialProps: Props) => Result,
    { store, ...renderOptions } = initialOptions
) => {
    return renderHook(render, { wrapper: props => <TestingProvider store={store} {...props} />, ...renderOptions });
};

export { customRender as render, customRenderHook as renderHook };
