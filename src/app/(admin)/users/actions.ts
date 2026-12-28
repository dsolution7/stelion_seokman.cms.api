'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/libs/auth/requireAdmin';
import { updateProfileRole, type ProfileRole } from '@/libs/supabase/queries/profiles.admin';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function updateUserRoleAction(id: string, role: ProfileRole): Promise<void> {
  await requireAdmin();
  if (!UUID_REGEX.test(id)) throw new Error('잘못된 유저 ID입니다.');
  if (role !== 'user' && role !== 'admin') throw new Error('잘못된 권한 값입니다.');
  await updateProfileRole(id, role);
  revalidatePath('/users');
}
