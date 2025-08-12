import { BaseModel, BaseModelObject } from './BaseModel';
import { Model, RelationMappings } from 'objection';
import bcrypt from 'bcryptjs';

export class User extends BaseModel {
  static tableName = 'users';

  // User properties
  email!: string;
  first_name!: string;
  last_name!: string;
  phone?: string;
  password!: string;
  is_active!: boolean;
  role!: 'customer' | 'admin' | 'manager';

  // Email verification
  email_verified!: boolean;
  email_verified_at?: string;
  email_verification_token?: string;

  // Password reset
  password_reset_token?: string;
  password_reset_expires?: string;

  // Login tracking
  last_login?: string;
  last_login_ip?: string;

  // Virtual properties
  get full_name(): string {
    return `${this.first_name} ${this.last_name}`;
  }

  get initials(): string {
    return `${this.first_name.charAt(0)}${this.last_name.charAt(0)}`.toUpperCase();
  }

  // Lifecycle hooks
  $beforeInsert() {
    super.$beforeInsert();
    if (this.password) {
      this.password = this.hashPassword(this.password);
    }
  }

  $beforeUpdate() {
    super.$beforeUpdate();
    if (this.password && !this.password.startsWith('$2a$')) {
      this.password = this.hashPassword(this.password);
    }
  }

  private hashPassword(password: string): string {
    return bcrypt.hashSync(password, 12);
  }

  verifyPassword(password: string): boolean {
    return bcrypt.compareSync(password, this.password);
  }

  $formatJson(json: any) {
    json = super.$formatJson(json);
    delete json.password;
    delete json.password_reset_token;
    delete json.email_verification_token;
    return json;
  }

  static async findByEmail(email: string): Promise<User | undefined> {
    return this.query().findOne({ email: email.toLowerCase() });
  }

  static async findByResetToken(token: string): Promise<User | undefined> {
    return this.query()
      .findOne({ password_reset_token: token })
      .where('password_reset_expires', '>', new Date().toISOString());
  }

  static async findActive(): Promise<User[]> {
    return this.query().where('is_active', true);
  }

  static async findByRole(role: string): Promise<User[]> {
    return this.query().where('role', role);
  }

  // ✨ Modifier for selecting basic user fields
  static get modifiers() {
    return {
      selectBasic(query: any) {
        return query.select('id', 'email', 'first_name', 'last_name', 'role');
      }
    };
  }

  // Relations
  static relationMappings: RelationMappings = {
    addresses: {
      relation: Model.HasManyRelation,
      modelClass: () => require('./Address').Address,
      join: {
        from: 'users.id',
        to: 'addresses.user_id'
      }
    },

    orders: {
      relation: Model.HasManyRelation,
      modelClass: () => require('./Order').Order,
      join: {
        from: 'users.id',
        to: 'orders.user_id'
      }
    },

    wishlist_items: {
      relation: Model.HasManyRelation,
      modelClass: () => require('./WishlistItem').WishlistItem,
      join: {
        from: 'users.id',
        to: 'wishlist_items.user_id'
      }
    },

    default_shipping_address: {
      relation: Model.HasOneRelation,
      modelClass: () => require('./Address').Address,
      join: {
        from: 'users.id',
        to: 'addresses.user_id'
      },
      filter: (query) => query.where('type', 'shipping').where('is_default', true)
    },

    default_billing_address: {
      relation: Model.HasOneRelation,
      modelClass: () => require('./Address').Address,
      join: {
        from: 'users.id',
        to: 'addresses.user_id'
      },
      filter: (query) => query.where('type', 'billing').where('is_default', true)
    }
  };
}

export type UserObject = BaseModelObject & User;
