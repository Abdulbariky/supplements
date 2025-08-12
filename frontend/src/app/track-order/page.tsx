'use client';

import React, { useState } from 'react';
import { Search, Package, Truck, CheckCircle, Clock, MapPin, Phone, Mail } from 'lucide-react';
import Button from '@/components/ui/Button';

// Sample order data - replace with real API call
const sampleOrders = [
  {
    id: 'HS-2024-001',
    status: 'delivered',
    items: [
      { name: 'Premium Whey Protein Isolate', quantity: 2, price: 4500 },
      { name: 'BCAA Recovery Complex', quantity: 1, price: 2800 }
    ],
    total: 11800,
    orderDate: '2024-07-10',
    estimatedDelivery: '2024-07-13',
    actualDelivery: '2024-07-12',
    trackingSteps: [
      { status: 'confirmed', date: '2024-07-10 09:30', description: 'Order confirmed and payment received' },
      { status: 'processing', date: '2024-07-10 14:20', description: 'Order is being prepared for shipment' },
      { status: 'shipped', date: '2024-07-11 10:15', description: 'Package shipped from Nairobi warehouse' },
      { status: 'in_transit', date: '2024-07-11 16:45', description: 'Package in transit to delivery location' },
      { status: 'delivered', date: '2024-07-12 11:30', description: 'Package delivered successfully' }
    ],
    shippingAddress: {
      name: 'John Doe',
      address: '123 Kenyatta Avenue, Nairobi',
      phone: '+254 700 123 456'
    }
  }
];

const TrackOrderPage = () => {
  const [orderNumber, setOrderNumber] = useState('');
  const [email, setEmail] = useState('');
  const [trackingResult, setTrackingResult] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleTrackOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    setTrackingResult(null);

    // Simulate API call
    setTimeout(() => {
      const found = sampleOrders.find(order => 
        order.id.toLowerCase() === orderNumber.toLowerCase()
      );

      if (found) {
        setTrackingResult(found);
      } else {
        setError('Order not found. Please check your order number and try again.');
      }
      setIsLoading(false);
    }, 1000);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'confirmed': return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'processing': return <Clock className="w-5 h-5 text-yellow-500" />;
      case 'shipped': return <Package className="w-5 h-5 text-blue-500" />;
      case 'in_transit': return <Truck className="w-5 h-5 text-purple-500" />;
      case 'delivered': return <CheckCircle className="w-5 h-5 text-green-600" />;
      default: return <Clock className="w-5 h-5 text-gray-400" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'confirmed': return 'text-green-600 bg-green-50 border-green-200';
      case 'processing': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'shipped': return 'text-blue-600 bg-blue-50 border-blue-200';
      case 'in_transit': return 'text-purple-600 bg-purple-50 border-purple-200';
      case 'delivered': return 'text-green-700 bg-green-50 border-green-300';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: 'KES',
      minimumFractionDigits: 0,
    }).format(price);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Track Your Order</h1>
          <p className="text-lg text-gray-600">
            Enter your order details to see real-time tracking information
          </p>
        </div>

        {/* Tracking Form */}
        <div className="bg-white rounded-2xl shadow-xl p-8 mb-8 border border-gray-100">
          <form onSubmit={handleTrackOrder} className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <label htmlFor="orderNumber" className="block text-sm font-medium text-gray-700 mb-2">
                  Order Number
                </label>
                <input
                  type="text"
                  id="orderNumber"
                  value={orderNumber}
                  onChange={(e) => setOrderNumber(e.target.value)}
                  placeholder="e.g., HS-2024-001"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                  Email Address
                </label>
                <input
                  type="email"
                  id="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your.email@example.com"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>
            </div>
            
            <div className="flex justify-center">
              <Button
                type="submit"
                disabled={isLoading}
                className="px-8 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg hover:from-blue-700 hover:to-purple-700 transition-all duration-200 flex items-center space-x-2"
              >
                <Search className="w-5 h-5" />
                <span>{isLoading ? 'Tracking...' : 'Track Order'}</span>
              </Button>
            </div>
          </form>

          {error && (
            <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-red-700">{error}</p>
            </div>
          )}
        </div>

        {/* Tracking Results */}
        {trackingResult && (
          <div className="space-y-8">
            {/* Order Summary */}
            <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-100">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-gray-900">Order #{trackingResult.id}</h2>
                <span className={`px-4 py-2 rounded-full text-sm font-medium border ${getStatusColor(trackingResult.status)}`}>
                  {trackingResult.status.charAt(0).toUpperCase() + trackingResult.status.slice(1).replace('_', ' ')}
                </span>
              </div>

              <div className="grid md:grid-cols-3 gap-6">
                <div className="space-y-2">
                  <p className="text-sm text-gray-500">Order Date</p>
                  <p className="font-semibold">{new Date(trackingResult.orderDate).toLocaleDateString()}</p>
                </div>
                <div className="space-y-2">
                  <p className="text-sm text-gray-500">Total Amount</p>
                  <p className="font-semibold text-lg">{formatPrice(trackingResult.total)}</p>
                </div>
                <div className="space-y-2">
                  <p className="text-sm text-gray-500">
                    {trackingResult.status === 'delivered' ? 'Delivered On' : 'Estimated Delivery'}
                  </p>
                  <p className="font-semibold">
                    {new Date(trackingResult.actualDelivery || trackingResult.estimatedDelivery).toLocaleDateString()}
                  </p>
                </div>
              </div>
            </div>

            {/* Tracking Progress */}
            <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-100">
              <h3 className="text-xl font-bold text-gray-900 mb-6">Tracking Progress</h3>
              <div className="space-y-4">
                {trackingResult.trackingSteps.map((step: any, index: number) => (
                  <div key={index} className="flex items-start space-x-4">
                    <div className="flex-shrink-0 mt-1">
                      {getStatusIcon(step.status)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <p className="font-medium text-gray-900">{step.description}</p>
                        <span className="text-sm text-gray-500">{step.date}</span>
                      </div>
                      {index < trackingResult.trackingSteps.length - 1 && (
                        <div className="mt-2 ml-2 w-0.5 h-8 bg-gray-200"></div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Order Items */}
            <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-100">
              <h3 className="text-xl font-bold text-gray-900 mb-6">Order Items</h3>
              <div className="space-y-4">
                {trackingResult.items.map((item: any, index: number) => (
                  <div key={index} className="flex items-center justify-between py-4 border-b border-gray-100 last:border-b-0">
                    <div className="flex-1">
                      <h4 className="font-medium text-gray-900">{item.name}</h4>
                      <p className="text-sm text-gray-500">Quantity: {item.quantity}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-gray-900">{formatPrice(item.price)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Shipping Information */}
            <div className="bg-white rounded-2xl shadow-xl p-8 border border-gray-100">
              <h3 className="text-xl font-bold text-gray-900 mb-6">Shipping Information</h3>
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div className="flex items-start space-x-3">
                    <MapPin className="w-5 h-5 text-gray-400 mt-1" />
                    <div>
                      <p className="font-medium text-gray-900">{trackingResult.shippingAddress.name}</p>
                      <p className="text-gray-600">{trackingResult.shippingAddress.address}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <Phone className="w-5 h-5 text-gray-400" />
                    <p className="text-gray-600">{trackingResult.shippingAddress.phone}</p>
                  </div>
                </div>
                <div className="space-y-4">
                  <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                    <h4 className="font-medium text-blue-900 mb-2">Need Help?</h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex items-center space-x-2">
                        <Phone className="w-4 h-4 text-blue-600" />
                        <span className="text-blue-700">+254 700 123 456</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Mail className="w-4 h-4 text-blue-600" />
                        <span className="text-blue-700">support@healthsupplements.co.ke</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Sample Order Numbers */}
        <div className="mt-12 bg-gradient-to-r from-blue-50 to-purple-50 rounded-2xl p-6 border border-gray-100">
          <h3 className="font-semibold text-gray-900 mb-3">Demo: Try these sample order numbers</h3>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setOrderNumber('HS-2024-001')}
              className="px-3 py-1 bg-white border border-gray-300 rounded-md text-sm hover:bg-gray-50 transition-colors"
            >
              HS-2024-001
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TrackOrderPage;