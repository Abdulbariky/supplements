'use client';

import React, { useState } from 'react';
import { ChevronRight, Users } from 'lucide-react';
import { Benefit, MainCategory } from '@/types/categories';
import { Product } from '@/types';
import ProductCard from '@/components/product/ProductCard';
import Badge from '@/components/ui/Badge';

interface BenefitsGridProps {
  category: MainCategory;
  products: Product[];
  className?: string;
}

const BenefitsGrid: React.FC<BenefitsGridProps> = ({
  category,
  products,
  className = '',
}) => {
  const [selectedBenefit, setSelectedBenefit] = useState<string | null>(null);

  const getProductsForBenefit = (benefit: Benefit): Product[] => {
    return products.filter(product => 
      benefit.productIds.includes(product._id) || 
      product.benefits?.some(b => b.toLowerCase().includes(benefit.name.toLowerCase()))
    );
  };

  const handleBenefitClick = (benefitId: string) => {
    setSelectedBenefit(selectedBenefit === benefitId ? null : benefitId);
  };

  return (
    <div className={className}>
      {/* Benefits Header */}
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">
          Shop by Health Benefits
        </h2>
        <p className="text-gray-600">
          Find the perfect {category.name.toLowerCase()} for your specific health goals
        </p>
      </div>

      {/* Benefits Grid */}
      <div className="space-y-4">
        {category.benefits.map((benefit) => {
          const benefitProducts = getProductsForBenefit(benefit);
          const isExpanded = selectedBenefit === benefit.id;

          return (
            <div
              key={benefit.id}
              className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden"
            >
              {/* Benefit Header */}
              <button
                onClick={() => handleBenefitClick(benefit.id)}
                className="w-full p-6 flex items-center justify-between hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center text-2xl">
                    {benefit.icon}
                  </div>
                  <div className="text-left">
                    <h3 className="text-lg font-semibold text-gray-900">
                      {benefit.name}
                    </h3>
                    <p className="text-sm text-gray-600">
                      {benefit.description}
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-3">
                  <Badge variant="secondary" className="flex items-center space-x-1">
                    <Users className="w-3 h-3" />
                    <span>{benefitProducts.length} products</span>
                  </Badge>
                  <ChevronRight
                    className={`w-5 h-5 text-gray-400 transition-transform ${
                      isExpanded ? 'rotate-90' : ''
                    }`}
                  />
                </div>
              </button>

              {/* Expanded Products */}
              {isExpanded && (
                <div className="border-t border-gray-200 p-6 bg-gray-50">
                  {benefitProducts.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                      {benefitProducts.map((product) => (
                        <ProductCard key={product._id} product={product} />
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <div className="text-4xl mb-4">🔍</div>
                      <h4 className="text-lg font-semibold text-gray-900 mb-2">
                        No products found
                      </h4>
                      <p className="text-gray-600">
                        We're working on adding more products for {benefit.name.toLowerCase()}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default BenefitsGrid;