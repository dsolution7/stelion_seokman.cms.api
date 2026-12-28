import { createAdminClient } from '@/libs/supabase/admin';

export type ProfileRole = 'user' | 'admin';

export type ProfileRow = {
  id: string;
  email: string;
  role: ProfileRole;
  created_at: string;
};

export async function getAllProfiles(): Promise<ProfileRow[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('profiles')
    .select('id, email, role, created_at')
    .order('created_at', { ascending: false });
  if (error) {
    console.error('[getAllProfiles]', error);
    throw new Error('유저 목록을 불러오지 못했습니다.');
  }
  return data ?? [];
}

export async function updateProfileRole(id: string, role: ProfileRole): Promise<void> {
  const supabase = createAdminClient();

  // 마지막 관리자 강등 방지
  if (role === 'user') {
    const { data: admins, error: adminError } = await supabase
      .from('profiles')
      .select('id')
      .eq('role', 'admin');
    if (adminError) {
      console.error('[updateProfileRole] admins', adminError);
      throw new Error('권한 변경에 실패했습니다.');
    }
    if (admins.length === 1 && admins[0].id === id) {
      throw new Error('마지막 관리자는 일반으로 변경할 수 없습니다.');
    }
  }

  const { error } = await supabase
    .from('profiles')
    .update({ role, updated_at: new Date().toISOString() })
    .eq('id', id);
  if (error) {
    console.error('[updateProfileRole]', error);
    throw new Error('권한 변경에 실패했습니다.');
  }
}
