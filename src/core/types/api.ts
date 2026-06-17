export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export type ApiListResponse<T, K extends string> = ApiResponse & Record<K, T[]>;

