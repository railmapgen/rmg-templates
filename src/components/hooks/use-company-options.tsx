import type { ComboboxData } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { useRootSelector } from '../../redux';
import useTranslatedName from './use-translated-name';

export default function useCompanyOptions(): ComboboxData {
    const { t, i18n } = useTranslation();
    const translateName = useTranslatedName();

    const { coreCompanyConfig, otherCompanyConfig } = useRootSelector(state => state.app);

    // Basic is a dummy company holding dev-use templates, not a legitimate
    // or core company: it ranks last, outside the core group.
    const basicOptions = coreCompanyConfig
        .filter(company => company.id === 'basic')
        .map(company => ({ value: company.id, label: translateName(company.name) }));
    const coreOptions = coreCompanyConfig
        .filter(company => company.id !== 'basic')
        .map(company => ({ value: company.id, label: translateName(company.name) })); // translate country name
    const otherOptions = otherCompanyConfig
        .map(company => ({ value: company.id, label: translateName(company.name) })) // translate country name
        .sort((a, b) => a.label.localeCompare(b.label, i18n.languages[0])); // sort

    return [
        { value: '', label: t('Please select...'), disabled: true },
        {
            group: t('Core companies'),
            items: coreOptions,
        },
        {
            group: t('Other companies'),
            items: otherOptions,
        },
        ...basicOptions,
    ];
}
