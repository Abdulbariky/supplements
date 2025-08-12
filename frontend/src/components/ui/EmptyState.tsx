// ================================
// src/components/ui/EmptyState.tsx - FIXED: Icon can be string or ReactNode
// ================================
import React from 'react';

interface EmptyStateProps {
  icon?: string | React.ReactNode; // ✅ FIXED: Allow both string and ReactNode
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  className = ''
}) => {
  return (
    <div className={`text-center py-12 ${className}`}>
      {icon && (
        <div className="text-6xl mb-4">
          {typeof icon === 'string' ? icon : icon}
        </div>
      )}
      
      <h3 className="text-xl font-semibold text-gray-900 mb-2">
        {title}
      </h3>
      
      {description && (
        <p className="text-gray-600 mb-6 max-w-md mx-auto">
          {description}
        </p>
      )}
      
      {action && (
        <div className="flex justify-center">
          {action}
        </div>
      )}
    </div>
  );
};

export default EmptyState;