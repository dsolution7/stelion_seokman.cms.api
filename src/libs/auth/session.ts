import { createClient, type Session } from '@supabase/supabase-js';
import type { NextRequest } from 'next/server';
import { ApiError } from '@/libs/forms/errors';
import { createAdminClient } from '@/libs/supabase/admin';

/** 폼 빌더에 들어올 수 있는 profiles.role */
const BUILDER_ROLES = ['admin', 'client'] as const;
type BuilderRole = (typeof BUILDER_ROLES)[number];

export type AuthSession = {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  user: { id: string; email: string | null; role: BuilderRole };
};

/**
 * 로그인·토큰 갱신용 anon 클라이언트. 서버에서 프론트 대신 호출하므로
 * 쿠키·localStorage에 세션을 남기지 않는다 (요청마다 새로 만든다).
 */
function createAuthClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

async function getBuilderRole(userId: string): Promise<BuilderRole | null> {
  const { data } = await createAdminClient().from('profiles').select('role').eq('id', userId).maybeSingle();
  const role = data?.role;
  return BUILDER_ROLES.find((r) => r === role) ?? null;
}

async function toAuthSession(session: Session): Promise<AuthSession> {
  const role = await getBuilderRole(session.user.id);
  if (!role) throw new ApiError(403, '폼 빌더 권한이 없는 계정입니다.', 'FORBIDDEN_ROLE');
  return {
    access_token: session.access_token,
    refresh_token: session.refresh_token,
    expires_at: session.expires_at ?? Math.floor(Date.now() / 1000) + session.expires_in,
    user: { id: session.user.id, email: session.user.email ?? null, role },
  };
}

export async function signIn(email: string, password: string): Promise<AuthSession> {
  const { data, error } = await createAuthClient().auth.signInWithPassword({ email, password });
  // 계정 존재 여부를 드러내지 않도록 실패 사유와 관계없이 같은 문구를 쓴다
  if (error || !data.session) {
    throw new ApiError(401, '이메일 또는 비밀번호가 올바르지 않습니다.', 'INVALID_CREDENTIALS');
  }
  return toAuthSession(data.session);
}

export async function refresh(refreshToken: string): Promise<AuthSession> {
  const { data, error } = await createAuthClient().auth.refreshSession({ refresh_token: refreshToken });
  if (error || !data.session) throw new ApiError(401, '세션이 만료되었습니다.', 'UNAUTHENTICATED');
  return toAuthSession(data.session);
}

export function getBearer(request: NextRequest): string | null {
  const header = request.headers.get('authorization');
  if (!header?.startsWith('Bearer ')) return null;
  return header.slice(7).trim() || null;
}

/**
 * 폼 API의 실제 권한 경계. X-API-Key는 "프론트 서버가 보낸 요청"만 증명하므로,
 * 누구의 폼인지는 Bearer 토큰을 Supabase에 직접 검증해서 정한다.
 */
export async function verifyBearer(request: NextRequest): Promise<{ userId: string; role: BuilderRole }> {
  const token = getBearer(request);
  if (!token) throw new ApiError(401, '로그인이 필요합니다.', 'UNAUTHENTICATED');
  const { data, error } = await createAdminClient().auth.getUser(token);
  if (error || !data.user) throw new ApiError(401, '세션이 만료되었습니다.', 'UNAUTHENTICATED');
  const role = await getBuilderRole(data.user.id);
  if (!role) throw new ApiError(403, '폼 빌더 권한이 없는 계정입니다.', 'FORBIDDEN_ROLE');
  return { userId: data.user.id, role };
}

export async function signOut(accessToken: string): Promise<void> {
  await createAdminClient().auth.admin.signOut(accessToken);
}
