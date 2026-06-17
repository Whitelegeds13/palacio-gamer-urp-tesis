export interface CatalogProduct {
  id: string;
  name: string;
  price: number;
  originalPrice?: number;
  image: string;
  rating: number;
  reviews: number;
  category: {
    _id: string;
    name: string;
    image?: string;
  };
  brand: {
    _id: string;
    name: string;
    logo?: string;
  };
  inStock: boolean;
  isNew?: boolean;
  isFeatured?: boolean;
  discount?: number;
  description?: string;
  stock: number;
  sku?: string;
  tags?: string[];
}

export interface ProductListItemDto {
  _id: string;
  code?: string;
  name: string;
  description?: string;
  price: number;
  costPrice?: number;
  images?: string[];
  category?: { _id: string; name: string; image?: string };
  brand?: { _id: string; name: string; logo?: string };
  stock: number;
  minStock?: number;
  createdAt: string;
  tags?: string[];
  sku?: string;
}

