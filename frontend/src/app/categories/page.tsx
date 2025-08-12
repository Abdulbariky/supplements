// ================================
// src/app/categories/page.tsx - NEW Categories page
// ================================
'use client';

import React from 'react';
import { useCategories } from '@/hooks/useCategories';
import { transformToMainCategories } from '@/data/categories';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import Loading from '@/components/ui/Loading';

export default function CategoriesPage() {
  const { categories, loading, error } = useCategories();

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loading />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-400 text-6xl mb-4">⚠️</div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Error Loading Categories</h3>
          <p className="text-gray-600">{error}</p>
        </div>
      </div>
    );
  }

  const mainCategories = transformToMainCategories(categories);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Shop by Category</h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Browse our comprehensive selection of health and wellness products organized by category.
          </p>
        </div>

        {/* Categories Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {mainCategories.map((category) => (
            <Link
              key={category.id}
              href={`/category/${category.id}`}
              className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-lg transition-shadow group"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="text-4xl">{category.icon}</div>
                <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-blue-600 transition-colors" />
              </div>
              
              <h3 className="text-xl font-semibold text-gray-900 group-hover:text-blue-600 mb-2 transition-colors">
                {category.name}
              </h3>
              
              <p className="text-gray-600 mb-4 line-clamp-2">
                {category.description}
              </p>
              
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-500">
                  {category.productCount} products
                </span>
                <span className="text-sm text-blue-600 font-medium">
                  View Products →
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}