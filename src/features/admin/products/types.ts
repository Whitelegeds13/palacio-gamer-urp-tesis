export interface AdminProduct {
  _id: string;
  code: string;
  name: string;
  description?: string;
  brand: {
    _id: string;
    name: string;
    logo?: string;
  };
  category: {
    _id: string;
    name: string;
    description?: string;
  };
  price: number;
  costPrice?: number;
  stock: number;
  minStock: number;
  maxStock?: number;
  images: string[];
  tags: string[];
  isActive: boolean;
  isDigital: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AdminBrand {
  _id: string;
  name: string;
  logo?: string;
}

export interface AdminCategory {
  _id: string;
  name: string;
  description?: string;
}

export interface ProductFormPayload {
  name: string;
  description?: string;
  price: number;
  costPrice?: number;
  stock: number;
  minStock?: number;
  maxStock?: number;
  brand: string | AdminBrand;
  category: string | AdminCategory;
  images?: string[];
  specifications?: Record<string, string>;
  tags?: string[];
  weight?: number;
  dimensions?: { length?: number; width?: number; height?: number };
  sku?: string;
  barcode?: string;
  isDigital?: boolean;
}

