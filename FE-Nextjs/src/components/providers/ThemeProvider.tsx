'use client';

import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from '@/store';
import { initializeTheme } from '@/store/slices/themeSlice';
import { initializeAI } from '@/store/slices/aiSlice';
import { applyTheme, applyCompactMode } from '@/config/themes';

interface ThemeProviderProps {
  children: React.ReactNode;
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  const dispatch = useDispatch();
  const { mode, isCompact, isInitialized } = useSelector((state: RootState) => state.theme);

  // Initialize theme from localStorage on mount
  useEffect(() => {
    dispatch(initializeTheme());
    dispatch(initializeAI());
  }, [dispatch]);

  // Apply theme whenever mode changes
  useEffect(() => {
    if (isInitialized) {
      applyTheme(mode);
    }
  }, [mode, isInitialized]);

  // Apply compact mode whenever it changes
  useEffect(() => {
    if (isInitialized) {
      applyCompactMode(isCompact);
    }
  }, [isCompact, isInitialized]);

  return <>{children}</>;
}
