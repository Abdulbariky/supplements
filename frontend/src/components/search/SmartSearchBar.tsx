// ================================
// src/components/search/SmartSearchBar.tsx - Search integration
// ================================
'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Search, X } from 'lucide-react';
import { useSearch } from '@/hooks/useSearch';
import { useSearchHistory } from '@/hooks/useSearchHistory';

interface SmartSearchBarProps {
  placeholder?: string;
  className?: string;
  showSuggestions?: boolean;
  onFocus?: () => void;
  onBlur?: () => void;
  autoFocus?: boolean;
}

const SmartSearchBar: React.FC<SmartSearchBarProps> = ({
  placeholder = "Search products...",
  className = "",
  showSuggestions = true,
  onFocus,
  onBlur,
  autoFocus = false
}) => {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isFocused, setIsFocused] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  
  const {
    query,
    suggestions,
    loading,
    search,
    setQuery,
    clearResults
  } = useSearch();
  
  const { history, getPopularSearches } = useSearchHistory();

  // Auto focus if specified
  useEffect(() => {
    if (autoFocus && inputRef.current) {
      inputRef.current.focus();
    }
  }, [autoFocus]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      handleSearch(query.trim());
    }
  };

  const handleSearch = (searchQuery: string) => {
    setShowDropdown(false);
    inputRef.current?.blur();
    
    // Navigate to search results page
    router.push(`/products?search=${encodeURIComponent(searchQuery)}`);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setQuery(value);
    
    if (showSuggestions) {
      setShowDropdown(value.length > 0 || isFocused);
    }
  };

  const handleFocus = () => {
    setIsFocused(true);
    if (showSuggestions) {
      setShowDropdown(true);
    }
    onFocus?.();
  };

  const handleBlur = () => {
    // Delay hiding dropdown to allow clicks on suggestions
    setTimeout(() => {
      setIsFocused(false);
      setShowDropdown(false);
      onBlur?.();
    }, 200);
  };

  const handleSuggestionClick = (suggestion: string) => {
    setQuery(suggestion);
    handleSearch(suggestion);
  };

  const handleClear = () => {
    setQuery('');
    clearResults();
    setShowDropdown(false);
    inputRef.current?.focus();
  };

  // Combine suggestions with history for dropdown
  const dropdownItems = showDropdown ? [
    ...(suggestions.slice(0, 5) || []),
    ...(query.length === 0 ? history.slice(0, 3) : []),
    ...(query.length === 0 && history.length === 0 ? getPopularSearches().slice(0, 5) : [])
  ].filter((item, index, arr) => arr.indexOf(item) === index) : [];

  return (
    <div className={`relative ${className}`}>
      <form onSubmit={handleSubmit} className="relative">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          
          <input
            ref={inputRef}
            type="text"
            placeholder={placeholder}
            value={query}
            onChange={handleInputChange}
            onFocus={handleFocus}
            onBlur={handleBlur}
            className="w-full pl-10 pr-12 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
          />
          
          {query && (
            <button
              type="button"
              onClick={handleClear}
              className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          
          {loading && (
            <div className="absolute right-10 top-1/2 transform -translate-y-1/2">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
            </div>
          )}
        </div>
      </form>

      {/* Suggestions Dropdown */}
      {showSuggestions && showDropdown && dropdownItems.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-50 max-h-64 overflow-y-auto">
          {dropdownItems.map((item, index) => (
            <button
              key={index}
              onClick={() => handleSuggestionClick(item)}
              className="w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors flex items-center border-b border-gray-100 last:border-b-0"
            >
              <Search className="w-4 h-4 text-gray-400 mr-3 flex-shrink-0" />
              <span className="truncate">{item}</span>
              
              {history.includes(item) && (
                <span className="ml-auto text-xs text-gray-400 flex-shrink-0">Recent</span>
              )}
            </button>
          ))}
          
          {query && !dropdownItems.includes(query) && (
            <button
              onClick={() => handleSuggestionClick(query)}
              className="w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors flex items-center border-t border-gray-200 font-medium"
            >
              <Search className="w-4 h-4 text-blue-600 mr-3 flex-shrink-0" />
              <span>Search for "{query}"</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default SmartSearchBar;