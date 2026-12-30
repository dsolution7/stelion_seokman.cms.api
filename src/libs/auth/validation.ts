import { z } from 'zod';

export const loginBodySchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(1).max(200),
});

export const refreshBodySchema = z.object({ refresh_token: z.string().min(1).max(2000) });

export const updateProfileBodySchema = z.object({
  // 빈 문자열은 이름 지우기(null)로 취급한다
  full_name: z
    .string()
    .trim()
    .max(50)
    .transform((v) => (v === '' ? null : v)),
});

/** 클라이언트가 줄여서 보낸 프로필 이미지 (data URL). 본문 상한은 readJson의 200KB가 한 번 더 막는다 */
export const avatarBodySchema = z.object({
  image: z
    .string()
    .max(190_000)
    .regex(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/, '지원하지 않는 이미지 형식입니다.'),
});
