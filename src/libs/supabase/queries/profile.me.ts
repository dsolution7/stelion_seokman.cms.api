import { ApiError } from '@/libs/forms/errors';
import { createAdminClient } from '@/libs/supabase/admin';

const AVATAR_BUCKET = 'avatars';
const MAX_AVATAR_BYTES = 150 * 1024;
const MIME_EXT = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' } as const;

export type MyProfile = {
  email: string;
  full_name: string | null;
  avatar_url: string | null;
};

const COLUMNS = 'email, full_name, avatar_url';

export async function getMyProfile(userId: string): Promise<MyProfile> {
  const { data, error } = await createAdminClient().from('profiles').select(COLUMNS).eq('id', userId).maybeSingle();
  if (error) throw error;
  if (!data) throw new ApiError(404, 'Not Found');
  return data;
}

export async function updateMyName(userId: string, fullName: string | null): Promise<MyProfile> {
  const { data, error } = await createAdminClient()
    .from('profiles')
    .update({ full_name: fullName, updated_at: new Date().toISOString() })
    .eq('id', userId)
    .select(COLUMNS)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new ApiError(404, 'Not Found');
  return data;
}

/**
 * 공개 URL에서 버킷 안 경로를 뽑는다. 우리 버킷이면서 본인 폴더(`${userId}/`) 안의 경로만 돌려준다.
 * profiles.avatar_url은 RLS상 본인이 직접 바꿀 수 있어, 검증 없이 service_role로 지우면 남의 파일을 지울 수 있다
 */
function avatarPathFromUrl(url: string | null, userId: string): string | null {
  const marker = `/storage/v1/object/public/${AVATAR_BUCKET}/`;
  const i = url?.indexOf(marker) ?? -1;
  if (!url || i < 0) return null;
  try {
    const path = decodeURIComponent(url.slice(i + marker.length));
    return path.startsWith(`${userId}/`) && !path.includes('..') ? path : null;
  } catch {
    return null; // 잘못된 % 인코딩은 URIError → 500 대신 삭제만 건너뛴다
  }
}

export async function setMyAvatar(userId: string, dataUrl: string): Promise<MyProfile> {
  const match = /^data:(image\/(?:png|jpeg|webp));base64,(.+)$/.exec(dataUrl);
  if (!match) throw new ApiError(400, '지원하지 않는 이미지 형식입니다.', 'INVALID_BODY');
  const bytes = Buffer.from(match[2], 'base64');
  if (bytes.length > MAX_AVATAR_BYTES) throw new ApiError(413, '이미지가 너무 큽니다.', 'AVATAR_TOO_LARGE');

  const supabase = createAdminClient();
  const before = await getMyProfile(userId);
  // 경로에 시각을 넣어 새 URL을 만든다 — 같은 URL이면 CDN·브라우저 캐시가 옛 이미지를 보여준다
  const path = `${userId}/${Date.now()}.${MIME_EXT[match[1] as keyof typeof MIME_EXT]}`;
  const { error: uploadError } = await supabase.storage
    .from(AVATAR_BUCKET)
    .upload(path, bytes, { contentType: match[1], upsert: false });
  if (uploadError) throw uploadError;

  const { data: pub } = supabase.storage.from(AVATAR_BUCKET).getPublicUrl(path);
  const { data, error } = await supabase
    .from('profiles')
    .update({ avatar_url: pub.publicUrl, updated_at: new Date().toISOString() })
    .eq('id', userId)
    .select(COLUMNS)
    .maybeSingle();
  if (error || !data) {
    // DB 반영이 실패하면 올린 파일이 고아로 남지 않게 지운다
    await supabase.storage.from(AVATAR_BUCKET).remove([path]);
    throw error ?? new ApiError(404, 'Not Found');
  }

  const old = avatarPathFromUrl(before.avatar_url, userId);
  if (old) await supabase.storage.from(AVATAR_BUCKET).remove([old]);
  return data;
}

export async function removeMyAvatar(userId: string): Promise<MyProfile> {
  const supabase = createAdminClient();
  const before = await getMyProfile(userId);
  const { data, error } = await supabase
    .from('profiles')
    .update({ avatar_url: null, updated_at: new Date().toISOString() })
    .eq('id', userId)
    .select(COLUMNS)
    .maybeSingle();
  if (error || !data) throw error ?? new ApiError(404, 'Not Found');

  const old = avatarPathFromUrl(before.avatar_url, userId);
  if (old) await supabase.storage.from(AVATAR_BUCKET).remove([old]);
  return data;
}
