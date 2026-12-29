import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import {
    type CompanyEntry,
    coreCompanyConfig,
    coreTemplateList,
    otherCompanyConfig,
    type TemplateEntry,
} from '../../package';

interface AppState {
    coreCompanyConfig: CompanyEntry[];
    otherCompanyConfig: CompanyEntry[];
    templateList: Record<string, TemplateEntry[]>;
    selectedCompany: string;
}

const initialState: AppState = {
    coreCompanyConfig: coreCompanyConfig,
    otherCompanyConfig: otherCompanyConfig,
    templateList: coreTemplateList,
    selectedCompany: '',
};

const appSlice = createSlice({
    name: 'app',
    initialState,
    reducers: {
        setTemplateListByCompany: (state, action: PayloadAction<{ company: string; templates: TemplateEntry[] }>) => {
            const { company, templates } = action.payload;
            state.templateList[company] = templates;
        },

        setSelectedCompany: (state, action: PayloadAction<string>) => {
            state.selectedCompany = action.payload;
        },
    },
});

export const { setTemplateListByCompany, setSelectedCompany } = appSlice.actions;
export default appSlice.reducer;
