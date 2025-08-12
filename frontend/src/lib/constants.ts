// ================================
// FILE: src/lib/constants.ts
// ================================

export const KENYAN_COUNTIES = [
  'Baringo', 'Bomet', 'Bungoma', 'Busia', 'Elgeyo-Marakwet', 'Embu',
  'Garissa', 'Homa Bay', 'Isiolo', 'Kajiado', 'Kakamega', 'Kericho',
  'Kiambu', 'Kilifi', 'Kirinyaga', 'Kisii', 'Kisumu', 'Kitui',
  'Kwale', 'Laikipia', 'Lamu', 'Machakos', 'Makueni', 'Mandera',
  'Marsabit', 'Meru', 'Migori', 'Mombasa', 'Murang\'a', 'Nairobi',
  'Nakuru', 'Nandi', 'Narok', 'Nyamira', 'Nyandarua', 'Nyeri',
  'Samburu', 'Siaya', 'Taita-Taveta', 'Tana River', 'Tharaka-Nithi',
  'Trans Nzoia', 'Turkana', 'Uasin Gishu', 'Vihiga', 'Wajir', 'West Pokot'
];

export const CATEGORIES = [
  { id: 'all', name: 'All Products', icon: '🏪' },
  { id: 'protein', name: 'Protein', icon: '💪' },
  { id: 'pre-workout', name: 'Pre-Workout', icon: '⚡' },
  { id: 'recovery', name: 'Recovery', icon: '🔄' },
  { id: 'vitamins', name: 'Vitamins', icon: '💊' },
  { id: 'mass-gainer', name: 'Mass Gainer', icon: '📈' },
  { id: 'fat-burner', name: 'Fat Burner', icon: '🔥' },
];

export const PAYMENT_METHODS = [
  { id: 'stripe', name: 'Credit/Debit Card', icon: '💳' },
  { id: 'mpesa', name: 'M-Pesa', icon: '📱' },
  { id: 'cash_on_delivery', name: 'Cash on Delivery', icon: '🚚' },
];

export const ORDER_STATUSES = [
  { id: 'pending', name: 'Pending', color: 'yellow' },
  { id: 'confirmed', name: 'Confirmed', color: 'blue' },
  { id: 'processing', name: 'Processing', color: 'purple' },
  { id: 'shipped', name: 'Shipped', color: 'indigo' },
  { id: 'delivered', name: 'Delivered', color: 'green' },
  { id: 'cancelled', name: 'Cancelled', color: 'red' },
];

export const CONTACT_INFO = {
  email: 'support@healthsupplements.co.ke',
  phone: '+254 700 123 456',
  whatsapp: '+254 700 123 456',
  address: 'Westlands, Nairobi, Kenya',
};

export const BUSINESS_HOURS = {
  weekdays: '8:00 AM - 6:00 PM',
  saturday: '9:00 AM - 4:00 PM',
  sunday: 'Closed',
};

export const SHIPPING_INFO = {
  freeShippingThreshold: 2000,
  standardShippingCost: 300,
  expressShippingCost: 500,
  standardDeliveryDays: '1-3 business days',
  expressDeliveryDays: 'Same day delivery',
};

export const DISCOUNT_RULES = {
  bulkDiscountThreshold: 3,
  bulkDiscountPercentage: 25,
  firstTimeCustomerDiscount: 10,
};

export const APP_CONFIG = {
  name: 'HealthSupplements',
  tagline: 'Premium Quality Health Supplements in Kenya',
  currency: 'KES',
  currencySymbol: 'KSh',
  locale: 'en-KE',
  timezone: 'Africa/Nairobi',
};