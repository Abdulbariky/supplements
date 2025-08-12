// ================================
// src/hooks/useSearch.tsx - FIXED: useRef and API method
// ================================
'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { Product } from '@/lib/api';
import apiClient from '@/lib/api';
import { useSearchHistory } from './useSearchHistory';

interface UseSearchResult {
  query: string;
  results: Product[];
  suggestions: string[];
  loading: boolean;
  error: string | null;
  hasSearched: boolean;
  totalResults: number;
  currentPage: number;
  totalPages: number;
  search: (searchQuery: string, page?: number) => Promise<void>;
  loadMore: () => Promise<void>;
  clearResults: () => void;
  setQuery: (query: string) => void;
}

export const useSearch = (): UseSearchResult => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Product[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [totalResults, setTotalResults] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  
  const { addToHistory } = useSearchHistory();
  const abortControllerRef = useRef<AbortController | null>(null);
  const suggestionsTimeoutRef = useRef<NodeJS.Timeout | null>(null); // ✅ FIXED: Added initial value

  // Debounced suggestions
  useEffect(() => {
    if (query.length >= 2 && !hasSearched) {
      if (suggestionsTimeoutRef.current) {
        clearTimeout(suggestionsTimeoutRef.current);
      }
      
      suggestionsTimeoutRef.current = setTimeout(async () => {
        try {
          const response = await apiClient.getSearchSuggestions(query);
          setSuggestions(response.suggestions || []);
        } catch (error) {
          console.error('Failed to fetch suggestions:', error);
          setSuggestions([]);
        }
      }, 300);
    } else {
      setSuggestions([]);
    }

    return () => {
      if (suggestionsTimeoutRef.current) {
        clearTimeout(suggestionsTimeoutRef.current);
      }
    };
  }, [query, hasSearched]);

  const search = useCallback(async (searchQuery: string, page: number = 1): Promise<void> => {
    if (!searchQuery.trim()) {
      clearResults();
      return;
    }

    // Cancel previous request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    // Create new abort controller
    abortControllerRef.current = new AbortController();

    try {
      setLoading(true);
      setError(null);
      
      if (page === 1) {
        setResults([]);
      }

      const response = await apiClient.searchProducts(searchQuery, {
        page,
        limit: 20
      });

      if (page === 1) {
        setResults(response.products);
        setTotalResults(response.pagination?.total || response.products.length);
        setTotalPages(response.pagination?.totalPages || 1);
        setCurrentPage(1);
        
        // Add to search history
        if (searchQuery.trim()) {
          addToHistory(searchQuery.trim());
        }
      } else {
        setResults(prev => [...prev, ...response.products]);
        setCurrentPage(page);
      }

      setQuery(searchQuery);
      setHasSearched(true);
      setSuggestions([]);
      
    } catch (error: any) {
      if (error.name !== 'AbortError') {
        setError(error.message || 'Search failed');
        console.error('Search error:', error);
      }
    } finally {
      setLoading(false);
    }
  }, [addToHistory]);

  const loadMore = useCallback(async (): Promise<void> => {
    if (currentPage < totalPages && !loading) {
      await search(query, currentPage + 1);
    }
  }, [currentPage, totalPages, loading, query, search]);

  const clearResults = useCallback(() => {
    setResults([]);
    setQuery('');
    setError(null);
    setHasSearched(false);
    setTotalResults(0);
    setCurrentPage(1);
    setTotalPages(0);
    setSuggestions([]);
    
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      if (suggestionsTimeoutRef.current) {
        clearTimeout(suggestionsTimeoutRef.current);
      }
    };
  }, []);

  return {
    query,
    results,
    suggestions,
    loading,
    error,
    hasSearched,
    totalResults,
    currentPage,
    totalPages,
    search,
    loadMore,
    clearResults,
    setQuery
  };
};