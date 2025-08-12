'use client';

import React, { useState } from 'react';
import { Search, Package, Truck, CheckCircle, Clock, MapPin } from 'lucide-react';
import { formatPrice } from '@/lib/utils';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Loading from '@/components/ui/Loading';

interface OrderStatus {
    orderNumber: string;
    status: string;
    estimatedDelivery?: string;
    trackingNumber?: string;
    customerName?: string;
    items?: Array<{
        name: string;
        quantity: number;
        price: number;
    }>;
    total?: number;
}

// Sample order data for demo
const sampleOrders: Record<string, OrderStatus> = {
    'HS-123456789': {
        orderNumber: 'HS-123456789',
        status: 'shipped',
        estimatedDelivery: '2024-12-30',
        trackingNumber: 'TRK-456789123',
        customerName: 'John Doe',
        items: [
            { name: 'Premium Whey Protein', quantity: 2, price: 4500 },
            { name: 'Pre-Workout Energy', quantity: 1, price: 3200 }
        ],
        total: 10080 // After 25% discount
    },
    'HS-987654321': {
        orderNumber: 'HS-987654321',
        status: 'processing',
        estimatedDelivery: '2024-12-31',
        customerName: 'Jane Smith',
        items: [
            { name: 'BCAA Recovery Complex', quantity: 1, price: 2800 }
        ],
        total: 2800
    },
    'HS-456789123': {
        orderNumber: 'HS-456789123',
        status: 'delivered',
        trackingNumber: 'TRK-789123456',
        customerName: 'Mike Johnson',
        items: [
            { name: 'Multivitamin for Athletes', quantity: 3, price: 1800 },
            { name: 'Creatine Monohydrate', quantity: 1, price: 2200 }
        ],
        total: 6250 // After 25% discount
    }
};

export default function TrackOrderPage() {
    const [orderNumber, setOrderNumber] = useState('');
    const [orderStatus, setOrderStatus] = useState<OrderStatus | null>(null);
    const [isLoading, setIsLoading] = useState(false); // FIXED: renamed to isLoading
    const [error, setError] = useState<string | undefined>(undefined);

    const handleTrackOrder = async (orderNum?: string) => {
        const trackingNumber = orderNum || orderNumber;

        if (!trackingNumber.trim()) {
            setError('Please enter an order number');
            return;
        }

        setIsLoading(true);
        setError(undefined);

        // Simulate API call
        setTimeout(() => {
            const order = sampleOrders[trackingNumber];
            if (order) {
                setOrderStatus(order);
            } else {
                setError('Order not found. Please check your order number.');
                setOrderStatus(null);
            }
            setIsLoading(false);
        }, 1000);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        handleTrackOrder();
    };

    const getStatusIcon = (status: string) => {
        switch (status) {
            case 'pending':
                return <Clock className="w-6 h-6 text-yellow-500" />;
            case 'confirmed':
                return <CheckCircle className="w-6 h-6 text-blue-500" />;
            case 'processing':
                return <Package className="w-6 h-6 text-purple-500" />;
            case 'shipped':
                return <Truck className="w-6 h-6 text-indigo-500" />;
            case 'delivered':
                return <CheckCircle className="w-6 h-6 text-green-500" />;
            default:
                return <Clock className="w-6 h-6 text-gray-500" />;
        }
    };

    const getStatusSteps = (currentStatus: string) => {
        const steps = [
            { key: 'pending', label: 'Order Placed', description: 'Your order has been received' },
            { key: 'confirmed', label: 'Confirmed', description: 'Order confirmed and being prepared' },
            { key: 'processing', label: 'Processing', description: 'Your items are being packaged' },
            { key: 'shipped', label: 'Shipped', description: 'Package is on its way' },
            { key: 'delivered', label: 'Delivered', description: 'Order has been delivered' },
        ];

        const currentIndex = steps.findIndex(step => step.key === currentStatus);

        return steps.map((step, index) => ({
            ...step,
            isCompleted: index <= currentIndex,
            isCurrent: index === currentIndex,
        }));
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'pending': return 'text-yellow-600 bg-yellow-50';
            case 'confirmed': return 'text-blue-600 bg-blue-50';
            case 'processing': return 'text-purple-600 bg-purple-50';
            case 'shipped': return 'text-indigo-600 bg-indigo-50';
            case 'delivered': return 'text-green-600 bg-green-50';
            default: return 'text-gray-600 bg-gray-50';
        }
    };

    return (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            {/* Header */}
            <div className="text-center mb-8">
                <h1 className="text-3xl font-bold text-gray-900 mb-4">Track Your Order</h1>
                <p className="text-gray-600">
                    Enter your order number to track your shipment status
                </p>
            </div>

            {/* Search Form */}
            <div className="max-w-md mx-auto mb-12">
                <form onSubmit={handleSubmit} className="space-y-4">
                    <Input
                        label="Order Number"
                        value={orderNumber}
                        onChange={(e) => setOrderNumber(e.target.value)}
                        placeholder="e.g., HS-123456789"
                        error={error}
                    />
                    <Button
                        type="submit"
                        isLoading={isLoading} // FIXED: use isLoading
                        className="w-full"
                        size="lg"
                    >
                        <Search className="w-5 h-5 mr-2" />
                        Track Order
                    </Button>
                </form>
            </div>

            {/* Loading State */}
            {isLoading && (
                <div className="text-center py-8">
                    <Loading size="lg" text="Tracking your order..." />
                </div>
            )}

            {/* Order Status Results */}
            {orderStatus && !isLoading && (
                <div className="space-y-8">
                    {/* Order Header */}
                    <div className="bg-white border border-gray-200 rounded-lg p-6">
                        <div className="flex items-center justify-between mb-4">
                            <div>
                                <h2 className="text-xl font-semibold text-gray-900">
                                    Order #{orderStatus.orderNumber}
                                </h2>
                                <p className="text-gray-600">Customer: {orderStatus.customerName}</p>
                            </div>

                            <div className="text-right">
                                <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(orderStatus.status)}`}>
                                    {getStatusIcon(orderStatus.status)}
                                    <span className="ml-2 capitalize">{orderStatus.status}</span>
                                </div>
                            </div>
                        </div>

                        {orderStatus.trackingNumber && (
                            <div className="mb-4">
                                <p className="text-sm text-gray-600">Tracking Number</p>
                                <p className="font-medium text-gray-900">{orderStatus.trackingNumber}</p>
                            </div>
                        )}

                        {orderStatus.estimatedDelivery && (
                            <div className="p-4 bg-blue-50 rounded-lg">
                                <div className="flex items-center">
                                    <MapPin className="w-5 h-5 text-blue-500 mr-2" />
                                    <span className="text-blue-800">
                                        Estimated delivery: {new Date(orderStatus.estimatedDelivery).toLocaleDateString()}
                                    </span>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Order Items */}
                    {orderStatus.items && (
                        <div className="bg-white border border-gray-200 rounded-lg p-6">
                            <h3 className="text-lg font-semibold text-gray-900 mb-4">Order Items</h3>
                            <div className="space-y-3">
                                {orderStatus.items.map((item, index) => (
                                    <div key={index} className="flex justify-between items-center py-2 border-b border-gray-100 last:border-b-0">
                                        <div>
                                            <p className="font-medium text-gray-900">{item.name}</p>
                                            <p className="text-sm text-gray-600">Quantity: {item.quantity}</p>
                                        </div>
                                        <p className="font-medium text-gray-900">
                                            {formatPrice(item.price * item.quantity)}
                                        </p>
                                    </div>
                                ))}
                                <div className="pt-3 border-t border-gray-200">
                                    <div className="flex justify-between items-center">
                                        <span className="text-lg font-semibold text-gray-900">Total:</span>
                                        <span className="text-lg font-semibold text-gray-900">
                                            {formatPrice(orderStatus.total || 0)}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Status Timeline */}
                    <div className="bg-white border border-gray-200 rounded-lg p-6">
                        <h3 className="text-lg font-semibold text-gray-900 mb-6">Order Progress</h3>

                        <div className="relative">
                            {getStatusSteps(orderStatus.status).map((step, index) => (
                                <div key={step.key} className="relative flex items-center mb-8 last:mb-0">
                                    {/* Timeline line */}
                                    {index < getStatusSteps(orderStatus.status).length - 1 && (
                                        <div className={`absolute left-6 top-12 h-16 w-0.5 ${step.isCompleted ? 'bg-green-500' : 'bg-gray-200'
                                            }`} />
                                    )}

                                    {/* Status circle */}
                                    <div className={`relative z-10 flex items-center justify-center w-12 h-12 rounded-full border-2 ${step.isCompleted
                                        ? 'bg-green-500 border-green-500 text-white'
                                        : step.isCurrent
                                            ? 'bg-blue-500 border-blue-500 text-white'
                                            : 'bg-white border-gray-300 text-gray-400'
                                        }`}>
                                        {step.isCompleted ? (
                                            <CheckCircle className="w-6 h-6" />
                                        ) : step.isCurrent ? (
                                            <Clock className="w-6 h-6" />
                                        ) : (
                                            <div className="w-3 h-3 rounded-full bg-current" />
                                        )}
                                    </div>

                                    {/* Status content */}
                                    <div className="ml-4">
                                        <h4 className={`font-semibold ${step.isCompleted || step.isCurrent ? 'text-gray-900' : 'text-gray-500'
                                            }`}>
                                            {step.label}
                                        </h4>
                                        <p className={`text-sm ${step.isCompleted || step.isCurrent ? 'text-gray-600' : 'text-gray-400'
                                            }`}>
                                            {step.description}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Help Section */}
                    <div className="bg-gray-50 border border-gray-200 rounded-lg p-6">
                        <h3 className="text-lg font-semibold text-gray-900 mb-4">Need Help?</h3>
                        <div className="grid md:grid-cols-2 gap-4 text-sm">
                            <div>
                                <p className="font-medium text-gray-900 mb-1">Contact Support</p>
                                <p className="text-gray-600">
                                    Email: support@healthsupplements.co.ke<br />
                                    Phone: +254 700 123 456
                                </p>
                            </div>
                            <div>
                                <p className="font-medium text-gray-900 mb-1">Delivery Hours</p>
                                <p className="text-gray-600">
                                    Monday - Friday: 8:00 AM - 6:00 PM<br />
                                    Saturday: 9:00 AM - 4:00 PM
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Sample Order Numbers for Demo */}
            <div className="mt-12 text-center">
                <p className="text-sm text-gray-500 mb-2">Don't have an order number? Try these demo orders:</p>
                <div className="flex flex-wrap justify-center gap-4 text-sm">
                    <button
                        onClick={() => {
                            setOrderNumber('HS-123456789');
                            handleTrackOrder('HS-123456789');
                        }}
                        className="text-blue-600 hover:text-blue-800 underline"
                    >
                        HS-123456789
                    </button>
                    <button
                        onClick={() => {
                            setOrderNumber('HS-987654321');
                            handleTrackOrder('HS-987654321');
                        }}
                        className="text-blue-600 hover:text-blue-800 underline"
                    >
                        HS-987654321
                    </button>
                    <button
                        onClick={() => {
                            setOrderNumber('HS-456789123');
                            handleTrackOrder('HS-456789123');
                        }}
                        className="text-blue-600 hover:text-blue-800 underline"
                    >
                        HS-456789123
                    </button>
                </div>
            </div>
        </div>
    );
}