import { SetMetadata } from '@nestjs/common';

export type UserRole = 'admin' | 'receptionist' | 'staff' | 'member';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
