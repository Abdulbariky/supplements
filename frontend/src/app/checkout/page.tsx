// src/app/checkout/page.tsx - FIXED: All TypeScript errors
// ================================
'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext'; // ✅ FIXED: Import from context
import { useCart } from '@/context/CartContext'; // ✅ FIXED: Import from context
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, Lock, CreditCard, Smartphone, Truck } from 'lucide-react';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Loading from '@/components/ui/Loading';
import { KENYAN_COUNTIES, PAYMENT_METHODS, CONTACT_INFO } from '@/lib/constants';
import apiClient from '@/lib/api';

interface CheckoutForm {
  // Customer Info
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  
  // Shipping Address
  address: string;
  city: string;
  county: string;
  postalCode: string;
  
  // Payment
  paymentMethod: string;
  
  // Order Notes
  notes: string;
}

const CheckoutPage: React.FC = () => {
  const { user, loading: authLoading } = useAuth(); // ✅ FIXED: Now loading exists
  const { items, summary, loading: cartLoading, clearCart } = useCart();
  const router = useRouter();
  
  const [form, setForm] = useState<CheckoutForm>({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    county: '',
    postalCode: '',
    paymentMethod: 'mpesa',
    notes: ''
  });
  
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Partial<CheckoutForm>>({});

  // Redirect if not authenticated or cart is empty
  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/auth/login?redirect=/checkout');
    }
    if (!cartLoading && items.length === 0) {
      router.push('/products');
    }
  }, [user, authLoading, items, cartLoading, router]);

  // Pre-fill form with user data
  useEffect(() => {
    if (user) {
      setForm(prev => ({
        ...prev,
        firstName: user.first_name || '',
        lastName: user.last_name || '',
        email: user.email || '',
        phone: user.phone || ''
      }));
    }
  }, [user]);

  const validateForm = (): boolean => {
    const newErrors: Partial<CheckoutForm> = {};

    if (!form.firstName.trim()) newErrors.firstName = 'First name is required';
    if (!form.lastName.trim()) newErrors.lastName = 'Last name is required';
    if (!form.email.trim()) newErrors.email = 'Email is required';
    if (!form.phone.trim()) newErrors.phone = 'Phone number is required';
    if (!form.address.trim()) newErrors.address = 'Address is required';
    if (!form.city.trim()) newErrors.city = 'City is required';
    if (!form.county) newErrors.county = 'County is required';
    if (!form.paymentMethod) newErrors.paymentMethod = 'Payment method is required';

    // Email validation
    if (form.email && !/\S+@\S+\.\S+/.test(form.email)) {
      newErrors.email = 'Invalid email format';
    }

    // Phone validation (basic Kenya format)
    if (form.phone && !/^(\+254|0)[7-9]\d{8}$/.test(form.phone.replace(/\s/g, ''))) {
      newErrors.phone = 'Invalid phone number format';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;
    
    setLoading(true);
    
    try {
      const orderData = {
        customer: {
          firstName: form.firstName,
          lastName: form.lastName,
          email: form.email,
          phone: form.phone
        },
        shipping: {
          address: form.address,
          city: form.city,
          county: form.county,
          postalCode: form.postalCode,
          country: 'Kenya'
        },
        payment: {
          method: form.paymentMethod
        },
        notes: form.notes
      };

      const response = await apiClient.createOrder(orderData); // ✅ FIXED: Now uses correct method signature
      
      // Clear cart after successful order
      await clearCart();
      
      // Redirect to order success page
      router.push(`/orders/${response.id}?success=true`);
      
    } catch (error: any) {
      console.error('Checkout failed:', error);
      alert(error.message || 'Checkout failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: keyof CheckoutForm, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  if (authLoading || cartLoading) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-4xl mx-auto px-4">
          <Loading />
        </div>
      </div>
    );
  }

  if (!user || items.length === 0) {
    return null; // Will redirect
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4">
        {/* Header */}
        <div className="mb-8">
          <Link href="/products/cart" className="inline-flex items-center text-blue-600 hover:text-blue-800 mb-4">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Cart
          </Link>
          
          <h1 className="text-3xl font-bold text-gray-900">Checkout</h1>
          <p className="text-gray-600 mt-2">Complete your order securely</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Checkout Form */}
            <div className="lg:col-span-2 space-y-8">
              {/* Customer Information */}
              <div className="bg-white rounded-lg shadow-md p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Customer Information</h2>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    label="First Name"
                    value={form.firstName}
                    onChange={(e) => handleInputChange('firstName', e.target.value)}
                    error={errors.firstName}
                    required
                  />
                  
                  <Input
                    label="Last Name"
                    value={form.lastName}
                    onChange={(e) => handleInputChange('lastName', e.target.value)}
                    error={errors.lastName}
                    required
                  />
                  
                  <Input
                    label="Email"
                    type="email"
                    value={form.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                    error={errors.email}
                    required
                  />
                  
                  <Input
                    label="Phone Number"
                    value={form.phone}
                    onChange={(e) => handleInputChange('phone', e.target.value)}
                    error={errors.phone}
                    placeholder="+254 700 123 456"
                    required
                  />
                </div>
              </div>

              {/* Shipping Address */}
              <div className="bg-white rounded-lg shadow-md p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">
                  <Truck className="w-5 h-5 inline mr-2" />
                  Shipping Address
                </h2>
                
                <div className="space-y-4">
                  <Input
                    label="Street Address"
                    value={form.address}
                    onChange={(e) => handleInputChange('address', e.target.value)}
                    error={errors.address}
                    placeholder="Enter your full address"
                    required
                  />
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input
                      label="City/Town"
                      value={form.city}
                      onChange={(e) => handleInputChange('city', e.target.value)}
                      error={errors.city}
                      required
                    />
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        County *
                      </label>
                      <select
                        value={form.county}
                        onChange={(e) => handleInputChange('county', e.target.value)}
                        className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                          errors.county ? 'border-red-500' : 'border-gray-300'
                        }`}
                        required
                      >
                        <option value="">Select County</option>
                        {KENYAN_COUNTIES.map(county => (
                          <option key={county} value={county}>{county}</option>
                        ))}
                      </select>
                      {errors.county && (
                        <p className="text-red-500 text-sm mt-1">{errors.county}</p>
                      )}
                    </div>
                  </div>
                  
                  <Input
                    label="Postal Code (Optional)"
                    value={form.postalCode}
                    onChange={(e) => handleInputChange('postalCode', e.target.value)}
                    placeholder="00100"
                  />
                </div>
              </div>

              {/* Payment Method */}
              <div className="bg-white rounded-lg shadow-md p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">
                  <CreditCard className="w-5 h-5 inline mr-2" />
                  Payment Method
                </h2>
                
                <div className="space-y-3">
                  {PAYMENT_METHODS.map(method => (
                    <label key={method.id} className="flex items-center space-x-3 cursor-pointer">
                      <input
                        type="radio"
                        name="paymentMethod"
                        value={method.id}
                        checked={form.paymentMethod === method.id}
                        onChange={(e) => handleInputChange('paymentMethod', e.target.value)}
                        className="text-blue-600"
                      />
                      <span className="text-2xl">{method.icon}</span>
                      <span className="font-medium">{method.name}</span>
                    </label>
                  ))}
                </div>
                
                {errors.paymentMethod && (
                  <p className="text-red-500 text-sm mt-2">{errors.paymentMethod}</p>
                )}
              </div>

              {/* Order Notes */}
              <div className="bg-white rounded-lg shadow-md p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Additional Notes</h2>
                
                <textarea
                  value={form.notes}
                  onChange={(e) => handleInputChange('notes', e.target.value)}
                  placeholder="Any special instructions for your order..."
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>

            {/* Order Summary */}
            <div className="lg:col-span-1">
              <div className="bg-white rounded-lg shadow-md p-6 sticky top-4">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Order Summary</h2>
                
                {/* Items */}
                <div className="space-y-3 mb-6">
                  {items.map(item => (
                    <div key={item.id} className="flex items-center space-x-3">
                      <div className="relative w-12 h-12 flex-shrink-0">
                        <Image
                          src={item.product.primary_image || '/images/placeholder-product.jpg'}
                          alt={item.product.name}
                          fill
                          className="object-cover rounded"
                        />
                        <span className="absolute -top-2 -right-2 bg-blue-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                          {item.quantity}
                        </span>
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {item.product.name}
                        </p>
                        <p className="text-sm text-gray-600">{item.total_price_ksh}</p>
                      </div>
                    </div>
                  ))}
                </div>
                
                {/* Summary */}
                <div className="space-y-3 border-t pt-4">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Subtotal</span>
                    <span>{summary?.subtotal_ksh || 'KSh 0'}</span>
                  </div>
                  
                  <div className="flex justify-between">
                    <span className="text-gray-600">Shipping</span>
                    <span>{summary?.shipping_cost === 0 ? 'FREE' : summary?.shipping_cost_ksh || 'KSh 0'}</span>
                  </div>
                  
                  {/* ✅ FIXED: Added proper null safety */}
                  {summary?.tax_amount && summary.tax_amount > 0 && (
                    <div className="flex justify-between">
                      <span className="text-gray-600">Tax</span>
                      <span>{summary.tax_amount_ksh}</span>
                    </div>
                  )}
                  
                  <div className="flex justify-between text-lg font-bold border-t pt-3">
                    <span>Total</span>
                    <span className="text-blue-600">{summary?.estimated_total_ksh || 'KSh 0'}</span>
                  </div>
                </div>

                {/* Place Order Button */}
                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full mt-6"
                  size="lg"
                >
                  {loading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Processing...
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4 mr-2" />
                      Place Order
                    </>
                  )}
                </Button>

                {/* Security & Contact */}
                <div className="mt-6 space-y-3 text-sm text-gray-600">
                  <div className="flex items-center">
                    <Lock className="w-4 h-4 mr-2" />
                    <span>Secure SSL encrypted checkout</span>
                  </div>
                  
                  <div className="text-center pt-3 border-t">
                    <p>Need help? Contact us:</p>
                    <p className="font-medium">{CONTACT_INFO.phone}</p>
                    <p className="text-blue-600">{CONTACT_INFO.email}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CheckoutPage;