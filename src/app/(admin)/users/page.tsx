import EmptyState from '@/components/admin/EmptyState';
import { requireAdmin } from '@/libs/auth/requireAdmin';
import { getAllProfiles } from '@/libs/supabase/queries/profiles.admin';
import UsersTable from './UsersTable';

export default async function UsersPage() {
  await requireAdmin();
  const profiles = await getAllProfiles();
  const users = profiles.map((p) => ({
    id: p.id,
    email: p.email,
    role: p.role === 'admin' ? ('관리자' as const) : ('일반' as const),
    joinedAt: new Date(p.created_at).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul' }),
  }));

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-gray-100">유저 관리</h1>
          <p className="text-sm text-gray-400 mt-0.5">총 {users.length}명</p>
        </div>
      </div>
      {users.length === 0 ? (
        <EmptyState message="등록된 유저가 없습니다" />
      ) : (
        <UsersTable users={users} />
      )}
    </div>
  );
}
