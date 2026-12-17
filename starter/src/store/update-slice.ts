import { createSlice } from '@reduxjs/toolkit';

/** Whether a build newer than the one that runs is ready. The shell finds it (`startAppUpdate`); the app shows it. */
export interface UpdateState
{
    newBuild: boolean;
}

const initialState: UpdateState = { newBuild: false };

const slice = createSlice({
    name: 'update',
    initialState,
    reducers: {
        newBuildFound(state)
        {
            state.newBuild = true;
        },
    },
});

export const { newBuildFound } = slice.actions;
export const updateReducer = slice.reducer;
