import rmgRuntime from '@railmapgen/rmg-runtime';
import { SELECTED_COMPANY_KEY } from '../util/constant';
import { setSelectedCompany } from './app/app-slice';
import { addRootListener, type RootStore } from './index';

export default async function initStore(store: RootStore) {
    store.dispatch(setSelectedCompany(rmgRuntime.storage.get(SELECTED_COMPANY_KEY) ?? ''));
    store.dispatch(
        addRootListener({
            predicate: (_action, currentState, previousState) => {
                return currentState.app.selectedCompany !== previousState.app.selectedCompany;
            },
            effect: (_action, listenerApi) => {
                rmgRuntime.storage.set(SELECTED_COMPANY_KEY, listenerApi.getState().app.selectedCompany);
            },
        })
    );
}
