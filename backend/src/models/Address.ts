// src/models/Address.ts
import { BaseModel, BaseModelObject } from './BaseModel';
import { Model, RelationMappings } from 'objection';

export class Address extends BaseModel {
  static tableName = 'addresses';

  // Properties
  user_id!: string;
  first_name!: string;
  last_name!: string;
  phone!: string;
  email?: string;
  company?: string;
  address_line_1!: string;
  address_line_2?: string;
  city!: string;
  county!: string;
  postal_code?: string;
  country!: string;
  type!: 'shipping' | 'billing' | 'both';
  is_default!: boolean;
  delivery_instructions?: string;
  latitude?: number;
  longitude?: number;

  // Virtual properties
  get full_name(): string {
    return `${this.first_name} ${this.last_name}`;
  }

  get full_address(): string {
    const parts = [
      this.address_line_1,
      this.address_line_2,
      this.city,
      this.county,
      this.postal_code,
      this.country
    ].filter(Boolean);
    
    return parts.join(', ');
  }

  get short_address(): string {
    return `${this.city}, ${this.county}`;
  }

  get has_coordinates(): boolean {
    return !!(this.latitude && this.longitude);
  }

  // Kenyan counties for validation
  static readonly KENYAN_COUNTIES = [
    'Baringo', 'Bomet', 'Bungoma', 'Busia', 'Elgeyo-Marakwet', 'Embu',
    'Garissa', 'Homa Bay', 'Isiolo', 'Kajiado', 'Kakamega', 'Kericho',
    'Kiambu', 'Kilifi', 'Kirinyaga', 'Kisii', 'Kisumu', 'Kitui',
    'Kwale', 'Laikipia', 'Lamu', 'Machakos', 'Makueni', 'Mandera',
    'Marsabit', 'Meru', 'Migori', 'Mombasa', 'Murang\'a', 'Nairobi',
    'Nakuru', 'Nandi', 'Narok', 'Nyamira', 'Nyandarua', 'Nyeri',
    'Samburu', 'Siaya', 'Taita-Taveta', 'Tana River', 'Tharaka-Nithi',
    'Trans Nzoia', 'Turkana', 'Uasin Gishu', 'Vihiga', 'Wajir', 'West Pokot'
  ];

  // Before insert/update validation
  $beforeInsert() {
    super.$beforeInsert();
    this.validateCounty();
    this.normalizeData();
  }

  $beforeUpdate() {
    super.$beforeUpdate();
    this.validateCounty();
    this.normalizeData();
  }

  // Validate county
  private validateCounty(): void {
    if (this.country === 'Kenya' && this.county) {
      const validCounty = Address.KENYAN_COUNTIES.find(
        county => county.toLowerCase() === this.county.toLowerCase()
      );
      if (validCounty) {
        this.county = validCounty;
      }
    }
  }

  // Normalize data
  private normalizeData(): void {
    // Capitalize names
    this.first_name = this.capitalizeString(this.first_name);
    this.last_name = this.capitalizeString(this.last_name);
    
    // Capitalize city
    this.city = this.capitalizeString(this.city);
    
    // Normalize phone number (Kenya format)
    if (this.phone) {
      this.phone = this.normalizePhoneNumber(this.phone);
    }
    
    // Default country
    if (!this.country) {
      this.country = 'Kenya';
    }
  }

  private capitalizeString(str: string): string {
    return str.replace(/\w\S*/g, (txt) => 
      txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase()
    );
  }

  private normalizePhoneNumber(phone: string): string {
    // Remove all non-digits
    const digits = phone.replace(/\D/g, '');
    
    // Kenya phone number formatting
    if (digits.startsWith('254')) {
      return `+${digits}`;
    } else if (digits.startsWith('0')) {
      return `+254${digits.slice(1)}`;
    } else if (digits.length === 9) {
      return `+254${digits}`;
    }
    
    return phone; // Return original if can't normalize
  }

  // Static methods
  static async findByUser(userId: string): Promise<Address[]> {
    return this.query()
      .where('user_id', userId)
      .orderBy('is_default', 'desc')
      .orderBy('created_at', 'desc');
  }

  static async findDefaultByUser(userId: string, type?: 'shipping' | 'billing'): Promise<Address | undefined> {
    const query = this.query()
      .where('user_id', userId)
      .where('is_default', true);
    
    if (type) {
      query.where(function() {
        this.where('type', type).orWhere('type', 'both');
      });
    }
    
    return query.first();
  }

  static async setAsDefault(addressId: string, userId: string, type?: 'shipping' | 'billing'): Promise<void> {
    // Unset current default for this type
    const updateQuery = this.query().where('user_id', userId);
    
    if (type) {
      updateQuery.where(function() {
        this.where('type', type).orWhere('type', 'both');
      });
    }
    
    await updateQuery.patch({ is_default: false });

    // Set new default
    await this.query()
      .findById(addressId)
      .patch({ is_default: true });
  }

  static async findByCounty(county: string): Promise<Address[]> {
    return this.query().where('county', 'ilike', `%${county}%`);
  }

  static async findByCity(city: string): Promise<Address[]> {
    return this.query().where('city', 'ilike', `%${city}%`);
  }

  // Instance methods
  async setAsDefault(type?: 'shipping' | 'billing'): Promise<void> {
    await Address.setAsDefault(this.id, this.user_id, type);
  }

  async calculateDistance(lat: number, lng: number): Promise<number | null> {
    if (!this.has_coordinates) return null;
    
    // Haversine formula for distance calculation
    const R = 6371; // Earth's radius in km
    const dLat = this.toRadians(lat - this.latitude!);
    const dLng = this.toRadians(lng - this.longitude!);
    
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
              Math.cos(this.toRadians(this.latitude!)) * Math.cos(this.toRadians(lat)) *
              Math.sin(dLng / 2) * Math.sin(dLng / 2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c; // Distance in km
  }

  private toRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  // Relationships
  static relationMappings: RelationMappings = {
    user: {
      relation: Model.BelongsToOneRelation,
      modelClass: () => require('./User').User,
      join: {
        from: 'addresses.user_id',
        to: 'users.id'
      }
    },

    shipping_orders: {
      relation: Model.HasManyRelation,
      modelClass: () => require('./Order').Order,
      join: {
        from: 'addresses.id',
        to: 'orders.shipping_address_id'
      }
    },

    billing_orders: {
      relation: Model.HasManyRelation,
      modelClass: () => require('./Order').Order,
      join: {
        from: 'addresses.id',
        to: 'orders.billing_address_id'
      }
    }
  };
}

export type AddressObject = BaseModelObject & Address;