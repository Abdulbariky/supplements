// src/lib/api.ts - Complete API client for backend integration
import axios, { AxiosInstance, AxiosResponse, AxiosError, InternalAxiosRequestConfig } from 'axios';

// Types
export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
  timestamp: string;
  errors?: Array<{ field: string; message: string }>;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  phone?: string;
}

export interface User {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  phone?: string;
  role: 'customer' | 'admin' | 'manager';
  is_active: boolean;
  email_verified: boolean;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  short_description?: string;
  brand: string;
  price: number;
  compare_price?: number;
  stock: number;
  category_id: string;
  is_active: boolean;
  is_featured: boolean;
  price_ksh: string;
  compare_price_ksh?: string;
  primary_image?: string;
  images: Array<{ url: string; is_primary: boolean; alt_text?: string }>;
  discount_percentage?: number;
  category?: {
    id: string;
    name: string;
    slug: string;
    icon?: string;
  };
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon?: string;
  image_url?: string;
  is_active: boolean;
  is_featured: boolean;
  product_count?: number;
  created_at: string;
  updated_at: string;
}

export interface CartItem {
  id: string;
  product_id: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  notes?: string;
  unit_price_ksh: string;
  total_price_ksh: string;
  is_available: boolean;
  price_changed: boolean;
  product: Product;
}

export interface CartSummary {
  items_count: number;
  total_quantity: number;
  subtotal: number;
  subtotal_ksh: string;
  shipping_cost: number;
  shipping_cost_ksh: string;
  tax_amount: number;
  tax_amount_ksh: string;
  estimated_total: number;
  estimated_total_ksh: string;
  unavailable_items: number;
  price_changed_items: number;
}

export interface WishlistItem {
  id: string;
  product_id: string;
  notes?: string;
  priority: number;
  priority_text: string;
  notify_price_drop: boolean;
  notify_back_in_stock: boolean;
  target_price?: number;
  target_price_ksh?: string;
  days_in_wishlist: number;
  created_at: string;
  product: Product;
}

export interface Order {
  id: string;
  order_number: string;
  status: string;
  subtotal: number;
  total_amount: number;
  payment_status: string;
  payment_method: string;
  customer_notes?: string;
  tracking_number?: string;
  created_at: string;
  subtotal_ksh: string;
  total_amount_ksh: string;
  order_items?: Array<{
    id: string;
    product_id: string;
    quantity: number;
    unit_price: number;
    total_price: number;
    unit_price_ksh: string;
    total_price_ksh: string;
    product: Product;
  }>;
}

// Browser environment detection
const isBrowser = typeof window !== 'undefined';

class ApiClient {
  private client: AxiosInstance;
  private token: string | null = null;

  constructor() {
    this.client = axios.create({
      baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1',
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Load token from localStorage on initialization
    this.loadToken();

    // Request interceptor to add auth token
    this.client.interceptors.request.use(
      (config: InternalAxiosRequestConfig) => {
        if (this.token && config.headers) {
          config.headers.Authorization = `Bearer ${this.token}`;
        }
        return config;
      },
      (error: any) => Promise.reject(error)
    );

    // Response interceptor for error handling
    this.client.interceptors.response.use(
      (response: AxiosResponse<ApiResponse>) => response,
      (error: AxiosError<ApiResponse>) => {
        if (error.response?.status === 401) {
          this.clearToken();
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('auth:logout'));
          }
        }
        return Promise.reject(error);
      }
    );
  }

  private loadToken(): void {
    if (typeof window !== 'undefined') {
      this.token = localStorage.getItem('auth_token');
    }
  }

  private saveToken(token: string): void {
    this.token = token;
    if (typeof window !== 'undefined') {
      localStorage.setItem('auth_token', token);
    }
  }

  private clearToken(): void {
    this.token = null;
    if (typeof window !== 'undefined') {
      localStorage.removeItem('auth_token');
    }
  }

  // ================================
  // AUTH METHODS
  // ================================

  async getSearchSuggestions(query: string): Promise<{ suggestions: string[] }> {
    try {
      const response = await this.client.get(`/products/search/suggestions`, {
        params: { q: query }
      });
      return response.data;
    } catch (error) {
      console.error('Failed to get search suggestions:', error);
      return { suggestions: [] };
    }
  }

  async login(credentials: LoginRequest): Promise<{ user: User; access_token: string }> {
  const response = await this.client.post<ApiResponse<{ user: User; token: string }>>('/auth/login', credentials);
  const { user, token } = response.data.data!; // ✅ FIXED: Use "token" instead of "access_token"
  this.saveToken(token);
  return { user, access_token: token }; // ✅ Return as access_token for compatibility
}

async register(userData: RegisterRequest): Promise<{ user: User; access_token: string }> {
  const response = await this.client.post<ApiResponse<{ user: User; token: string }>>('/auth/register', userData);
  const { user, token } = response.data.data!; // ✅ FIXED: Use "token" instead of "access_token"  
  this.saveToken(token);
  return { user, access_token: token }; // ✅ Return as access_token for compatibility
}

  async logout(): Promise<void> {
    try {
      await this.client.post('/auth/logout');
    } catch (error) {
    } finally {
      this.clearToken();
    }
  }

  async getCurrentUser(): Promise<User> {
    const response = await this.client.get<ApiResponse<User>>('/auth/profile');
    return response.data.data!;
  }

  async getProfile(): Promise<User> {
    return this.getCurrentUser();
  }

  async updateProfile(userData: Partial<User>): Promise<User> {
    const response = await this.client.put<ApiResponse<User>>('/auth/profile', userData);
    return response.data.data!;
  }

  // ================================
  // PRODUCTS METHODS
  // ================================

  async getProducts(params?: { page?: number; limit?: number; category?: string }): Promise<{ products: Product[]; pagination: any }> {
    const response = await this.client.get<ApiResponse<{ products: Product[]; pagination: any }>>('/products', { params });
    return response.data.data!;
  }

  async searchProducts(query: string, params?: { page?: number; limit?: number }): Promise<{ products: Product[]; pagination: any }> {
    const response = await this.client.get<ApiResponse<{ products: Product[]; pagination: any }>>(`/products/search`, {
      params: { q: query, ...params }
    });
    return response.data.data!;
  }

  async getFeaturedProducts(limit?: number): Promise<Product[]> {
    const response = await this.client.get<ApiResponse<Product[]>>('/products/featured', {
      params: limit ? { limit } : undefined
    });
    return response.data.data!;
  }

  async getProduct(id: string): Promise<Product> {
    const response = await this.client.get<ApiResponse<Product>>(`/products/${id}`);
    return response.data.data!;
  }

  async getProductsByCategory(categoryId: string, params?: { page?: number; limit?: number }): Promise<{ category: Category; products: Product[]; pagination: any }> {
    const response = await this.client.get<ApiResponse<{ category: Category; products: Product[]; pagination: any }>>(`/products/category/${categoryId}`, { params });
    return response.data.data!;
  }

  // ================================
  // CATEGORIES METHODS
  // ================================

  async getCategories(): Promise<Category[]> {
    const response = await this.client.get<ApiResponse<Category[]>>('/categories');
    return response.data.data!;
  }

  async getFeaturedCategories(): Promise<Category[]> {
    const response = await this.client.get<ApiResponse<Category[]>>('/categories/featured');
    return response.data.data!;
  }

  // ================================
  // CART METHODS
  // ================================

  async getCart(): Promise<{ items: CartItem[]; summary: CartSummary; shipping_info: any }> {
    const response = await this.client.get<ApiResponse<{ items: CartItem[]; summary: CartSummary; shipping_info: any }>>('/cart');
    return response.data.data!;
  }

  async getCartCount(): Promise<{ items_count: number; total_quantity: number }> {
    const response = await this.client.get<ApiResponse<{ items_count: number; total_quantity: number }>>('/cart/count');
    return response.data.data!;
  }

  async addToCart(productId: string, quantity: number = 1, notes?: string): Promise<{ items: CartItem[]; summary: CartSummary }> {
    const response = await this.client.post<ApiResponse<any>>('/cart/add', { product_id: productId, quantity, notes });
    return this.getCart();
  }

  async updateCartItem(itemId: string, quantity: number, notes?: string): Promise<{ items: CartItem[]; summary: CartSummary }> {
    await this.client.put(`/cart/${itemId}`, { quantity, notes });
    return this.getCart();
  }

  async removeFromCart(itemId: string): Promise<{ items: CartItem[]; summary: CartSummary }> {
    await this.client.delete(`/cart/${itemId}`);
    return this.getCart();
  }

  async clearCart(): Promise<void> {
    await this.client.delete('/cart');
  }

  async moveToWishlist(itemId: string): Promise<void> {
    await this.client.post(`/cart/${itemId}/move-to-wishlist`);
  }

  async syncCartPrices(): Promise<{ updated_items: number; total_items: number }> {
    const response = await this.client.post<ApiResponse<{ updated_items: number; total_items: number }>>('/cart/sync-prices');
    return response.data.data!;
  }

  // ================================
  // WISHLIST METHODS - FIXED for new backend structure
  // ================================

  async getWishlist(): Promise<WishlistItem[]> {
    const response = await this.client.get<ApiResponse<{ items: WishlistItem[]; summary: any }>>('/wishlist');
    return response.data.data!.items; // ✅ FIXED: Extract items from response
  }

  async addToWishlist(productId: string): Promise<WishlistItem> {
    const response = await this.client.post<ApiResponse<{ wishlist_item: WishlistItem }>>('/wishlist', { product_id: productId });
    return response.data.data!.wishlist_item; // ✅ FIXED: Extract wishlist_item from response
  }

  async removeFromWishlist(itemId: string): Promise<void> {
    await this.client.delete(`/wishlist/${itemId}`);
  }

  async clearWishlist(): Promise<void> {
    await this.client.delete('/wishlist');
  }

  // ================================
  // ORDERS METHODS
  // ================================

  async getOrders(params?: { page?: number; limit?: number; status?: string }): Promise<{ orders: Order[]; pagination: any }> {
    const response = await this.client.get<ApiResponse<{ orders: Order[]; pagination: any }>>('/orders', { params });
    return response.data.data!;
  }

  async getOrder(orderId: string): Promise<Order> {
    const response = await this.client.get<ApiResponse<Order>>(`/orders/${orderId}`);
    return response.data.data!;
  }

  async createOrder(orderData: {
    customer: { firstName: string; lastName: string; email: string; phone: string };
    shipping: { address: string; city: string; county: string; postalCode: string; country: string };
    payment: { method: string };
    notes: string;
  }): Promise<Order> {
    const transformedData = {
      customer_info: {
        first_name: orderData.customer.firstName,
        last_name: orderData.customer.lastName,
        email: orderData.customer.email,
        phone: orderData.customer.phone
      },
      shipping_address: {
        address: orderData.shipping.address,
        city: orderData.shipping.city,
        county: orderData.shipping.county,
        postal_code: orderData.shipping.postalCode,
        country: orderData.shipping.country
      },
      payment_method: orderData.payment.method,
      customer_notes: orderData.notes,
      use_cart: true
    };

    const response = await this.client.post<ApiResponse<Order>>('/orders', transformedData);
    return response.data.data!;
  }

  async cancelOrder(orderId: string, reason?: string): Promise<void> {
    await this.client.delete(`/orders/${orderId}`, { data: { reason } });
  }

  async getOrderStats(): Promise<{
    order_counts: Record<string, number>;
    total_spent: number;
    total_spent_ksh: string;
    recent_orders: Order[];
  }> {
    const response = await this.client.get<ApiResponse<{
      order_counts: Record<string, number>;
      total_spent: number;
      total_spent_ksh: string;
      recent_orders: Order[];
    }>>('/orders/stats');
    return response.data.data!;
  }

  // ================================
  // DASHBOARD METHODS (COMPLETE)
  // ================================

  async getAdminStats(): Promise<{
    stats: {
      totalUsers: number;
      totalProducts: number;
      totalOrders: number;
      totalRevenue: number;
    };
    recentOrders: any[];
    topProducts: any[];
    salesByMonth: any[];
  }> {
    const response = await this.client.get<ApiResponse<any>>('/dashboard/admin/overview');
    return response.data.data!;
  }

  async getUserStats(): Promise<{
    orders: any[];
    stats: {
      totalOrders: number;
      wishlistItems: number;
      pendingOrders: number;
    };
    recentActivity: any[];
  }> {
    const response = await this.client.get<ApiResponse<any>>('/dashboard/user/overview');
    return response.data.data!;
  }

  async getUsers(params?: { page?: number; limit?: number; role?: string; search?: string; status?: string }): Promise<{
    users: User[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
      hasNext: boolean;
      hasPrev: boolean;
    };
  }> {
    const response = await this.client.get<ApiResponse<any>>('/dashboard/admin/users', { params });
    return response.data.data!;
  }

  async getUserStatsAdmin(): Promise<{
    totalUsers: number;
    activeUsers: number;
    inactiveUsers: number;
    usersByRole: {
      customers: number;
      admins: number;
      managers: number;
    };
    recentUsers: User[];
    usersByMonth: any[];
  }> {
    const response = await this.client.get<ApiResponse<any>>('/dashboard/admin/users/stats');
    return response.data.data!;
  }

  async getUserById(id: string): Promise<User> {
    const response = await this.client.get<ApiResponse<User>>(`/dashboard/admin/users/${id}`);
    return response.data.data!;
  }

  async updateUserAdmin(id: string, userData: Partial<User>): Promise<User> {
    const response = await this.client.put<ApiResponse<User>>(`/dashboard/admin/users/${id}`, userData);
    return response.data.data!;
  }

  async deleteUser(id: string): Promise<void> {
    await this.client.delete(`/dashboard/admin/users/${id}`);
  }

  // ================================
  // UTILITY METHODS
  // ================================

  isAuthenticated(): boolean {
    return !!this.token;
  }

  getToken(): string | null {
    return this.token;
  }

  async healthCheck(): Promise<any> {
    const response = await this.client.get('/health');
    return response.data;
  }
}

// ================================
// ERROR HANDLING UTILITIES
// ================================

export const handleApiError = (error: any): string => {
  if (error.response?.data?.message) {
    return error.response.data.message;
  }
  if (error.response?.data?.errors) {
    const errors = error.response.data.errors;
    if (Array.isArray(errors)) {
      return errors.map((e: any) => e.message).join(', ');
    }
  }
  if (error.message) {
    return error.message;
  }
  return 'An unexpected error occurred';
};

const apiClient = new ApiClient();
export default apiClient;