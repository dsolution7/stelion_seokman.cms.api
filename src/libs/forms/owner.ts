import { ApiError } from '@/libs/forms/errors';

/** 단일 클라이언트 고정: 폼 소유자는 STELION_OWNER_ID(auth.users의 클라이언트 계정 id)로 정한다. */
export function getOwnerId(): string {
  const id = process.env.STELION_OWNER_ID;
  if (!id || !/^[0-9a-f-]{36}$/i.test(id)) {
    console.error('[Forms] STELION_OWNER_ID is not set or invalid');
    throw new ApiError(500, 'Server misconfiguration');
  }
  return id;
}
