// ================================
// src/components/search/SearchButton.tsx - UPDATED for real API
// ================================
'use client';

import React, { useState } from 'react';
import { Search } from 'lucide-react';
import SearchModal from './SearchModal';

interface SearchButtonProps {
  className?: string;
}

const SearchButton: React.FC<SearchButtonProps> = ({ className = '' }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setIsModalOpen(true)}
        className={`flex items-center space-x-2 px-4 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-md transition-colors ${className}`}
      >
        <Search className="w-5 h-5" />
        <span className="hidden sm:inline">Search</span>
      </button>

      <SearchModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
      />
    </>
  );
};

export default SearchButton;