// ================================
// CREATE src/lib/dashboard-api.ts (separate API methods)
// ================================
import apiClient from './api';

export const dashboardApi = {
  // Admin methods
  getAdminOverview: () => apiClient.getAdminStats(),
  getUsers: (params: any) => apiClient.getUsers(params),
  getUserStats: () => apiClient.getUserStatsAdmin(),
  getUserById: (id: string) => apiClient.getUserById(id),
  updateUser: (id: string, data: any) => apiClient.updateUserAdmin(id, data),
  deleteUser: (id: string) => apiClient.deleteUser(id),
  
  // User methods
  getUserDashboard: () => apiClient.getUserStats(),
};