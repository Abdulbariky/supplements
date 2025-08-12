export interface CategoryFilter {
  id: string;
  name: string;
  type: 'availability' | 'weight' | 'flavour' | 'status';
  options: FilterOption[];
}

export interface FilterOption {
  id: string;
  name: string;
  value: string;
  count?: number;
}

export interface Benefit {
  id: string;
  name: string;
  description: string;
  icon: string;
  productIds: string[];
}

export interface SubCategory {
  id: string;
  name: string;
  description: string;
  image: string;
  productCount: number;
}

export interface MainCategory {
  id: string;
  name: string;
  description: string;
  icon: string;
  image: string;
  subCategories: SubCategory[];
  filters: CategoryFilter[];
  benefits: Benefit[];
  productCount: number;
}

export interface FilterState {
  availability?: string[];
  weight?: string[];
  flavour?: string[];
  status?: string[];
  benefits?: string[];
  priceRange?: [number, number];
}