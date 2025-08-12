// src/controllers/categoriesController.ts
import { Request, Response } from 'express';
import { Models } from '../models';
import { ResponseUtils } from '../utils/response';

/**
 * Categories controller
 */
export class CategoriesController {
  /**
   * Get all categories
   * GET /api/v1/categories
   */
  static getCategories = ResponseUtils.asyncHandler(async (req: Request, res: Response) => {
    const { 
      featured_only,
      include_product_count,
      sort_by = 'sort_order',
      sort_order = 'asc'
    } = req.query;

    try {
      let query = Models.Category.query()
        .where('is_active', true);

      // Filter featured only
      if (featured_only === 'true') {
        query = query.where('is_featured', true);
      }

      // Apply sorting
      const validSortFields = ['name', 'sort_order', 'created_at'];
      const sortField = validSortFields.includes(sort_by as string) ? sort_by as string : 'sort_order';
      const sortDirection = sort_order === 'desc' ? 'desc' : 'asc';
      
      query = query.orderBy(sortField, sortDirection);

      const categories = await query;

      // Add product count if requested - Fixed typing
      let transformedCategories: any[] = categories;
      if (include_product_count === 'true') {
        transformedCategories = await Promise.all(
          categories.map(async category => {
            const productCount = await Models.Product.query()
              .where('category_id', category.id)
              .where('is_active', true)
              .count('* as count')
              .first() as any;

            return {
              ...category,
              product_count: parseInt(productCount?.count || 0)
            };
          })
        );
      }

      return ResponseUtils.success(
        res, 
        transformedCategories, 
        'Categories retrieved successfully'
      );

    } catch (error: any) {
      console.error('Get categories error:', error);
      return ResponseUtils.internalError(res, 'Failed to retrieve categories', error.message);
    }
  });

  /**
   * Get single category by ID
   * GET /api/v1/categories/:id
   */
  static getCategoryById = ResponseUtils.asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;

    try {
      const category = await Models.Category.query()
        .findById(id)
        .where('is_active', true);

      if (!category) {
        return ResponseUtils.notFound(res, 'Category not found');
      }

      // Get product count
      const productCount = await Models.Product.query()
        .where('category_id', category.id)
        .where('is_active', true)
        .count('* as count')
        .first() as any;

      const categoryWithCount = {
        ...category,
        product_count: parseInt(productCount?.count || 0)
      };

      return ResponseUtils.success(res, categoryWithCount, 'Category retrieved successfully');

    } catch (error: any) {
      console.error('Get category by ID error:', error);
      return ResponseUtils.internalError(res, 'Failed to retrieve category', error.message);
    }
  });

  /**
   * Get category by slug
   * GET /api/v1/categories/slug/:slug
   */
  static getCategoryBySlug = ResponseUtils.asyncHandler(async (req: Request, res: Response) => {
    const { slug } = req.params;

    try {
      const category = await Models.Category.query()
        .where('slug', slug)
        .where('is_active', true)
        .first();

      if (!category) {
        return ResponseUtils.notFound(res, 'Category not found');
      }

      // Get product count
      const productCount = await Models.Product.query()
        .where('category_id', category.id)
        .where('is_active', true)
        .count('* as count')
        .first() as any;

      const categoryWithCount = {
        ...category,
        product_count: parseInt(productCount?.count || 0)
      };

      return ResponseUtils.success(res, categoryWithCount, 'Category retrieved successfully');

    } catch (error: any) {
      console.error('Get category by slug error:', error);
      return ResponseUtils.internalError(res, 'Failed to retrieve category', error.message);
    }
  });

  /**
   * Get featured categories
   * GET /api/v1/categories/featured
   */
  static getFeaturedCategories = ResponseUtils.asyncHandler(async (req: Request, res: Response) => {
    const { limit = 6 } = req.query;

    try {
      const categories = await Models.Category.query()
        .where('is_active', true)
        .where('is_featured', true)
        .orderBy('sort_order', 'asc')
        .limit(parseInt(limit as string) || 6);

      // Add product counts
      const categoriesWithCounts = await Promise.all(
        categories.map(async category => {
          const productCount = await Models.Product.query()
            .where('category_id', category.id)
            .where('is_active', true)
            .count('* as count')
            .first() as any;

          return {
            ...category,
            product_count: parseInt(productCount?.count || 0)
          };
        })
      );

      return ResponseUtils.success(
        res, 
        categoriesWithCounts, 
        'Featured categories retrieved successfully'
      );

    } catch (error: any) {
      console.error('Get featured categories error:', error);
      return ResponseUtils.internalError(res, 'Failed to retrieve featured categories', error.message);
    }
  });

  /**
   * Get category statistics
   * GET /api/v1/categories/stats
   */
  static getCategoryStats = ResponseUtils.asyncHandler(async (req: Request, res: Response) => {
    try {
      // Get all categories with product counts
      const categories = await Models.Category.query()
        .where('is_active', true)
        .orderBy('sort_order', 'asc');

      const categoryStats = await Promise.all(
        categories.map(async category => {
          // Get product count
          const productCountResult = await Models.Product.query()
            .where('category_id', category.id)
            .where('is_active', true)
            .count('* as count')
            .first() as any;

          // Get average price
          const avgPriceResult = await Models.Product.query()
            .where('category_id', category.id)
            .where('is_active', true)
            .avg('price_cents as avg_price')
            .first() as any;

          // Get stock count
          const stockResult = await Models.Product.query()
            .where('category_id', category.id)
            .where('is_active', true)
            .sum('stock as total_stock')
            .first() as any;

          return {
            id: category.id,
            name: category.name,
            slug: category.slug,
            icon: category.icon,
            product_count: parseInt(productCountResult?.count || 0),
            average_price_cents: Math.round(parseFloat(avgPriceResult?.avg_price || 0)),
            average_price_ksh: ResponseUtils.formatPrice(Math.round(parseFloat(avgPriceResult?.avg_price || 0))),
            total_stock: parseInt(stockResult?.total_stock || 0),
            is_featured: category.is_featured
          };
        })
      );

      // Calculate overall stats
      const totalProducts = categoryStats.reduce((sum, cat) => sum + cat.product_count, 0);
      const totalCategories = categories.length;
      const featuredCategories = categories.filter(cat => cat.is_featured).length;

      const stats = {
        overview: {
          total_categories: totalCategories,
          featured_categories: featuredCategories,
          total_products: totalProducts,
          categories_with_products: categoryStats.filter(cat => cat.product_count > 0).length
        },
        categories: categoryStats
      };

      return ResponseUtils.success(res, stats, 'Category statistics retrieved successfully');

    } catch (error: any) {
      console.error('Get category stats error:', error);
      return ResponseUtils.internalError(res, 'Failed to retrieve category statistics', error.message);
    }
  });

  /**
   * Get categories with top products
   * GET /api/v1/categories/with-products
   */
  static getCategoriesWithProducts = ResponseUtils.asyncHandler(async (req: Request, res: Response) => {
    const { products_limit = 4 } = req.query;

    try {
      const categories = await Models.Category.query()
        .where('is_active', true)
        .where('is_featured', true)
        .orderBy('sort_order', 'asc');

      const categoriesWithProducts = await Promise.all(
        categories.map(async category => {
          // Get top products for this category
          const products = await Models.Product.query()
            .where('category_id', category.id)
            .where('is_active', true)
            .withGraphJoined('images')
            .orderBy('average_rating', 'desc')
            .orderBy('review_count', 'desc')
            .limit(parseInt(products_limit as string) || 4);

          // Transform products
          const transformedProducts = products.map((product: any) => ({
            id: product.id,
            name: product.name,
            slug: product.slug,
            brand: product.brand,
            price_cents: product.price_cents,
            price_ksh: ResponseUtils.formatPrice(product.price_cents),
            compare_price: product.compare_price,
            compare_price_ksh: product.compare_price ? ResponseUtils.formatPrice(product.compare_price) : null,
            stock: product.stock,
            average_rating: product.average_rating,
            review_count: product.review_count,
            is_featured: product.is_featured,
            primary_image: product.images?.find((img: any) => img.is_primary)?.url || null
          }));

          return {
            id: category.id,
            name: category.name,
            slug: category.slug,
            description: category.description,
            icon: category.icon,
            image_url: category.image_url,
            products: transformedProducts,
            product_count: transformedProducts.length
          };
        })
      );

      // Filter out categories with no products
      const categoriesWithProductsFiltered = categoriesWithProducts.filter(cat => cat.products.length > 0);

      return ResponseUtils.success(
        res,
        categoriesWithProductsFiltered,
        'Categories with products retrieved successfully'
      );

    } catch (error: any) {
      console.error('Get categories with products error:', error);
      return ResponseUtils.internalError(res, 'Failed to retrieve categories with products', error.message);
    }
  });
}