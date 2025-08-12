// ================================
// src/components/categories/CategoryNavigation.tsx - UPDATED for real API
// ================================
'use client';

import React from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { useCategories } from '@/hooks/useCategories';
import { Category } from '@/lib/api';
import Loading from '@/components/ui/Loading';

interface CategoryNavigationProps {
  className?: string;
}

const CategoryNavigation: React.FC<CategoryNavigationProps> = ({ className = '' }) => {
  const { categories, loading, error } = useCategories();

  if (loading) {
    return (
      <div className={`bg-white rounded-lg shadow-sm border border-gray-200 ${className}`}>
        <div className="p-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Shop by Category</h3>
        </div>
        <div className="p-4">
          <Loading />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`bg-white rounded-lg shadow-sm border border-gray-200 ${className}`}>
        <div className="p-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Shop by Category</h3>
        </div>
        <div className="p-4 text-center text-red-600">
          <p>Failed to load categories</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`bg-white rounded-lg shadow-sm border border-gray-200 ${className}`}>
      <div className="p-4 border-b border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900">Shop by Category</h3>
      </div>
      
      <nav className="p-2">
        {categories.map((category) => (
          <Link
            key={category.id}
            href={`/category/${category.id}`}
            className="flex items-center justify-between p-3 text-left hover:bg-gray-50 rounded-lg transition-colors group"
          >
            <div className="flex items-center space-x-3">
              <span className="text-2xl">{category.icon || '📦'}</span>
              <div>
                <h4 className="font-medium text-gray-900 group-hover:text-blue-600">
                  {category.name}
                </h4>
                <p className="text-sm text-gray-500">
                  {category.product_count || 0} products
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-blue-600" />
          </Link>
        ))}
      </nav>
    </div>
  );
};

export default CategoryNavigation;