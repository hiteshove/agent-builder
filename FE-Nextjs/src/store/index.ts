import { configureStore } from '@reduxjs/toolkit';
import authReducer from './authSlice';
import workspaceReducer from './slices/workspaceSlice';
import agentReducer from './slices/agentSlice';
import userProfileReducer from './slices/userProfileSlice';
import themeReducer from './slices/themeSlice';
import connectorReducer from './slices/connectorSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    workspace: workspaceReducer,
    agent: agentReducer,
    userProfile: userProfileReducer,
    theme: themeReducer,
    connector: connectorReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ['persist/PERSIST'],
      },
    }),
  devTools: process.env.NODE_ENV !== 'production',
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;