import { apiClient } from './apiClient';
import type { CreateDeliveryUserDto, DeliveryUser, User, UserRole, UserStatus } from '../types/api';

export const usersService = {
  getUsers: (query?: { role?: UserRole; status?: UserStatus }) =>
    apiClient.get<User[]>('/users', { query }),

  getDeliveryUsers: () =>
    apiClient.get<DeliveryUser[]>('/users', { query: { role: 'DELIVERY' } }),

  /** El ADMIN crea un repartidor ya activo. */
  createDeliveryUser: (payload: CreateDeliveryUserDto) =>
    apiClient.post<DeliveryUser>('/users/delivery', payload),

  /** Aprobar (ACTIVE) o suspender (SUSPENDED) una cuenta. Suspender cierra sus sesiones. */
  setStatus: (id: string, status: UserStatus) =>
    apiClient.patch<User>(`/users/${id}`, { status }),

  updateMe: (payload: { firstName?: string; lastName?: string; phone?: string }) =>
    apiClient.patch<User>('/users/me', payload),
};
