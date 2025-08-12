'use client';

import React from 'react';
import { Filter, X } from 'lucide-react';
import { MainCategory, FilterState } from '@/types/categories';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';

interface CategoryFiltersProps {
  category: MainCategory;
  filters: FilterState;
  onFilterChange: (filters: FilterState) => void;
  onClearFilters: () => void;
  className?: string;
}

const CategoryFilters: React.FC<CategoryFiltersProps> = ({
  category,
  filters,
  onFilterChange,
  onClearFilters,
  className = '',
}) => {
  const handleFilterToggle = (filterType: keyof FilterState, value: string) => {
    const currentValues = filters[filterType] as string[] || [];
    const isSelected = currentValues.includes(value);
    
    const newValues = isSelected
      ? currentValues.filter(v => v !== value)
      : [...currentValues, value];
    
    onFilterChange({
      ...filters,
      [filterType]: newValues.length > 0 ? newValues : undefined,
    });
  };

  const getActiveFiltersCount = () => {
    return Object.values(filters).filter(value => 
      Array.isArray(value) ? value.length > 0 : Boolean(value)
    ).length;
  };

  const activeFiltersCount = getActiveFiltersCount();

  return (
    <div className={`bg-white rounded-lg shadow-sm border border-gray-200 ${className}`}>
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Filter className="w-5 h-5 text-gray-600" />
            <h3 className="text-lg font-semibold text-gray-900">Filters</h3>
            {activeFiltersCount > 0 && (
              <Badge variant="primary" className="text-xs">
                {activeFiltersCount}
              </Badge>
            )}
          </div>
          
          {activeFiltersCount > 0 && (
            <Button
              variant="secondary"
              size="sm"
              onClick={onClearFilters}
              className="text-xs flex items-center space-x-1"
            >
              <X className="w-3 h-3" />
              <span>Clear All</span>
            </Button>
          )}
        </div>
      </div>

      {/* Filter Groups */}
      <div className="p-4 space-y-6">
        {category.filters.map((filterGroup) => (
          <div key={filterGroup.id}>
            <h4 className="font-medium text-gray-900 mb-3">{filterGroup.name}</h4>
            <div className="space-y-2">
              {filterGroup.options.map((option) => {
                const isSelected = (filters[filterGroup.type] as string[] || []).includes(option.value);
                
                return (
                  <label
                    key={option.id}
                    className="flex items-center space-x-3 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => handleFilterToggle(filterGroup.type, option.value)}
                      className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                    />
                    <div className="flex items-center justify-between flex-1">
                      <span className="text-sm text-gray-700">{option.name}</span>
                      {option.count && (
                        <span className="text-xs text-gray-500">({option.count})</span>
                      )}
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default CategoryFilters;