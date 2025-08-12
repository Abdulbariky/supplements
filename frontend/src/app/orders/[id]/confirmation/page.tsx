// ================================
// src/app/orders/[id]/confirmation/page.tsx - Order confirmation with animations
// ================================
'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { 
  CheckCircle, 
  Download, 
  Truck, 
  Calendar, 
  MapPin,
  Phone,
  Mail,
  Package,
  CreditCard,
  ArrowRight,
  Gift,
  Star,
  Share2
} from 'lucide-react';
import Button from '@/components/ui/Button';
import Loading from '@/components/ui/Loading';

// Types
interface OrderItem {
  id: string;
  product_id: string;
  product_name: string;
  product_image: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  unit_price_ksh: string;
  total_price_ksh: string;
}

interface Order {
  id: string;
  order_number: string;
  status: string;
  payment_status: string;
  payment_method: string;
  customer_info: {
    first_name: string;
    last_name: string;
    email: string;
    phone: string;
  };
  shipping_address: {
    address: string;
    city: string;
    county: string;
    postal_code: string;
    country: string;
  };
  order_items: OrderItem[];
  subtotal: number;
  discount_amount: number;
  shipping_cost: number;
  tax_amount: number;
  total_amount: number;
  subtotal_ksh: string;
  discount_amount_ksh: string;
  shipping_cost_ksh: string;
  tax_amount_ksh: string;
  total_amount_ksh: string;
  estimated_delivery: string;
  created_at: string;
  customer_notes?: string;
}

const OrderConfirmationPage: React.FC = () => {
  const params = useParams();
  const router = useRouter();
  const orderId = params.id as string;
  
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCelebration, setShowCelebration] = useState(true);

  useEffect(() => {
    fetchOrder();
    
    // Hide celebration animation after 3 seconds
    const timer = setTimeout(() => setShowCelebration(false), 3000);
    return () => clearTimeout(timer);
  }, [orderId]);

  const fetchOrder = async () => {
    try {
      const response = await fetch(`/api/v1/orders/${orderId}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        }
      });

      if (response.ok) {
        const result = await response.json();
        setOrder(result.data);
      } else {
        setError('Order not found');
      }
    } catch (err) {
      setError('Failed to load order details');
      console.error('Fetch order error:', err);
    } finally {
      setLoading(false);
    }
  };

  const downloadReceipt = () => {
    if (!order) return;
    
    // Generate and download PDF receipt
    const receiptContent = `
      ORDER CONFIRMATION
      ==================
      
      Order #: ${order.order_number}
      Date: ${new Date(order.created_at).toLocaleDateString()}
      
      Customer: ${order.customer_info.first_name} ${order.customer_info.last_name}
      Email: ${order.customer_info.email}
      Phone: ${order.customer_info.phone}
      
      Shipping Address:
      ${order.shipping_address.address}
      ${order.shipping_address.city}, ${order.shipping_address.county}
      ${order.shipping_address.country}
      
      Items:
      ${order.order_items.map(item => 
        `${item.product_name} x${item.quantity} - ${item.total_price_ksh}`
      ).join('\n')}
      
      Subtotal: ${order.subtotal_ksh}
      ${order.discount_amount > 0 ? `Discount: -${order.discount_amount_ksh}\n` : ''}
      Shipping: ${order.shipping_cost_ksh}
      Tax: ${order.tax_amount_ksh}
      
      TOTAL: ${order.total_amount_ksh}
      
      Payment Method: ${order.payment_method.replace('_', ' ').toUpperCase()}
      Payment Status: ${order.payment_status.toUpperCase()}
    `;
    
    const blob = new Blob([receiptContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `receipt-${order.order_number}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const shareOrder = () => {
    if (navigator.share && order) {
      navigator.share({
        title: `Order Confirmation - ${order.order_number}`,
        text: `I just placed an order for ${order.order_items.length} health supplements!`,
        url: window.location.href
      });
    } else {
      // Fallback: copy to clipboard
      navigator.clipboard.writeText(window.location.href);
      alert('Order link copied to clipboard!');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-4xl mx-auto px-4">
          <Loading />
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <div className="bg-white rounded-lg shadow-md p-8">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Order Not Found</h1>
            <p className="text-gray-600 mb-6">{error}</p>
            <Button onClick={() => router.push('/orders')}>View All Orders</Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 relative overflow-hidden">
      {/* Celebration Animation */}
      {showCelebration && (
        <div className="fixed inset-0 pointer-events-none z-50">
          <div className="absolute inset-0 bg-gradient-to-br from-green-400/20 to-blue-500/20 animate-pulse"></div>
          {/* Floating confetti effect */}
          {[...Array(20)].map((_, i) => (
            <div
              key={i}
              className={`absolute animate-bounce opacity-70 ${
                i % 4 === 0 ? 'text-green-500' : 
                i % 4 === 1 ? 'text-blue-500' : 
                i % 4 === 2 ? 'text-yellow-500' : 'text-red-500'
              }`}
              style={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
                animationDelay: `${Math.random() * 2}s`,
                fontSize: `${Math.random() * 20 + 10}px`
              }}
            >
              🎉
            </div>
          ))}
        </div>
      )}

      <div className="max-w-4xl mx-auto px-4">
        {/* Success Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-green-100 rounded-full mb-4 animate-bounce">
            <CheckCircle className="w-10 h-10 text-green-600" />
          </div>
          
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Order Confirmed! 🎉</h1>
          <p className="text-xl text-gray-600 mb-4">
            Thank you, {order.customer_info.first_name}! Your order has been placed successfully.
          </p>
          
          <div className="flex items-center justify-center space-x-4 text-sm">
            <div className="bg-white px-4 py-2 rounded-full shadow-sm">
              <span className="text-gray-600">Order #</span>
              <span className="font-mono font-bold ml-1">{order.order_number}</span>
            </div>
            <div className="bg-white px-4 py-2 rounded-full shadow-sm">
              <Calendar className="w-4 h-4 inline mr-1" />
              {new Date(order.created_at).toLocaleDateString()}
            </div>
          </div>
        </div>

        {/* Order Status Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow-md p-6 text-center">
            <Package className="w-8 h-8 text-blue-600 mx-auto mb-3" />
            <h3 className="font-semibold mb-1">Order Status</h3>
            <p className="text-sm text-gray-600 capitalize">{order.status}</p>
          </div>
          
          <div className="bg-white rounded-lg shadow-md p-6 text-center">
            <CreditCard className="w-8 h-8 text-green-600 mx-auto mb-3" />
            <h3 className="font-semibold mb-1">Payment</h3>
            <p className="text-sm text-gray-600 capitalize">{order.payment_status}</p>
          </div>
          
          <div className="bg-white rounded-lg shadow-md p-6 text-center">
            <Truck className="w-8 h-8 text-purple-600 mx-auto mb-3" />
            <h3 className="font-semibold mb-1">Delivery</h3>
            <p className="text-sm text-gray-600">{order.estimated_delivery}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Order Details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Order Items */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-semibold mb-4">Order Items</h2>
              
              <div className="space-y-4">
                {order.order_items.map((item) => (
                  <div key={item.id} className="flex items-center space-x-4 p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                    <div className="w-16 h-16 relative rounded-lg overflow-hidden">
                      <Image
                        src={item.product_image || '/placeholder-product.jpg'}
                        alt={item.product_name}
                        fill
                        className="object-cover"
                      />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-medium">{item.product_name}</h4>
                      <p className="text-sm text-gray-600">
                        {item.unit_price_ksh} × {item.quantity}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">{item.total_price_ksh}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Shipping Information */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-semibold mb-4">Shipping Information</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h3 className="font-medium mb-2">Delivery Address</h3>
                  <div className="text-sm text-gray-600 space-y-1">
                    <p className="flex items-start">
                      <MapPin className="w-4 h-4 mr-2 mt-0.5" />
                      {order.shipping_address.address}
                    </p>
                    <p className="ml-6">
                      {order.shipping_address.city}, {order.shipping_address.county}
                    </p>
                    <p className="ml-6">{order.shipping_address.country}</p>
                  </div>
                </div>
                
                <div>
                  <h3 className="font-medium mb-2">Contact Information</h3>
                  <div className="text-sm text-gray-600 space-y-1">
                    <p className="flex items-center">
                      <Mail className="w-4 h-4 mr-2" />
                      {order.customer_info.email}
                    </p>
                    <p className="flex items-center">
                      <Phone className="w-4 h-4 mr-2" />
                      {order.customer_info.phone}
                    </p>
                  </div>
                </div>
              </div>
              
              {order.customer_notes && (
                <div className="mt-4 p-3 bg-yellow-50 rounded-lg">
                  <h4 className="text-sm font-medium text-yellow-800 mb-1">Order Notes</h4>
                  <p className="text-sm text-yellow-700">{order.customer_notes}</p>
                </div>
              )}
            </div>

            {/* Next Steps */}
            <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg shadow-md p-6 text-white">
              <h2 className="text-xl font-semibold mb-4">What happens next?</h2>
              
              <div className="space-y-3">
                <div className="flex items-center space-x-3">
                  <div className="w-6 h-6 bg-white/20 rounded-full flex items-center justify-center text-xs font-bold">1</div>
                  <p>We'll prepare your order within 24 hours</p>
                </div>
                <div className="flex items-center space-x-3">
                  <div className="w-6 h-6 bg-white/20 rounded-full flex items-center justify-center text-xs font-bold">2</div>
                  <p>You'll receive tracking information via SMS & email</p>
                </div>
                <div className="flex items-center space-x-3">
                  <div className="w-6 h-6 bg-white/20 rounded-full flex items-center justify-center text-xs font-bold">3</div>
                  <p>Your supplements will arrive by {order.estimated_delivery}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Order Summary Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-md p-6 sticky top-8">
              <h3 className="text-lg font-semibold mb-4">Order Summary</h3>
              
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span>Subtotal ({order.order_items.length} items)</span>
                  <span>{order.subtotal_ksh}</span>
                </div>
                
                {order.discount_amount > 0 && (
                  <div className="flex justify-between text-green-600">
                    <span className="flex items-center">
                      <Gift className="w-3 h-3 mr-1" />
                      25% Discount
                    </span>
                    <span>-{order.discount_amount_ksh}</span>
                  </div>
                )}
                
                <div className="flex justify-between">
                  <span>Shipping</span>
                  <span className={order.shipping_cost === 0 ? 'text-green-600' : ''}>
                    {order.shipping_cost_ksh}
                  </span>
                </div>
                
                <div className="flex justify-between">
                  <span>Tax (16% VAT)</span>
                  <span>{order.tax_amount_ksh}</span>
                </div>
                
                <div className="border-t pt-3">
                  <div className="flex justify-between font-semibold text-lg">
                    <span>Total Paid</span>
                    <span className="text-green-600">{order.total_amount_ksh}</span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-6 space-y-3">
                <Button onClick={downloadReceipt} variant="outline" className="w-full">
                  <Download className="w-4 h-4 mr-2" />
                  Download Receipt
                </Button>
                
                <Button onClick={shareOrder} variant="outline" className="w-full">
                  <Share2 className="w-4 h-4 mr-2" />
                  Share Order
                </Button>
                
                <Link href="/orders" className="block">
                  <Button variant="outline" className="w-full">
                    View All Orders
                  </Button>
                </Link>
                
                <Link href="/products" className="block">
                  <Button className="w-full bg-gradient-to-r from-green-600 to-green-700">
                    Continue Shopping
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </Link>
              </div>

              {/* Review Prompt */}
              <div className="mt-6 p-4 bg-yellow-50 rounded-lg">
                <div className="flex items-center mb-2">
                  <Star className="w-4 h-4 text-yellow-500 mr-1" />
                  <span className="text-sm font-medium">Love your supplements?</span>
                </div>
                <p className="text-xs text-gray-600 mb-3">
                  Help others discover great products by leaving a review!
                </p>
                <Button size="sm" variant="outline" className="w-full text-xs">
                  Write a Review
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderConfirmationPage;