import { http } from '@/core/api';
import { ROUTES } from '@/core/constants';
import type { AdminDashboardResponse } from '@/core/types';

export function getAdminDashboardStats() {
  return http.get<AdminDashboardResponse>(ROUTES.api.adminDashboardStats);
}

