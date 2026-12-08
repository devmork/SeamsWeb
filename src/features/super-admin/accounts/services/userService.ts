import api from '@/service/api';
import { USER_ROLES } from '@/features/auth/types';
import type { ManagedUser } from '../types';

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

/** Accounts display semantics differ from auth's `normalizeRole`: unknown → null. */
function toKnownRole(role: string | null): ManagedUser['role'] {
  const normalized = role?.trim().toLowerCase();
  return USER_ROLES.find((r) => r === normalized) ?? null;
}

function toManagedUser(dto: UserDto): ManagedUser {
  return {
    id: dto.id,
    userName: dto.userName,
    email: dto.email,
    isActive: dto.isActive,
    role: toKnownRole(dto.role),
  };
}

export const userService = {
  /** `GET /api/user` — Super Admin only. */
  async getUsers(): Promise<ManagedUser[]> {
    const { data } = await api.get<UserDto[]>('/user');
    return Array.isArray(data) ? data.map(toManagedUser) : [];
  },

  /**
   * `PATCH /api/user/{userId}/status` — Super Admin only. 1 active,
   * 0 deactivated. The backend refuses self-deactivation (409).
   */
  async setActive(userId: number, active: number): Promise<ManagedUser> {
    const { data } = await api.patch<UserDto>(`/user/${userId}/status`, {
      active,
    });
    return toManagedUser(data);
  },
};

export default userService;
