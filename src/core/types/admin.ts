export interface AdminEmployeeSession {
  _id?: string;
  id?: string;
  employeeId: string;
  name: string;
  email: string;
  role: string;
  department: string;
}

export interface AdminDashboardStats {
  products: { total: number; change: number; changeType: 'positive' | 'negative' };
  clients: { total: number; change: number; changeType: 'positive' | 'negative' };
  sales: { total: number; change: number; changeType: 'positive' | 'negative'; count: number };
  pendingOrders: { total: number; change: number; changeType: 'positive' | 'negative' };
}

export interface AdminActivity {
  id: string;
  type: string;
  action: string;
  item: string;
  time: string;
  icon: string;
}

export interface SalesByDay {
  _id: string;
  revenue: number;
  count: number;
}

export interface AdminDashboardResponse {
  success: boolean;
  stats: AdminDashboardStats;
  activities?: AdminActivity[];
  salesByDay?: SalesByDay[];
  message?: string;
}

