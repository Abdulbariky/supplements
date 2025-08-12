// ================================
// src/hooks/useSearchHistory.tsx - Search history management
// ================================
'use client';

import { useState, useEffect, useCallback } from 'react';

const SEARCH_HISTORY_KEY = 'healthsupplements_search_history';
const MAX_HISTORY_ITEMS = 10;

interface UseSearchHistoryResult {
  history: string[];
  addToHistory: (query: string) => void;
  removeFromHistory: (query: string) => void;
  clearHistory: () => void;
  getPopularSearches: () => string[];
}

export const useSearchHistory = (): UseSearchHistoryResult => {
  const [history, setHistory] = useState<string[]>([]);

  // Load history from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(SEARCH_HISTORY_KEY);
      if (stored) {
        const parsedHistory = JSON.parse(stored);
        if (Array.isArray(parsedHistory)) {
          setHistory(parsedHistory.slice(0, MAX_HISTORY_ITEMS));
        }
      }
    } catch (error) {
      console.error('Failed to load search history:', error);
    }
  }, []);

  // Save history to localStorage whenever it changes
  useEffect(() => {
    try {
      localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(history));
    } catch (error) {
      console.error('Failed to save search history:', error);
    }
  }, [history]);

  const addToHistory = useCallback((query: string) => {
    const trimmedQuery = query.trim().toLowerCase();
    
    if (!trimmedQuery || trimmedQuery.length < 2) return;

    setHistory(prev => {
      // Remove existing entry if it exists
      const filtered = prev.filter(item => item.toLowerCase() !== trimmedQuery);
      
      // Add new entry at the beginning
      const newHistory = [query.trim(), ...filtered];
      
      // Limit to max items
      return newHistory.slice(0, MAX_HISTORY_ITEMS);
    });
  }, []);

  const removeFromHistory = useCallback((query: string) => {
    setHistory(prev => prev.filter(item => item.toLowerCase() !== query.toLowerCase()));
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
  }, []);

  const getPopularSearches = useCallback((): string[] => {
    // For now, return some popular searches
    // In a real app, this would come from analytics
    return [
      'protein powder',
      'pre workout',
      'vitamins',
      'mass gainer',
      'fat burner',
      'bcaa',
      'creatine',
      'omega 3'
    ];
  }, []);

  return {
    history,
    addToHistory,
    removeFromHistory,
    clearHistory,
    getPopularSearches
  };
};