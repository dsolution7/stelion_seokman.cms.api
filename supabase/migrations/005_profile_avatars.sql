-- 프로필 이미지 저장소. 업로드·삭제는 서버(service_role)만 하고, 읽기는 공개 URL로 연다.
-- 클라이언트가 256x256으로 줄여 보내므로 용량·형식을 버킷에서도 한 번 더 막는다.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 204800, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
