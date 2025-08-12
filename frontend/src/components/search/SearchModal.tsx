// ================================
// src/components/search/SearchModal.tsx - Real search functionality
// ================================
'use client';

import React, { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { Search, X, Clock, TrendingUp, ArrowRight } from 'lucide-react';
import { useSearch } from '@/hooks/useSearch';
import { useSearchHistory } from '@/hooks/useSearchHistory';
import Button from '@/components/ui/Button';
import Loading from '@/components/ui/Loading';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialQuery?: string;
}

const SearchModal: React.FC<SearchModalProps> = ({ 
  isOpen, 
  onClose, 
  initialQuery = '' 
}) => {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const {
    query,
    results,
    suggestions,
    loading,
    error,
    hasSearched,
    totalResults,
    search,
    clearResults,
    setQuery
  } = useSearch();
  
  const { 
    history, 
    removeFromHistory, 
    clearHistory, 
    getPopularSearches 
  } = useSearchHistory();

  // Focus input when modal opens
  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
      if (initialQuery) {
        setQuery(initialQuery);
      }
    }
  }, [isOpen, initialQuery, setQuery]);

  // Handle escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  const handleSearch = async (searchQuery: string) => {
    if (searchQuery.trim()) {
      await search(searchQuery.trim());
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      handleSearch(query);
    }
  };

  const handleSuggestionClick = (suggestion: string) => {
    setQuery(suggestion);
    handleSearch(suggestion);
  };

  const handleHistoryClick = (historyItem: string) => {
    setQuery(historyItem);
    handleSearch(historyItem);
  };

  const handleProductClick = (productId: string) => {
    onClose();
    router.push(`/products/${productId}`);
  };

  const handleViewAllResults = () => {
    onClose();
    router.push(`/products?search=${encodeURIComponent(query)}`);
  };

  const popularSearches = getPopularSearches();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="relative min-h-screen flex items-start justify-center pt-16 pb-20">
        <div className="relative bg-white rounded-lg shadow-xl w-full max-w-2xl mx-4 max-h-[80vh] overflow-hidden">
          {/* Header */}
          <div className="p-4 border-b border-gray-200">
            <form onSubmit={handleSubmit} className="flex items-center space-x-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  ref={inputRef}
                  type="text"
                  placeholder="Search for products..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              
              <Button type="submit" disabled={!query.trim() || loading}>
                {loading ? <Loading size="sm" /> : 'Search'}
              </Button>
              
              <button
                type="button"
                onClick={onClose}
                className="p-2 text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </form>
          </div>

          {/* Content */}
          <div className="overflow-y-auto max-h-[60vh]">
            {/* Loading State */}
            {loading && (
              <div className="p-8 text-center">
                <Loading />
                <p className="text-gray-600 mt-2">Searching products...</p>
              </div>
            )}

            {/* Error State */}
            {error && (
              <div className="p-8 text-center">
                <div className="text-red-400 text-4xl mb-2">⚠️</div>
                <p className="text-red-600">{error}</p>
                <Button 
                  onClick={() => handleSearch(query)} 
                  className="mt-4"
                  variant="outline"
                >
                  Try Again
                </Button>
              </div>
            )}

            {/* Search Results */}
            {hasSearched && !loading && !error && (
              <div className="p-4">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-gray-900">
                    {totalResults > 0 ? (
                      `Found ${totalResults} result${totalResults === 1 ? '' : 's'} for "${query}"`
                    ) : (
                      `No results found for "${query}"`
                    )}
                  </h3>
                  
                  {results.length > 0 && (
                    <button
                      onClick={handleViewAllResults}
                      className="text-blue-600 hover:text-blue-800 text-sm font-medium flex items-center"
                    >
                      View all
                      <ArrowRight className="w-4 h-4 ml-1" />
                    </button>
                  )}
                </div>

                {results.length > 0 ? (
                  <div className="space-y-3">
                    {results.slice(0, 5).map((product) => (
                      <div
                        key={product.id}
                        onClick={() => handleProductClick(product.id)}
                        className="flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
                      >
                        <div className="relative w-12 h-12 flex-shrink-0">
                          <Image
                            src={product.primary_image || '/images/placeholder-product.jpg'}
                            alt={product.name}
                            fill
                            className="object-cover rounded"
                          />
                        </div>
                        
                        <div className="flex-1 min-w-0">
                          <h4 className="font-medium text-gray-900 truncate">
                            {product.name}
                          </h4>
                          <div className="flex items-center space-x-2 mt-1">
                            <span className="text-blue-600 font-semibold">
                              {product.price_ksh}
                            </span>
                            {product.compare_price && (
                              <span className="text-sm text-gray-500 line-through">
                                {product.compare_price_ksh}
                              </span>
                            )}
                          </div>
                        </div>
                        
                        <ArrowRight className="w-4 h-4 text-gray-400" />
                      </div>
                    ))}
                  </div>
                ) : hasSearched && (
                  <div className="text-center py-8">
                    <div className="text-gray-400 text-4xl mb-2">🔍</div>
                    <p className="text-gray-600">
                      No products found. Try different keywords.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Suggestions */}
            {suggestions.length > 0 && !hasSearched && (
              <div className="p-4">
                <h3 className="font-semibold text-gray-900 mb-3">Suggestions</h3>
                <div className="space-y-2">
                  {suggestions.map((suggestion, index) => (
                    <button
                      key={index}
                      onClick={() => handleSuggestionClick(suggestion)}
                      className="w-full text-left px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors flex items-center"
                    >
                      <Search className="w-4 h-4 text-gray-400 mr-3" />
                      <span>{suggestion}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Search History */}
            {!hasSearched && !query && history.length > 0 && (
              <div className="p-4 border-t border-gray-200">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold text-gray-900 flex items-center">
                    <Clock className="w-4 h-4 mr-2" />
                    Recent searches
                  </h3>
                  <button
                    onClick={clearHistory}
                    className="text-sm text-gray-500 hover:text-gray-700"
                  >
                    Clear all
                  </button>
                </div>
                
                <div className="space-y-2">
                  {history.map((item, index) => (
                    <div key={index} className="flex items-center justify-between group">
                      <button
                        onClick={() => handleHistoryClick(item)}
                        className="flex-1 text-left px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors"
                      >
                        {item}
                      </button>
                      <button
                        onClick={() => removeFromHistory(item)}
                        className="opacity-0 group-hover:opacity-100 p-1 text-gray-400 hover:text-gray-600 transition-opacity"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Popular Searches */}
            {!hasSearched && !query && popularSearches.length > 0 && (
              <div className="p-4 border-t border-gray-200">
                <h3 className="font-semibold text-gray-900 mb-3 flex items-center">
                  <TrendingUp className="w-4 h-4 mr-2" />
                  Popular searches
                </h3>
                
                <div className="flex flex-wrap gap-2">
                  {popularSearches.map((term, index) => (
                    <button
                      key={index}
                      onClick={() => handleSuggestionClick(term)}
                      className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm hover:bg-gray-200 transition-colors"
                    >
                      {term}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Empty State */}
            {!hasSearched && !query && history.length === 0 && (
              <div className="p-8 text-center">
                <Search className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  Search our products
                </h3>
                <p className="text-gray-600">
                  Find the perfect supplements for your health goals
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SearchModal;