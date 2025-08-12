// src/database/seeds/005_products.ts
import { Knex } from 'knex';

/**
 * Seed products data
 */
export async function seed(knex: Knex): Promise<void> {
  console.log('🏷️  Creating products...');

  // Reference category IDs from previous seed
  const categoryIds = {
    protein: '550e8400-e29b-41d4-a716-446655440001',
    preWorkout: '550e8400-e29b-41d4-a716-446655440002',
    recovery: '550e8400-e29b-41d4-a716-446655440003',
    vitamins: '550e8400-e29b-41d4-a716-446655440004',
    massGainer: '550e8400-e29b-41d4-a716-446655440005',
    fatBurner: '550e8400-e29b-41d4-a716-446655440006'
  };

  // Product IDs
  const productIds = {
    wheyProtein: '550e8400-e29b-41d4-a716-446655440301',
    preWorkout: '550e8400-e29b-41d4-a716-446655440302',
    bcaa: '550e8400-e29b-41d4-a716-446655440303',
    multivitamin: '550e8400-e29b-41d4-a716-446655440304',
    massGainer: '550e8400-e29b-41d4-a716-446655440305',
    fatBurner: '550e8400-e29b-41d4-a716-446655440306'
  };

  const products = [
    {
      id: productIds.wheyProtein,
      name: 'Whey Protein Isolate',
      slug: 'whey-protein-isolate',
      description: 'Premium whey protein isolate with 90% protein content. Perfect for muscle building and recovery. Fast absorption and excellent amino acid profile.',
      short_description: 'Premium whey protein isolate with 90% protein content',
      brand: 'ProFit',
      weight: '2kg',
      price: 850000, // KSh 8,500
      compare_price: 950000, // Changed from compare_price to compare_price
      stock: 50,
      category_id: categoryIds.protein,
      serving_size: '30g',
      servings_per_container: 67,
      ingredients: JSON.stringify(['Whey Protein Isolate', 'Natural Flavors', 'Stevia', 'Lecithin']),
      benefits: JSON.stringify(['Muscle Building', 'Fast Recovery', 'High Protein Content', 'Low Carbs']),
      features: JSON.stringify(['90% Protein', 'Lactose Free', 'Fast Absorption', 'Great Taste']),
      usage_instructions: 'Mix 1 scoop (30g) with 200-300ml of water or milk. Take 1-2 servings daily.',
      warnings: 'Not suitable for people with milk allergies. Consult a healthcare professional before use.',
      nutrition_facts: JSON.stringify({
        per_serving: {
          calories: 120,
          protein: '27g',
          carbohydrates: '1g',
          fat: '0.5g',
          sodium: '50mg'
        }
      }),
      is_active: true,
      is_featured: true,
      track_stock: true,
      average_rating: 4.5,
      review_count: 23,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: productIds.preWorkout,
      name: 'Pre-Workout Extreme',
      slug: 'pre-workout-extreme',
      description: 'High-energy pre-workout formula with caffeine, creatine, and beta-alanine. Provides intense energy, focus, and pump for your workouts.',
      short_description: 'High-energy pre-workout formula for intense workouts',
      brand: 'PowerMax',
      weight: '500g',
      price: 450000, // KSh 4,500
      compare_price: null,
      stock: 30,
      category_id: categoryIds.preWorkout,
      serving_size: '15g',
      servings_per_container: 33,
      ingredients: JSON.stringify(['Caffeine', 'Creatine Monohydrate', 'Beta-Alanine', 'L-Arginine', 'Natural Flavors']),
      benefits: JSON.stringify(['Increased Energy', 'Enhanced Focus', 'Better Pumps', 'Improved Performance']),
      features: JSON.stringify(['300mg Caffeine', 'Creatine Blend', 'Beta-Alanine', 'Zero Sugar']),
      usage_instructions: 'Mix 1 scoop (15g) with 200ml of cold water 15-30 minutes before workout.',
      warnings: 'Contains caffeine. Do not exceed recommended dose. Not suitable for pregnant women.',
      nutrition_facts: JSON.stringify({
        per_serving: {
          calories: 5,
          caffeine: '300mg',
          creatine: '3g',
          beta_alanine: '2g'
        }
      }),
      is_active: true,
      is_featured: true,
      track_stock: true,
      average_rating: 4.7,
      review_count: 31,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: productIds.bcaa,
      name: 'BCAA Recovery Complex',
      slug: 'bcaa-recovery-complex',
      description: 'Premium BCAA formula with 2:1:1 ratio of leucine, isoleucine, and valine. Enhanced with glutamine for optimal recovery.',
      short_description: 'Premium BCAA formula for muscle recovery',
      brand: 'RecoverFast',
      weight: '400g',
      price: 350000, // KSh 3,500
      compare_price: 400000, // KSh 4,000
      stock: 25,
      category_id: categoryIds.recovery,
      serving_size: '10g',
      servings_per_container: 40,
      ingredients: JSON.stringify(['L-Leucine', 'L-Isoleucine', 'L-Valine', 'L-Glutamine', 'Natural Flavors', 'Citric Acid']),
      benefits: JSON.stringify(['Muscle Recovery', 'Reduced Fatigue', 'Prevents Muscle Breakdown', 'Hydration Support']),
      features: JSON.stringify(['2:1:1 BCAA Ratio', 'Added Glutamine', 'Instant Mixing', 'Great Taste']),
      usage_instructions: 'Mix 1 scoop (10g) with 300ml of water. Take during or after workout.',
      warnings: 'Consult healthcare professional if pregnant or nursing.',
      nutrition_facts: JSON.stringify({
        per_serving: {
          calories: 10,
          leucine: '5g',
          isoleucine: '2.5g',
          valine: '2.5g',
          glutamine: '2g'
        }
      }),
      is_active: true,
      is_featured: false,
      track_stock: true,
      average_rating: 4.3,
      review_count: 18,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: productIds.multivitamin,
      name: 'Multivitamin Plus',
      slug: 'multivitamin-plus',
      description: 'Complete multivitamin and mineral complex with 25 essential nutrients. Supports overall health and wellness.',
      short_description: 'Complete multivitamin with 25 essential nutrients',
      brand: 'VitalHealth',
      weight: '120 tablets',
      price: 250000, // KSh 2,500
      compare_price: null,
      stock: 100,
      category_id: categoryIds.vitamins,
      serving_size: '2 tablets',
      servings_per_container: 60,
      ingredients: JSON.stringify(['Vitamin A', 'Vitamin C', 'Vitamin D3', 'Vitamin E', 'B-Complex', 'Calcium', 'Iron', 'Zinc', 'Magnesium']),
      benefits: JSON.stringify(['Immune Support', 'Energy Production', 'Bone Health', 'Antioxidant Protection']),
      features: JSON.stringify(['25 Essential Nutrients', 'High Potency', 'Easy to Swallow', '2 Month Supply']),
      usage_instructions: 'Take 2 tablets daily with meals or as directed by healthcare professional.',
      warnings: 'Keep out of reach of children. Do not exceed recommended dose.',
      nutrition_facts: JSON.stringify({
        per_serving: {
          vitamin_c: '1000mg',
          vitamin_d3: '2000IU',
          calcium: '500mg',
          iron: '18mg',
          zinc: '15mg'
        }
      }),
      is_active: true,
      is_featured: true,
      track_stock: true,
      average_rating: 4.4,
      review_count: 42,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: productIds.massGainer,
      name: 'Mass Gainer Pro',
      slug: 'mass-gainer-pro',
      description: 'High-calorie mass gainer with quality proteins and complex carbohydrates. Perfect for hard gainers looking to build muscle mass.',
      short_description: 'High-calorie mass gainer for muscle building',
      brand: 'BulkMax',
      weight: '3kg',
      price: 650000, // KSh 6,500
      compare_price: 750000, // KSh 7,500
      stock: 15,
      category_id: categoryIds.massGainer,
      serving_size: '100g',
      servings_per_container: 30,
      ingredients: JSON.stringify(['Whey Protein', 'Maltodextrin', 'Oat Flour', 'MCT Oil', 'Natural Flavors', 'Vitamins & Minerals']),
      benefits: JSON.stringify(['Weight Gain', 'Muscle Building', 'High Calories', 'Quality Nutrition']),
      features: JSON.stringify(['1200 Calories per Serving', '50g Protein', 'Complex Carbs', 'Added Vitamins']),
      usage_instructions: 'Mix 3 scoops (100g) with 400-500ml of milk or water. Take 1-2 servings daily.',
      warnings: 'Not suitable for people with diabetes. Consult healthcare professional before use.',
      nutrition_facts: JSON.stringify({
        per_serving: {
          calories: 1200,
          protein: '50g',
          carbohydrates: '200g',
          fat: '20g',
          fiber: '5g'
        }
      }),
      is_active: true,
      is_featured: true,
      track_stock: true,
      average_rating: 4.2,
      review_count: 15,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: productIds.fatBurner,
      name: 'Thermogenic Fat Burner',
      slug: 'thermogenic-fat-burner',
      description: 'Advanced thermogenic fat burner with green tea extract, L-carnitine, and natural caffeine. Supports metabolism and energy.',
      short_description: 'Advanced thermogenic formula for fat loss',
      brand: 'LeanMax',
      weight: '90 capsules',
      price: 400000, // KSh 4,000
      compare_price: null,
      stock: 40,
      category_id: categoryIds.fatBurner,
      serving_size: '2 capsules',
      servings_per_container: 45,
      ingredients: JSON.stringify(['Green Tea Extract', 'L-Carnitine', 'Caffeine', 'Garcinia Cambogia', 'Chromium Picolinate']),
      benefits: JSON.stringify(['Increased Metabolism', 'Fat Oxidation', 'Energy Boost', 'Appetite Control']),
      features: JSON.stringify(['Natural Ingredients', 'Clinically Dosed', 'No Artificial Colors', '30-Day Supply']),
      usage_instructions: 'Take 2 capsules 30 minutes before meals, twice daily. Do not exceed 4 capsules per day.',
      warnings: 'Contains caffeine. Not suitable for pregnant or nursing women. Consult doctor before use.',
      nutrition_facts: JSON.stringify({
        per_serving: {
          caffeine: '200mg',
          green_tea_extract: '500mg',
          l_carnitine: '1000mg',
          garcinia_cambogia: '500mg'
        }
      }),
      is_active: true,
      is_featured: false,
      track_stock: true,
      average_rating: 4.1,
      review_count: 27,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }
  ];

  await knex('products').insert(products);
  console.log(`✅ Created ${products.length} products`);
  
  // Log product IDs for reference
  console.log('📋 Product IDs created:');
  Object.entries(productIds).forEach(([name, id]) => {
    console.log(`   ${name}: ${id}`);
  });
}