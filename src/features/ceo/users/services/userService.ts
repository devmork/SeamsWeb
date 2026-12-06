import api from '@/service/api';
import type { UserRole } from '@/features/auth/types';
import { ASSIGNABLE_ROLES, type ManagedUser } from '../types';

/** Mirrors `SeamsApp.DTOs.User.UserResponse`. */
type UserDto = {
  id: number;
  userName: string | null;
  email: string | null;
  /** 1 = active, 0 = disabled. */
  isActive: number;
  /** The account's single application role, or null when unassigned. */
  role: string | null;
};

/** Mirrors `SeamsApp.DTOs.User.CreateUserRequest`. */
export interface CreateUserData {
  email: string;
  password: string;
  role: UserRole;
  /** Required for every role except ceo. */
  schoolId?: number;
}

function normalizeRole(role: string | null): UserRole | null {
  const normalized = role?.trim().toLowerCase();
  return ASSIGNABLE_ROLES.find((r) => r === normalized) ?? null;
}

function toManagedUser(dto: UserDto): ManagedUser {
  return {
    id: dto.id,
    userName: dto.userName,
    email: dto.email,
    isActive: dto.isActive,
    role: normalizeRole(dto.role),
  };
}

export const userService = {
  /** `GET /api/user` — ceo only. */
  async getUsers(): Promise<ManagedUser[]> {
    const { data } = await api.get<UserDto[]>('/user');
    return Array.isArray(data) ? data.map(toManagedUser) : [];
  },

  /** `GET /api/user/{userId}` — ceo only. */
  async getUser(userId: number): Promise<ManagedUser> {
    const { data } = await api.get<UserDto>(`/user/${userId}`);
    return toManagedUser(data);
  },

  /** `POST /api/user` — ceo only. */
  async createUser(payload: CreateUserData): Promise<ManagedUser> {
    const { data } = await api.post<UserDto>('/user', {
      email: payload.email,
      password: payload.password,
      role: payload.role,
      schoolId: payload.schoolId,
    });
    return toManagedUser(data);
  },

  /** `POST /api/user/{userId}/roles` — ceo only. */
  async assignRole(userId: number, role: UserRole): Promise<ManagedUser> {
    const { data } = await api.post<UserDto>(`/user/${userId}/roles`, { role });
    return toManagedUser(data);
  },

  /** `PATCH /api/user/{userId}/status` — school_admin only. 1 active, 0 deactivated. */
  async setActive(userId: number, active: number): Promise<ManagedUser> {
    const { data } = await api.patch<UserDto>(`/user/${userId}/status`, {
      active,
    });
    return toManagedUser(data);
  },

  /** `DELETE /api/user/{userId}/roles/{role}` — ceo only. */
  async removeRole(userId: number, role: UserRole): Promise<ManagedUser> {
    const { data } = await api.delete<UserDto>(
      `/user/${userId}/roles/${encodeURIComponent(role)}`,
    );
    return toManagedUser(data);
  },
};

export default userService;
