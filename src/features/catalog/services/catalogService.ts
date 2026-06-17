import { http } from '@/core/api';
import { ROUTES } from '@/core/constants';
import type { ProductListItemDto } from '@/core/types';

interface ProductsResponse {
  success: boolean;
  products: ProductListItemDto[];
  message?: string;
}

export function getCatalogProducts(limit = 100) {
  return http.get<ProductsResponse>(`${ROUTES.api.adminProducts}?limit=${limit}`);
}

