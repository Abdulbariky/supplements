import { Request, Response } from 'express';
import { Models } from '../models';
import { ResponseUtils } from '../utils/response';
import { AuthenticatedRequest, ProductFilters, ProductSortOptions, PaginationOptions } from '../types';

// Type for product with joined data
interface ProductWithRelations {
  id: string;
  name: string;
  slug: string;
  description: string;
  short_description: string;
  brand: string;
  price: number;
  compare_price?: number;
  cost_price?: number;
  stock: number;
  category_id: string;
  is_active: boolean;
  is_featured: boolean;
  average_rating?: number;
  created_at: string;
  updated_at: string;
  category?: {
    id: string;
    name: string;
    slug: string;
    icon?: string;
  };
  images?: Array<{
    id: string;
    url: string;
    alt_text?: string;
    is_primary: boolean;
  }>;
}

/**
 * Products controller
 */
export class ProductsController {
  /* ────────────────────────────────
     Back‑compat aliases & helpers
  ───────────────────────────────── */

  /**
   * Alias for getAllProducts so routes that call
   * ProductsController.getProducts keep working.
   * GET /api/v1/products
   */
  static async getProducts(req: Request, res: Response): Promise<void> {
    // ✅ FIXED: Use ProductsController.getAllProducts instead of this.getAllProducts
    return ProductsController.getAllProducts(req, res);
  }

  /**
   * Fetch a single product by its slug.
   * GET /api/v1/products/slug/:slug
   */
  static async getProductBySlug(req: Request, res: Response): Promise<void> {
    try {
      const { slug } = req.params;

      if (!slug) {
        ResponseUtils.validationError(res, 'Validation failed', [
          { field: 'slug', message: 'Slug is required' }
        ]);
        return;
      }

      const product = await Models.Product.query()
        .withGraphJoined('[category, images]')
        .where('products.is_active', true)
        .andWhere('products.slug', slug)
        .first() as ProductWithRelations | undefined;

      if (!product) {
        ResponseUtils.notFound(res, 'Product not found');
        return;
      }

      const transformedProduct = {
        ...product,
        price_ksh: ResponseUtils.formatPrice(product.price || 0),
        compare_price_ksh: product.compare_price ? ResponseUtils.formatPrice(product.compare_price) : null,
        primary_image: product.images?.find((img) => img.is_primary)?.url || null,
        images: product.images || [],
        discount_percentage: product.compare_price && product.price ?
          Math.round(((product.compare_price - product.price) / product.compare_price) * 100) : null
      };

      ResponseUtils.success(res, 'Product retrieved successfully', transformedProduct);
    } catch (error) {
      console.error('Get product by slug error:', error);
      ResponseUtils.internalError(res, 'Failed to retrieve product', error);
    }
  }

  /**
   * Get all products with pagination and filters
   * GET /api/v1/products
   */
  static async getAllProducts(req: Request, res: Response): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 12;
      const offset = (page - 1) * limit;

      // Build query with proper column qualification
      const query = Models.Product.query()
        .select('products.*')
        .withGraphJoined('[category, images]')
        .where('products.is_active', true)
        .orderBy('products.created_at', 'desc')
        .page(page - 1, limit);

      const result = await query;
      const products = result.results as ProductWithRelations[];
      const total = result.total;

      // Transform products to include proper pricing and images
      const transformedProducts = products.map((product) => ({
        ...product,
        price_ksh: ResponseUtils.formatPrice(product.price || 0),
        compare_price_ksh: product.compare_price ? ResponseUtils.formatPrice(product.compare_price) : null,
        primary_image: product.images?.find((img) => img.is_primary)?.url || null,
        images: product.images || [],
        discount_percentage: product.compare_price && product.price ?
          Math.round(((product.compare_price - product.price) / product.compare_price) * 100) : null
      }));

      const responseData = {
        products: transformedProducts,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
          hasNext: page < Math.ceil(total / limit),
          hasPrev: page > 1
        }
      };

      ResponseUtils.success(res, 'Products retrieved successfully', responseData);
    } catch (error) {
      console.error('Get products error:', error);
      ResponseUtils.error(res, 'Failed to retrieve products', 500, error);
    }
  }

  /**
   * Search products
   * GET /api/v1/products/search?q=query
   */
  static async searchProducts(req: Request, res: Response): Promise<void> {
    try {
      const query = req.query.q as string;
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 12;

      if (!query) {
        ResponseUtils.error(res, 'Search query is required', 400);
        return;
      }

      const searchQuery = Models.Product.query()
        .select('products.*')
        .withGraphJoined('[category, images]')
        .where('products.is_active', true)
        .andWhere((builder) => {
          builder
            .where('products.name', 'ilike', `%${query}%`)
            .orWhere('products.description', 'ilike', `%${query}%`)
            .orWhere('products.brand', 'ilike', `%${query}%`)
            .orWhere('products.short_description', 'ilike', `%${query}%`);
        })
        .orderBy('products.name', 'asc')
        .page(page - 1, limit);

      const result = await searchQuery;
      const products = result.results as ProductWithRelations[];
      const total = result.total;

      // Transform products
      const transformedProducts = products.map((product) => ({
        ...product,
        price_ksh: ResponseUtils.formatPrice(product.price || 0),
        compare_price_ksh: product.compare_price ? ResponseUtils.formatPrice(product.compare_price) : null,
        primary_image: product.images?.find((img) => img.is_primary)?.url || null,
        images: product.images || [],
        discount_percentage: product.compare_price && product.price ?
          Math.round(((product.compare_price - product.price) / product.compare_price) * 100) : null
      }));

      const responseData = {
        products: transformedProducts,
        query,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
          hasNext: page < Math.ceil(total / limit),
          hasPrev: page > 1
        }
      };

      ResponseUtils.success(res, 'Products found', responseData);
    } catch (error) {
      console.error('Search products error:', error);
      ResponseUtils.error(res, 'Search failed', 500, error);
    }
  }

  /**
   * Get featured products
   * GET /api/v1/products/featured
   */
  static async getFeaturedProducts(req: Request, res: Response): Promise<void> {
    try {
      const limit = parseInt(req.query.limit as string) || 8;

      const products = await Models.Product.query()
        .select('products.*')
        .withGraphJoined('[category, images]')
        .where('products.is_active', true)
        .andWhere('products.is_featured', true)
        .orderBy('products.average_rating', 'desc')
        .orderBy('products.created_at', 'desc')
        .limit(limit) as ProductWithRelations[];

      // Transform products
      const transformedProducts = products.map((product) => ({
        ...product,
        price_ksh: ResponseUtils.formatPrice(product.price || 0),
        compare_price_ksh: product.compare_price ? ResponseUtils.formatPrice(product.compare_price) : null,
        primary_image: product.images?.find((img) => img.is_primary)?.url || null,
        images: product.images || [],
        discount_percentage: product.compare_price && product.price ?
          Math.round(((product.compare_price - product.price) / product.compare_price) * 100) : null
      }));

      ResponseUtils.success(res, 'Featured products retrieved successfully', transformedProducts);
    } catch (error) {
      console.error('Get featured products error:', error);
      ResponseUtils.error(res, 'Failed to retrieve featured products', 500, error);
    }
  }

  /**
   * Get products by category
   * GET /api/v1/products/category/:categoryId
   */
  static async getProductsByCategory(req: Request, res: Response): Promise<void> {
    try {
      const categoryId = req.params.categoryId;
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 12;

      // First verify category exists
      const category = await Models.Category.query()
        .findById(categoryId)
        .where('is_active', true);

      if (!category) {
        ResponseUtils.error(res, 'Category not found', 404);
        return;
      }

      const query = Models.Product.query()
        .select('products.*')
        .withGraphJoined('[category, images]')
        .where('products.category_id', categoryId)
        .andWhere('products.is_active', true)
        .orderBy('products.created_at', 'desc')
        .page(page - 1, limit);

      const result = await query;
      const products = result.results as ProductWithRelations[];
      const total = result.total;

      // Transform products
      const transformedProducts = products.map((product) => ({
        ...product,
        price_ksh: ResponseUtils.formatPrice(product.price || 0),
        compare_price_ksh: product.compare_price ? ResponseUtils.formatPrice(product.compare_price) : null,
        primary_image: product.images?.find((img) => img.is_primary)?.url || null,
        images: product.images || [],
        discount_percentage: product.compare_price && product.price ?
          Math.round(((product.compare_price - product.price) / product.compare_price) * 100) : null
      }));

      const responseData = {
        category,
        products: transformedProducts,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
          hasNext: page < Math.ceil(total / limit),
          hasPrev: page > 1
        }
      };

      ResponseUtils.success(res, 'Products retrieved successfully', responseData);
    } catch (error) {
      console.error('Get products by category error:', error);
      ResponseUtils.error(res, 'Failed to retrieve products', 500, error);
    }
  }

  /**
   * Get single product by ID or slug
   * GET /api/v1/products/:id
   */
  static async getProductById(req: Request, res: Response): Promise<void> {
    try {
      const identifier = req.params.id;

      // Try to find by ID first, then by slug
      const product = await Models.Product.query()
        .withGraphJoined('[category, images]')
        .where('products.is_active', true)
        .andWhere((builder) => {
          builder.where('products.id', identifier).orWhere('products.slug', identifier);
        })
        .first() as ProductWithRelations | undefined;

      if (!product) {
        ResponseUtils.error(res, 'Product not found', 404);
        return;
      }

      // Transform product
      const transformedProduct = {
        ...product,
        price_ksh: ResponseUtils.formatPrice(product.price || 0),
        compare_price_ksh: product.compare_price ? ResponseUtils.formatPrice(product.compare_price) : null,
        primary_image: product.images?.find((img) => img.is_primary)?.url || null,
        images: product.images || [],
        discount_percentage: product.compare_price && product.price ?
          Math.round(((product.compare_price - product.price) / product.compare_price) * 100) : null
      };

      ResponseUtils.success(res, 'Product retrieved successfully', transformedProduct);
    } catch (error) {
      console.error('Get product by ID error:', error);
      ResponseUtils.error(res, 'Failed to retrieve product', 500, error);
    }
  }

  /**
   * Get related products
   * GET /api/v1/products/:id/related
   */
  static async getRelatedProducts(req: Request, res: Response): Promise<void> {
    try {
      const productId = req.params.id;
      const limit = parseInt(req.query.limit as string) || 6;

      // Get the product first to find its category
      const product = await Models.Product.query()
        .findById(productId)
        .where('products.is_active', true);

      if (!product) {
        ResponseUtils.error(res, 'Product not found', 404);
        return;
      }

      // Get related products from same category
      const relatedProducts = await Models.Product.query()
        .select('products.*')
        .withGraphJoined('[category, images]')
        .where('products.category_id', product.category_id)
        .andWhere('products.is_active', true)
        .andWhere('products.id', '!=', productId)
        .orderBy('products.average_rating', 'desc')
        .limit(limit) as ProductWithRelations[];

      // Transform products
      const transformedProducts = relatedProducts.map((product) => ({
        ...product,
        price_ksh: ResponseUtils.formatPrice(product.price || 0),
        compare_price_ksh: product.compare_price ? ResponseUtils.formatPrice(product.compare_price) : null,
        primary_image: product.images?.find((img) => img.is_primary)?.url || null,
        images: product.images || [],
        discount_percentage: product.compare_price && product.price ?
          Math.round(((product.compare_price - product.price) / product.compare_price) * 100) : null
      }));

      ResponseUtils.success(res, 'Related products retrieved successfully', transformedProducts);
    } catch (error) {
      console.error('Get related products error:', error);
      ResponseUtils.error(res, 'Failed to retrieve related products', 500, error);
    }
  }
}