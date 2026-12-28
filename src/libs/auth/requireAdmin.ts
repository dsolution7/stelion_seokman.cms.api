import { cookies } from 'next/headers';

// 임시: mock 쿠키만 확인한다. 실 Supabase 인증 연결 시 getUser() + profiles.role === 'admin' 검증으로 교체할 것.
export async function requireAdmin(): Promise<void> {
  if (cookies().get('mock-auth')?.value !== 'true') throw new Error('권한이 없습니다.');
}
