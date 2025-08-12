import { Request, Response } from 'express';
import { Models } from '../models';
import { ResponseUtils } from '../utils/response';

interface AuthenticatedRequest extends Request {
  user?: {
    userId: string;
    email: string;
    role: string;
    id?: string;
    first_name?: string;
    last_name?: string;
  };
}

export class AdminController {
  // ================================
  // HELPER METHODS
  // ================================
  
  private static getUserIdFromToken(req: AuthenticatedRequest): string | undefined {
    return req.user?.id || req.user?.userId;
  }

  private static async isAdmin(userId?: string): Promise<boolean> {
    if (!userId) return false;
    try {
      const user = await Models.User.query().findById(userId);
      return user?.role === 'admin';
    } catch {
      return false;
    }
  }

  // ================================
  // DASHBOARD ANALYTICS
  // ================================
  
  static async getDashboard(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = AdminController.getUserIdFromToken(req);
      
      console.log('🎯 Dashboard request from user:', userId);
      console.log('🎯 User object:', req.user);
      
      if (!await AdminController.isAdmin(userId)) {
        return res.status(403).json({ success: false, message: 'Admin access required' });
      }

      // Get comprehensive dashboard data
      const [
        totalUsers,
        totalProducts,
        totalOrders,
        totalRevenue,
        recentOrders,
        lowStockProducts,
        ordersByStatus,
        topProducts,
        recentUsers,
        categoryStats
      ] = await Promise.all([
        // Total counts
        Models.User.query().count('id as count').first(),
        Models.Product.query().count('id as count').first(),
        Models.Order.query().count('id as count').first(),
        
        // Revenue calculation
        Models.Order.query()
          .where('payment_status', 'paid')
          .sum('total_amount as total')
          .first(),
        
        // Recent orders with user info
        Models.Order.query()
          .withGraphFetched('[user]')
          .orderBy('created_at', 'desc')
          .limit(10),
        
        // Low stock products
        Models.Product.query()
          .where('track_stock', true)
          .whereRaw('stock <= low_stock_threshold')
          .where('stock', '>', 0)
          .withGraphFetched('[category]')
          .orderBy('stock', 'asc')
          .limit(10),
        
        // Orders by status
        Models.Order.query()
          .select('status')
          .count('* as count')
          .groupBy('status'),
        
        // Top selling products (last 30 days)
        Models.OrderItem.query()
          .select('product_id', 'product_name', 'product_brand')
          .sum('quantity as total_sold')
          .sum('total_price as total_revenue')
          .count('* as order_count')
          .where('created_at', '>=', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString())
          .groupBy('product_id', 'product_name', 'product_brand')
          .orderBy('total_sold', 'desc')
          .limit(5),
        
        // Recent users
        Models.User.query()
          .select('id', 'email', 'first_name', 'last_name', 'role', 'created_at')
          .orderBy('created_at', 'desc')
          .limit(5),
        
        // Category statistics
        Models.Category.query()
          .select('categories.id', 'categories.name')
          .count('products.id as product_count')
          .leftJoin('products', 'categories.id', 'products.category_id')
          .where('categories.is_active', true)
          .groupBy('categories.id', 'categories.name')
          .orderBy('product_count', 'desc')
      ]);

      // Process the data
      const dashboardData = {
        admin_verified: true,
        user: {
          id: req.user?.id,
          email: req.user?.email,
          role: req.user?.role
        },
        
        overview: {
          total_users: parseInt((totalUsers as any)?.count || '0'),
          total_products: parseInt((totalProducts as any)?.count || '0'),
          total_orders: parseInt((totalOrders as any)?.count || '0'),
          total_revenue: parseInt((totalRevenue as any)?.total || '0'),
          total_revenue_ksh: `KSh ${parseInt((totalRevenue as any)?.total || '0').toLocaleString()}`
        },
        
        recent_orders: (recentOrders as any[]).map(order => ({
          id: order.id,
          order_number: order.order_number,
          customer_name: order.user ? `${order.user.first_name} ${order.user.last_name}` : 'Unknown',
          customer_email: order.user?.email || order.customer_email,
          total_amount: order.total_amount,
          total_amount_ksh: `KSh ${order.total_amount.toLocaleString()}`,
          status: order.status,
          payment_status: order.payment_status,
          created_at: order.created_at
        })),
        
        low_stock_products: (lowStockProducts as any[]).map(product => ({
          id: product.id,
          name: product.name,
          brand: product.brand,
          stock: product.stock,
          low_stock_threshold: product.low_stock_threshold,
          category_name: product.category?.name || 'No Category',
          price_ksh: `KSh ${(product.price || 0).toLocaleString()}`
        })),
        
        orders_by_status: (ordersByStatus as any[]).reduce((acc: any, item: any) => {
          acc[item.status] = parseInt(item.count);
          return acc;
        }, {}),
        
        top_products: (topProducts as any[]).map(item => ({
          product_id: item.product_id,
          name: item.product_name,
          brand: item.product_brand,
          total_sold: parseInt(item.total_sold),
          total_revenue: parseInt(item.total_revenue),
          total_revenue_ksh: `KSh ${parseInt(item.total_revenue).toLocaleString()}`,
          order_count: parseInt(item.order_count)
        })),
        
        recent_users: (recentUsers as any[]).map(user => ({
          id: user.id,
          email: user.email,
          name: `${user.first_name} ${user.last_name}`,
          role: user.role,
          created_at: user.created_at
        })),
        
        category_stats: (categoryStats as any[]).map(cat => ({
          id: cat.id,
          name: cat.name,
          product_count: parseInt(cat.product_count || '0')
        })),

        timestamp: new Date().toISOString()
      };

      console.log('✅ Dashboard data prepared successfully');
      return res.status(200).json({ 
        success: true, 
        message: 'Admin dashboard access verified', 
        data: dashboardData 
      });
    } catch (error) {
      console.error('💥 Admin dashboard error:', error);
      return res.status(500).json({ 
        success: false, 
        message: 'Failed to load dashboard data',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  // ================================
  // PRODUCT MANAGEMENT
  // ================================

  static async getProducts(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = AdminController.getUserIdFromToken(req);
      
      if (!await AdminController.isAdmin(userId)) {
        return res.status(403).json({ success: false, message: 'Admin access required' });
      }

      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const search = req.query.search as string;
      const category_id = req.query.category_id as string;
      const status = req.query.status as string;

      let query = Models.Product.query()
        .withGraphFetched('[category, images]')
        .orderBy('created_at', 'desc');

      if (search) {
        query = query.where(builder => {
          builder.where('name', 'ilike', `%${search}%`)
            .orWhere('brand', 'ilike', `%${search}%`)
            .orWhere('sku', 'ilike', `%${search}%`);
        });
      }

      if (category_id) {
        query = query.where('category_id', category_id);
      }

      if (status) {
        query = query.where('status', status);
      }

      const result = await query.page(page - 1, limit);
      const products = result.results as any[];

      const transformedProducts = products.map(product => ({
        id: product.id,
        name: product.name,
        slug: product.slug,
        brand: product.brand,
        sku: product.sku,
        price: product.price,
        price_ksh: `KSh ${(product.price || 0).toLocaleString()}`,
        compare_price: product.compare_price,
        compare_price_ksh: product.compare_price ? `KSh ${product.compare_price.toLocaleString()}` : null,
        stock: product.stock,
        low_stock_threshold: product.low_stock_threshold,
        category_id: product.category_id,
        category_name: product.category?.name || 'No Category',
        is_active: product.is_active,
        is_featured: product.is_featured,
        status: product.status,
        track_stock: product.track_stock,
        average_rating: product.average_rating || 0,
        review_count: product.review_count || 0,
        primary_image: product.images?.find((img: any) => img.is_primary)?.url || null,
        image_count: product.images?.length || 0,
        stock_status: product.track_stock ? 
          (product.stock <= 0 ? 'out_of_stock' : 
           product.stock <= product.low_stock_threshold ? 'low_stock' : 'in_stock') : 'unlimited',
        created_at: product.created_at,
        updated_at: product.updated_at
      }));

      return res.status(200).json({ 
        success: true, 
        message: 'Products retrieved successfully', 
        data: {
          products: transformedProducts,
          pagination: {
            page,
            limit,
            total: result.total,
            totalPages: Math.ceil(result.total / limit),
            hasNext: page < Math.ceil(result.total / limit),
            hasPrev: page > 1
          }
        }
      });
    } catch (error) {
      console.error('Get products error:', error);
      return res.status(500).json({ success: false, message: 'Failed to retrieve products' });
    }
  }

  static async createProduct(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = AdminController.getUserIdFromToken(req);
      
      if (!await AdminController.isAdmin(userId)) {
        return res.status(403).json({ success: false, message: 'Admin access required' });
      }

      const { 
        name, 
        description, 
        short_description,
        brand,
        price, 
        compare_price,
        cost_price,
        category_id, 
        sku,
        stock = 0,
        low_stock_threshold = 10,
        track_stock = true,
        weight,
        serving_size,
        servings_per_container,
        ingredients = [],
        benefits = [],
        features = [],
        usage_instructions,
        warnings,
        storage_instructions,
        is_active = true,
        is_featured = false,
        status = 'active',
        images = []
      } = req.body;

      if (!name || !description || !brand || !price || !category_id) {
        return res.status(400).json({ 
          success: false, 
          message: 'Name, description, brand, price, and category are required' 
        });
      }

      // Verify category exists
      const category = await Models.Category.query().findById(category_id);
      if (!category) {
        return res.status(400).json({ success: false, message: 'Invalid category' });
      }

      // Create the product
      const productData = {
        name: name.trim(),
        description: description.trim(),
        short_description: short_description?.trim(),
        brand: brand.trim(),
        price: parseInt(price),
        compare_price: compare_price ? parseInt(compare_price) : undefined,
        cost_price: cost_price ? parseInt(cost_price) : undefined,
        category_id,
        sku: sku?.trim(),
        stock: parseInt(stock),
        low_stock_threshold: parseInt(low_stock_threshold),
        track_stock: Boolean(track_stock),
        weight: weight?.trim(),
        serving_size: serving_size?.trim(),
        servings_per_container: servings_per_container ? parseInt(servings_per_container) : undefined,
        ingredients: Array.isArray(ingredients) ? ingredients : [],
        benefits: Array.isArray(benefits) ? benefits : [],
        features: Array.isArray(features) ? features : [],
        usage_instructions: usage_instructions?.trim(),
        warnings: warnings?.trim(),
        storage_instructions: storage_instructions?.trim(),
        is_active: Boolean(is_active),
        is_featured: Boolean(is_featured),
        status,
        average_rating: 0,
        review_count: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      const product = await Models.Product.query().insert(productData);

      // Add images if provided
      if (Array.isArray(images) && images.length > 0) {
        for (let i = 0; i < images.length; i++) {
          const image = images[i];
          await Models.ProductImage.query().insert({
            product_id: product.id,
            url: image.url,
            alt_text: image.alt_text || product.name,
            is_primary: i === 0, // First image is primary
            sort_order: i,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          });
        }
      }

      // Fetch the complete product with relations
      const completeProduct = await Models.Product.query()
        .findById(product.id)
        .withGraphFetched('[category, images]');

      return res.status(201).json({ 
        success: true, 
        message: 'Product created successfully', 
        data: completeProduct 
      });
    } catch (error) {
      console.error('Create product error:', error);
      return res.status(500).json({ success: false, message: 'Failed to create product' });
    }
  }

  static async updateProduct(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = AdminController.getUserIdFromToken(req);
      
      if (!await AdminController.isAdmin(userId)) {
        return res.status(403).json({ success: false, message: 'Admin access required' });
      }

      const { id } = req.params;
      const updateData = { ...req.body, updated_at: new Date().toISOString() };

      // Remove undefined values and handle special fields
      Object.keys(updateData).forEach(key => {
        if (updateData[key] === undefined) {
          delete updateData[key];
        }
      });

      // Convert price fields to integers if provided
      if (updateData.price) updateData.price = parseInt(updateData.price);
      if (updateData.compare_price) updateData.compare_price = parseInt(updateData.compare_price);
      if (updateData.cost_price) updateData.cost_price = parseInt(updateData.cost_price);
      if (updateData.stock) updateData.stock = parseInt(updateData.stock);
      if (updateData.low_stock_threshold) updateData.low_stock_threshold = parseInt(updateData.low_stock_threshold);

      const product = await Models.Product.query().patchAndFetchById(id, updateData);

      if (!product) {
        return res.status(404).json({ success: false, message: 'Product not found' });
      }

      // Fetch with relations
      const completeProduct = await Models.Product.query()
        .findById(id)
        .withGraphFetched('[category, images]');

      return res.status(200).json({ 
        success: true, 
        message: 'Product updated successfully', 
        data: completeProduct 
      });
    } catch (error) {
      console.error('Update product error:', error);
      return res.status(500).json({ success: false, message: 'Failed to update product' });
    }
  }

  static async deleteProduct(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = AdminController.getUserIdFromToken(req);
      
      if (!await AdminController.isAdmin(userId)) {
        return res.status(403).json({ success: false, message: 'Admin access required' });
      }

      const { id } = req.params;

      // Check if product exists
      const product = await Models.Product.query().findById(id);
      if (!product) {
        return res.status(404).json({ success: false, message: 'Product not found' });
      }

      // Check if product has orders (prevent deletion if it does)
      const orderItems = await Models.OrderItem.query().where('product_id', id).limit(1);
      if (orderItems.length > 0) {
        // Instead of deleting, deactivate the product
        await Models.Product.query().patchAndFetchById(id, {
          is_active: false,
          status: 'archived',
          updated_at: new Date().toISOString()
        });
        
        return res.status(200).json({ 
          success: true, 
          message: 'Product archived successfully (has existing orders)' 
        });
      }

      // Safe to delete - remove images first, then product
      await Models.ProductImage.query().delete().where('product_id', id);
      const deletedCount = await Models.Product.query().deleteById(id);

      return res.status(200).json({ success: true, message: 'Product deleted successfully' });
    } catch (error) {
      console.error('Delete product error:', error);
      return res.status(500).json({ success: false, message: 'Failed to delete product' });
    }
  }

  // ================================
  // STOCK MANAGEMENT
  // ================================

  static async updateStock(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = AdminController.getUserIdFromToken(req);
      
      if (!await AdminController.isAdmin(userId)) {
        return res.status(403).json({ success: false, message: 'Admin access required' });
      }

      const { id } = req.params;
      const { stock, low_stock_threshold, track_stock } = req.body;

      if (stock === undefined || stock < 0) {
        return res.status(400).json({ success: false, message: 'Valid stock quantity is required' });
      }

      const updateData: any = {
        stock: parseInt(stock),
        updated_at: new Date().toISOString()
      };

      if (low_stock_threshold !== undefined) {
        updateData.low_stock_threshold = parseInt(low_stock_threshold);
      }

      if (track_stock !== undefined) {
        updateData.track_stock = Boolean(track_stock);
      }

      const product = await Models.Product.query().patchAndFetchById(id, updateData);

      if (!product) {
        return res.status(404).json({ success: false, message: 'Product not found' });
      }

      return res.status(200).json({ 
        success: true, 
        message: 'Stock updated successfully', 
        data: {
          id: product.id,
          name: product.name,
          stock: product.stock,
          low_stock_threshold: product.low_stock_threshold,
          track_stock: product.track_stock,
          stock_status: product.track_stock ? 
            (product.stock <= 0 ? 'out_of_stock' : 
             product.stock <= product.low_stock_threshold ? 'low_stock' : 'in_stock') : 'unlimited'
        }
      });
    } catch (error) {
      console.error('Update stock error:', error);
      return res.status(500).json({ success: false, message: 'Failed to update stock' });
    }
  }

  static async bulkUpdateStock(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = AdminController.getUserIdFromToken(req);
      
      if (!await AdminController.isAdmin(userId)) {
        return res.status(403).json({ success: false, message: 'Admin access required' });
      }

      const { updates } = req.body; // Array of { id, stock, low_stock_threshold? }

      if (!Array.isArray(updates) || updates.length === 0) {
        return res.status(400).json({ success: false, message: 'Updates array is required' });
      }

      const results = [];
      const errors = [];

      for (const update of updates) {
        try {
          const { id, stock, low_stock_threshold } = update;
          
          if (!id || stock === undefined || stock < 0) {
            errors.push({ id, error: 'Invalid stock data' });
            continue;
          }

          const updateData: any = {
            stock: parseInt(stock),
            updated_at: new Date().toISOString()
          };

          if (low_stock_threshold !== undefined) {
            updateData.low_stock_threshold = parseInt(low_stock_threshold);
          }

          const product = await Models.Product.query().patchAndFetchById(id, updateData);
          
          if (product) {
            results.push({
              id: product.id,
              name: product.name,
              stock: product.stock,
              low_stock_threshold: product.low_stock_threshold
            });
          } else {
            errors.push({ id, error: 'Product not found' });
          }
        } catch (error) {
          errors.push({ id: update.id, error: 'Update failed' });
        }
      }

      return res.status(200).json({ 
        success: true, 
        message: `Bulk stock update completed. ${results.length} updated, ${errors.length} errors.`, 
        data: { updated: results, errors }
      });
    } catch (error) {
      console.error('Bulk update stock error:', error);
      return res.status(500).json({ success: false, message: 'Failed to bulk update stock' });
    }
  }

  static async getLowStockProducts(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = AdminController.getUserIdFromToken(req);
      
      if (!await AdminController.isAdmin(userId)) {
        return res.status(403).json({ success: false, message: 'Admin access required' });
      }

      const limit = parseInt(req.query.limit as string) || 50;

      const lowStockProducts = await Models.Product.query()
        .where('track_stock', true)
        .where('is_active', true)
        .whereRaw('stock <= low_stock_threshold')
        .withGraphFetched('[category]')
        .orderBy('stock', 'asc')
        .limit(limit);

      const transformedProducts = lowStockProducts.map(product => ({
        id: product.id,
        name: product.name,
        brand: product.brand,
        sku: product.sku,
        stock: product.stock,
        low_stock_threshold: product.low_stock_threshold,
        category_name: (product as any).category?.name || 'No Category',
        price_ksh: `KSh ${(product.price || 0).toLocaleString()}`,
        stock_status: product.stock <= 0 ? 'out_of_stock' : 'low_stock'
      }));

      return res.status(200).json({ 
        success: true, 
        message: 'Low stock products retrieved successfully', 
        data: transformedProducts 
      });
    } catch (error) {
      console.error('Get low stock products error:', error);
      return res.status(500).json({ success: false, message: 'Failed to retrieve low stock products' });
    }
  }

  // ================================
  // CATEGORY MANAGEMENT
  // ================================

  static async getCategories(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = AdminController.getUserIdFromToken(req);
      
      if (!await AdminController.isAdmin(userId)) {
        return res.status(403).json({ success: false, message: 'Admin access required' });
      }

      const categories = await Models.Category.query()
        .select('categories.*')
        .count('products.id as product_count')
        .leftJoin('products', 'categories.id', 'products.category_id')
        .groupBy('categories.id')
        .orderBy('categories.sort_order')
        .orderBy('categories.name');

      const transformedCategories = categories.map(category => ({
        id: category.id,
        name: category.name,
        slug: category.slug,
        description: category.description,
        icon: category.icon,
        image_url: category.image_url,
        parent_id: category.parent_id,
        is_active: category.is_active,
        is_featured: category.is_featured,
        sort_order: category.sort_order,
        product_count: parseInt((category as any).product_count || '0'),
        created_at: category.created_at,
        updated_at: category.updated_at
      }));

      return res.status(200).json({ 
        success: true, 
        message: 'Categories retrieved successfully', 
        data: transformedCategories 
      });
    } catch (error) {
      console.error('Get categories error:', error);
      return res.status(500).json({ success: false, message: 'Failed to retrieve categories' });
    }
  }

  static async createCategory(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = AdminController.getUserIdFromToken(req);
      
      if (!await AdminController.isAdmin(userId)) {
        return res.status(403).json({ success: false, message: 'Admin access required' });
      }

      const { 
        name, 
        description, 
        icon, 
        image_url, 
        parent_id,
        is_active = true,
        is_featured = false,
        sort_order = 0
      } = req.body;

      if (!name) {
        return res.status(400).json({ success: false, message: 'Name is required' });
      }

      // Check if parent exists (if provided)
      if (parent_id) {
        const parentCategory = await Models.Category.query().findById(parent_id);
        if (!parentCategory) {
          return res.status(400).json({ success: false, message: 'Parent category not found' });
        }
      }

      const categoryData = {
        name: name.trim(),
        description: description?.trim(),
        icon: icon?.trim(),
        image_url: image_url?.trim(),
        parent_id: parent_id || undefined,
        is_active: Boolean(is_active),
        is_featured: Boolean(is_featured),
        sort_order: parseInt(sort_order),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      const category = await Models.Category.query().insert(categoryData);

      return res.status(201).json({ 
        success: true, 
        message: 'Category created successfully', 
        data: category 
      });
    } catch (error) {
      console.error('Create category error:', error);
      return res.status(500).json({ success: false, message: 'Failed to create category' });
    }
  }

  static async updateCategory(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = AdminController.getUserIdFromToken(req);
      
      if (!await AdminController.isAdmin(userId)) {
        return res.status(403).json({ success: false, message: 'Admin access required' });
      }

      const { id } = req.params;
      const updateData = { ...req.body, updated_at: new Date().toISOString() };

      // Remove undefined values
      Object.keys(updateData).forEach(key => {
        if (updateData[key] === undefined) {
          delete updateData[key];
        }
      });

      const category = await Models.Category.query().patchAndFetchById(id, updateData);

      if (!category) {
        return res.status(404).json({ success: false, message: 'Category not found' });
      }

      return res.status(200).json({ 
        success: true, 
        message: 'Category updated successfully', 
        data: category 
      });
    } catch (error) {
      console.error('Update category error:', error);
      return res.status(500).json({ success: false, message: 'Failed to update category' });
    }
  }

  static async deleteCategory(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = AdminController.getUserIdFromToken(req);
      
      if (!await AdminController.isAdmin(userId)) {
        return res.status(403).json({ success: false, message: 'Admin access required' });
      }

      const { id } = req.params;

      // Check if category has products
      const productCount = await Models.Product.query().where('category_id', id).count('id as count').first();
      if (parseInt((productCount as any)?.count || '0') > 0) {
        return res.status(400).json({ 
          success: false, 
          message: 'Cannot delete category with products. Move products to another category first.' 
        });
      }

      // Check if category has subcategories
      const subcategoryCount = await Models.Category.query().where('parent_id', id).count('id as count').first();
      if (parseInt((subcategoryCount as any)?.count || '0') > 0) {
        return res.status(400).json({ 
          success: false, 
          message: 'Cannot delete category with subcategories. Delete subcategories first.' 
        });
      }

      const deletedCount = await Models.Category.query().deleteById(id);

      if (deletedCount === 0) {
        return res.status(404).json({ success: false, message: 'Category not found' });
      }

      return res.status(200).json({ success: true, message: 'Category deleted successfully' });
    } catch (error) {
      console.error('Delete category error:', error);
      return res.status(500).json({ success: false, message: 'Failed to delete category' });
    }
  }

  // ================================
  // ORDER MANAGEMENT
  // ================================

  static async getOrders(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = AdminController.getUserIdFromToken(req);
      
      if (!await AdminController.isAdmin(userId)) {
        return res.status(403).json({ success: false, message: 'Admin access required' });
      }

      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const status = req.query.status as string;
      const payment_status = req.query.payment_status as string;
      const search = req.query.search as string;

      let query = Models.Order.query()
        .withGraphFetched('[user, order_items.[product], shipping_address, billing_address]')
        .orderBy('created_at', 'desc');

      if (status) {
        query = query.where('status', status);
      }

      if (payment_status) {
        query = query.where('payment_status', payment_status);
      }

      if (search) {
        query = query.where(builder => {
          builder.where('order_number', 'ilike', `%${search}%`)
            .orWhere('customer_email', 'ilike', `%${search}%`);
        });
      }

      const result = await query.page(page - 1, limit);
      const orders = result.results as any[];

      const transformedOrders = orders.map(order => ({
        id: order.id,
        order_number: order.order_number,
        customer_name: order.user ? `${order.user.first_name} ${order.user.last_name}` : 'Guest',
        customer_email: order.customer_email,
        status: order.status,
        payment_status: order.payment_status,
        payment_method: order.payment_method,
        subtotal: order.subtotal,
        subtotal_ksh: `KSh ${order.subtotal.toLocaleString()}`,
        discount_amount: order.discount_amount,
        discount_amount_ksh: `KSh ${order.discount_amount.toLocaleString()}`,
        shipping_cost: order.shipping_cost,
        shipping_cost_ksh: `KSh ${order.shipping_cost.toLocaleString()}`,
        total_amount: order.total_amount,
        total_amount_ksh: `KSh ${order.total_amount.toLocaleString()}`,
        item_count: order.order_items?.length || 0,
        shipping_method: order.shipping_method,
        tracking_number: order.tracking_number,
        estimated_delivery: order.estimated_delivery,
        actual_delivery: order.actual_delivery,
        created_at: order.created_at,
        updated_at: order.updated_at,
        shipping_address: order.shipping_address ? {
          full_name: `${order.shipping_address.first_name} ${order.shipping_address.last_name}`,
          address_line_1: order.shipping_address.address_line_1,
          city: order.shipping_address.city,
          county: order.shipping_address.county,
          phone: order.shipping_address.phone
        } : null
      }));

      return res.status(200).json({ 
        success: true, 
        message: 'Orders retrieved successfully', 
        data: {
          orders: transformedOrders,
          pagination: {
            page,
            limit,
            total: result.total,
            totalPages: Math.ceil(result.total / limit),
            hasNext: page < Math.ceil(result.total / limit),
            hasPrev: page > 1
          }
        }
      });
    } catch (error) {
      console.error('Get orders error:', error);
      return res.status(500).json({ success: false, message: 'Failed to retrieve orders' });
    }
  }

  static async getOrderById(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = AdminController.getUserIdFromToken(req);
      
      if (!await AdminController.isAdmin(userId)) {
        return res.status(403).json({ success: false, message: 'Admin access required' });
      }

      const { id } = req.params;

      const order = await Models.Order.query()
        .findById(id)
        .withGraphFetched('[user, order_items.[product.[images]], shipping_address, billing_address]');

      if (!order) {
        return res.status(404).json({ success: false, message: 'Order not found' });
      }

      const transformedOrder = {
        ...(order as any),
        subtotal_ksh: `KSh ${(order as any).subtotal.toLocaleString()}`,
        discount_amount_ksh: `KSh ${(order as any).discount_amount.toLocaleString()}`,
        shipping_cost_ksh: `KSh ${(order as any).shipping_cost.toLocaleString()}`,
        total_amount_ksh: `KSh ${(order as any).total_amount.toLocaleString()}`,
        order_items: (order as any).order_items?.map((item: any) => ({
          ...item,
          unit_price_ksh: `KSh ${item.unit_price.toLocaleString()}`,
          total_price_ksh: `KSh ${item.total_price.toLocaleString()}`,
          product: {
            ...item.product,
            price_ksh: `KSh ${(item.product?.price || 0).toLocaleString()}`,
            primary_image: item.product?.images?.find((img: any) => img.is_primary)?.url || null
          }
        }))
      };

      return res.status(200).json({ 
        success: true, 
        message: 'Order retrieved successfully', 
        data: transformedOrder 
      });
    } catch (error) {
      console.error('Get order by ID error:', error);
      return res.status(500).json({ success: false, message: 'Failed to retrieve order' });
    }
  }

  static async updateOrderStatus(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = AdminController.getUserIdFromToken(req);
      
      if (!await AdminController.isAdmin(userId)) {
        return res.status(403).json({ success: false, message: 'Admin access required' });
      }

      const { id } = req.params;
      const { status, payment_status, tracking_number, admin_notes } = req.body;

      const validStatuses = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'returned', 'refunded'];
      const validPaymentStatuses = ['pending', 'paid', 'failed', 'refunded', 'partially_refunded'];
      
      if (status && !validStatuses.includes(status)) {
        return res.status(400).json({ 
          success: false, 
          message: `Status must be one of: ${validStatuses.join(', ')}`
        });
      }

      if (payment_status && !validPaymentStatuses.includes(payment_status)) {
        return res.status(400).json({ 
          success: false, 
          message: `Payment status must be one of: ${validPaymentStatuses.join(', ')}`
        });
      }

      const updateData: any = {
        updated_at: new Date().toISOString()
      };

      if (status) updateData.status = status;
      if (payment_status) updateData.payment_status = payment_status;
      if (tracking_number) updateData.tracking_number = tracking_number;
      if (admin_notes) updateData.admin_notes = admin_notes;

      // Set status-specific timestamps
      if (status === 'confirmed') updateData.confirmed_at = new Date().toISOString();
      if (status === 'shipped') updateData.shipped_at = new Date().toISOString();
      if (status === 'delivered') updateData.delivered_at = new Date().toISOString();
      if (payment_status === 'paid') updateData.paid_at = new Date().toISOString();

      const order = await Models.Order.query().patchAndFetchById(id, updateData);

      if (!order) {
        return res.status(404).json({ success: false, message: 'Order not found' });
      }

      return res.status(200).json({ 
        success: true, 
        message: 'Order updated successfully', 
        data: order 
      });
    } catch (error) {
      console.error('Update order status error:', error);
      return res.status(500).json({ success: false, message: 'Failed to update order status' });
    }
  }

  // ================================
  // USER MANAGEMENT
  // ================================

  static async getUsers(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = AdminController.getUserIdFromToken(req);
      
      if (!await AdminController.isAdmin(userId)) {
        return res.status(403).json({ success: false, message: 'Admin access required' });
      }

      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const role = req.query.role as string;
      const search = req.query.search as string;
      const status = req.query.status as string;

      let query = Models.User.query()
        .select('id', 'email', 'first_name', 'last_name', 'phone', 'role', 'is_active', 'email_verified', 'last_login', 'created_at', 'updated_at')
        .orderBy('created_at', 'desc');

      if (role) {
        query = query.where('role', role);
      }

      if (status === 'active') {
        query = query.where('is_active', true);
      } else if (status === 'inactive') {
        query = query.where('is_active', false);
      }

      if (search) {
        query = query.where(builder => {
          builder.where('email', 'ilike', `%${search}%`)
            .orWhere('first_name', 'ilike', `%${search}%`)
            .orWhere('last_name', 'ilike', `%${search}%`);
        });
      }

      const result = await query.page(page - 1, limit);
      const users = result.results as any[];

      // Get additional stats for each user
      const usersWithStats = await Promise.all(
        users.map(async (user) => {
          const [orderCount, totalSpent] = await Promise.all([
            Models.Order.query().where('user_id', user.id).count('id as count').first(),
            Models.Order.query()
              .where('user_id', user.id)
              .where('payment_status', 'paid')
              .sum('total_amount as total')
              .first()
          ]);

          return {
            ...user,
            full_name: `${user.first_name} ${user.last_name}`,
            order_count: parseInt((orderCount as any)?.count || '0'),
            total_spent: parseInt((totalSpent as any)?.total || '0'),
            total_spent_ksh: `KSh ${parseInt((totalSpent as any)?.total || '0').toLocaleString()}`,
            account_age_days: Math.floor((Date.now() - new Date(user.created_at).getTime()) / (1000 * 60 * 60 * 24))
          };
        })
      );

      return res.status(200).json({ 
        success: true, 
        message: 'Users retrieved successfully', 
        data: {
          users: usersWithStats,
          pagination: {
            page,
            limit,
            total: result.total,
            totalPages: Math.ceil(result.total / limit),
            hasNext: page < Math.ceil(result.total / limit),
            hasPrev: page > 1
          }
        }
      });
    } catch (error) {
      console.error('Get users error:', error);
      return res.status(500).json({ success: false, message: 'Failed to retrieve users' });
    }
  }

  static async updateUserRole(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = AdminController.getUserIdFromToken(req);
      
      if (!await AdminController.isAdmin(userId)) {
        return res.status(403).json({ success: false, message: 'Admin access required' });
      }

      const { id } = req.params;
      const { role, is_active } = req.body;

      if (role && !['customer', 'admin', 'manager'].includes(role)) {
        return res.status(400).json({ success: false, message: 'Invalid role. Must be customer, admin, or manager' });
      }

      // Prevent admin from changing their own role
      if (id === userId && role && role !== 'admin') {
        return res.status(400).json({ success: false, message: 'Cannot change your own admin role' });
      }

      const updateData: any = {
        updated_at: new Date().toISOString()
      };

      if (role) updateData.role = role;
      if (is_active !== undefined) updateData.is_active = Boolean(is_active);

      const user = await Models.User.query()
        .patchAndFetchById(id, updateData)
        .select('id', 'email', 'first_name', 'last_name', 'role', 'is_active', 'created_at', 'updated_at');

      if (!user) {
        return res.status(404).json({ success: false, message: 'User not found' });
      }

      return res.status(200).json({ 
        success: true, 
        message: 'User updated successfully',
        data: user
      });
    } catch (error) {
      console.error('Update user role error:', error);
      return res.status(500).json({ success: false, message: 'Failed to update user' });
    }
  }

  static async getUserById(req: AuthenticatedRequest, res: Response) {
    try {
      const userId = AdminController.getUserIdFromToken(req);
      
      if (!await AdminController.isAdmin(userId)) {
        return res.status(403).json({ success: false, message: 'Admin access required' });
      }

      const { id } = req.params;

      const user = await Models.User.query()
        .findById(id)
        .select('id', 'email', 'first_name', 'last_name', 'phone', 'role', 'is_active', 'email_verified', 'last_login', 'created_at', 'updated_at');

      if (!user) {
        return res.status(404).json({ success: false, message: 'User not found' });
      }

      // Get user's orders and stats
      const [orders, orderStats, addresses] = await Promise.all([
        Models.Order.query()
          .where('user_id', id)
          .orderBy('created_at', 'desc')
          .limit(10),
        
        Models.Order.query()
          .where('user_id', id)
          .count('id as order_count')
          .sum('total_amount as total_spent')
          .first(),
        
        Models.Address.query()
          .where('user_id', id)
          .orderBy('is_default', 'desc')
      ]);

      const userDetails = {
        ...user,
        full_name: `${user.first_name} ${user.last_name}`,
        order_count: parseInt((orderStats as any)?.order_count || '0'),
        total_spent: parseInt((orderStats as any)?.total_spent || '0'),
        total_spent_ksh: `KSh ${parseInt((orderStats as any)?.total_spent || '0').toLocaleString()}`,
        recent_orders: orders.map(order => ({
          id: order.id,
          order_number: order.order_number,
          status: order.status,
          total_amount_ksh: `KSh ${order.total_amount.toLocaleString()}`,
          created_at: order.created_at
        })),
        addresses: addresses.map(addr => ({
          id: addr.id,
          type: addr.type,
          city: addr.city,
          county: addr.county,
          is_default: addr.is_default
        }))
      };

      return res.status(200).json({ 
        success: true, 
        message: 'User details retrieved successfully', 
        data: userDetails 
      });
    } catch (error) {
      console.error('Get user by ID error:', error);
      return res.status(500).json({ success: false, message: 'Failed to retrieve user details' });
    }
  }
}