import { InferSelectModel } from 'drizzle-orm';
import { products, users } from '@/db/schema';
import type { productStatusEnum } from '@/db/schema'; // Import the enum type

export interface Product {
  id: string;
  title: string;
  description: string;
  price: number;
  status: typeof productStatusEnum.enumValues[number]; // Use enum values type
  category: string;
  condition?: string;
  hostel?: string;
  mainImage: string;
  images: string[];
  paymentQR?: string;
  createdAt: Date;
  updatedAt: Date;
  sellerId: string;
  seller?: InferSelectModel<typeof users>;
  interestedUserIds: string[];
  interestedUsers?: InferSelectModel<typeof users>[];
}

export interface ProductFormValues {
  title: string;
  description: string;
  price: number;
  category: string;
  condition?: string;
  hostel?: string;
  mainImage: string;
  images: string[];
  paymentQR?: string;
}

export const PRODUCT_CATEGORIES = [
  "Books",
  "Electronics",
  "Furniture",
  "Clothing",
  "Sports Equipment",
  "Kitchen Items",
  "Other"
];

export const PRODUCT_CONDITIONS = [
  "Brand New",
  "Like New",
  "Good",
  "Fair",
  "Needs Repair"
];