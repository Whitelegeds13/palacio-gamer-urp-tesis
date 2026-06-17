import { http } from '@/core/api';
import { ROUTES } from '@/core/constants';
import type { AdminBrand, AdminCategory, AdminProduct, ProductFormPayload } from '../types';

interface ProductsResponse {
  success: boolean;
  products: AdminProduct[];
  message?: string;
}

interface BrandsResponse {
  success: boolean;
  brands: AdminBrand[];
  message?: string;
}

interface CategoriesResponse {
  success: boolean;
  categories: AdminCategory[];
  message?: string;
}

export function getAdminProducts(filters: { search?: string; category?: string; brand?: string }) {
  const params = new URLSearchParams();
  if (filters.search) params.append('search', filters.search);
  if (filters.category) params.append('category', filters.category);
  if (filters.brand) params.append('brand', filters.brand);

  const query = params.toString();
  return http.get<ProductsResponse>(`${ROUTES.api.adminProducts}${query ? `?${query}` : ''}`);
}

export function getAdminBrands() {
  return http.get<BrandsResponse>(ROUTES.api.adminBrands);
}

export function getAdminCategories() {
  return http.get<CategoriesResponse>(ROUTES.api.adminCategories);
}

export function createAdminProduct(productData: ProductFormPayload) {
  return http.post(ROUTES.api.adminProducts, productData);
}

export function updateAdminProduct(productId: string, productData: ProductFormPayload) {
  return http.put(`${ROUTES.api.adminProducts}/${productId}`, productData);
}

export function deleteAdminProduct(productId: string) {
  return http.delete(`${ROUTES.api.adminProducts}/${productId}`);
}

