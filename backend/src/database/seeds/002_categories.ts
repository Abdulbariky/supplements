// src/database/seeds/002_categories.ts
import { Knex } from 'knex';
import { v4 as uuidv4 } from 'uuid';

/**
 * Seed categories data
 */
export async function seed(knex: Knex): Promise<void> {
  console.log('📂 Creating categories...');

  // Generate consistent UUIDs for categories (we'll reuse these in other seeds)
  const categoryIds = {
    protein: '550e8400-e29b-41d4-a716-446655440001',
    preWorkout: '550e8400-e29b-41d4-a716-446655440002',
    recovery: '550e8400-e29b-41d4-a716-446655440003',
    vitamins: '550e8400-e29b-41d4-a716-446655440004',
    massGainer: '550e8400-e29b-41d4-a716-446655440005',
    fatBurner: '550e8400-e29b-41d4-a716-446655440006'
  };

  const categories = [
    {
      id: categoryIds.protein,
      name: 'Protein',
      slug: 'protein',
      description: 'High-quality protein supplements for muscle building and recovery',
      icon: '💪',
      image_url: '/images/categories/protein.jpg',
      is_active: true,
      is_featured: true,
      sort_order: 1
    },
    {
      id: categoryIds.preWorkout, 
      name: 'Pre-Workout',
      slug: 'pre-workout',
      description: 'Energy and focus supplements to enhance your workout performance',
      icon: '⚡',
      image_url: '/images/categories/pre-workout.jpg',
      is_active: true,
      is_featured: true,
      sort_order: 2
    },
    {
      id: categoryIds.recovery,
      name: 'Recovery',
      slug: 'recovery', 
      description: 'Post-workout supplements for faster recovery and muscle repair',
      icon: '🔄',
      image_url: '/images/categories/recovery.jpg',
      is_active: true,
      is_featured: true,
      sort_order: 3
    },
    {
      id: categoryIds.vitamins,
      name: 'Vitamins',
      slug: 'vitamins',
      description: 'Essential vitamins and minerals for overall health and wellness',
      icon: '🌟',
      image_url: '/images/categories/vitamins.jpg', 
      is_active: true,
      is_featured: true,
      sort_order: 4
    },
    {
      id: categoryIds.massGainer,
      name: 'Mass Gainer',
      slug: 'mass-gainer',
      description: 'High-calorie supplements for weight gain and muscle mass',
      icon: '📈',
      image_url: '/images/categories/mass-gainer.jpg',
      is_active: true,
      is_featured: true,
      sort_order: 5
    },
    {
      id: categoryIds.fatBurner,
      name: 'Fat Burner',
      slug: 'fat-burner', 
      description: 'Supplements to support fat loss and metabolism boost',
      icon: '🔥',
      image_url: '/images/categories/fat-burner.jpg',
      is_active: true,
      is_featured: true,
      sort_order: 6
    }
  ];

  await knex('categories').insert(categories);
  console.log(`✅ Created ${categories.length} categories`);
  
  // Log category IDs for reference in other seeds
  console.log('📋 Category IDs created:');
  Object.entries(categoryIds).forEach(([name, id]) => {
    console.log(`   ${name}: ${id}`);
  });
}