import { configureStore } from '@reduxjs/toolkit';
import { updateReducer } from './update-slice.js';

export function createAppStore()
{
    return configureStore({ reducer: { update: updateReducer } });
}

export const store = createAppStore();

export type AppStore = ReturnType<typeof createAppStore>;
export type RootState = ReturnType<AppStore['getState']>;
