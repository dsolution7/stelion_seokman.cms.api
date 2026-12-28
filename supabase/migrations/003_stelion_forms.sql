-- ============================================================
-- stelion — 폼 빌더 (구글폼형) 스키마
-- 작성일: 2026-12-28
-- 전제: 001 → 002 → 004 실행 완료된 스텔리온 전용 Supabase 프로젝트
--       (004가 orders·quote_submissions·products·portfolios를 삭제하므로,
--        이 파일은 해당 테이블 정책을 만들지 않는다. 004를 먼저 실행한 상태 기준)
-- 실행 순서: is_admin → profiles 권한 보정 → 기존 authenticated 전체허용 정책 축소
--           → stelion_forms → stelion_form_responses → submit RPC → Storage
--
-- ⚠️ 실행 전 주의 (2026-12-28 supabase-db-architect 리뷰)
--   - statkit.cms.api와 공유 중인 Supabase 프로젝트(lrqqxzlxuilwfumitwmc)에서는 실행 금지
--     (profiles role 기본값·RLS와 statkit_* 정책이 바뀜)
--   - 멱등: 재실행 가능(trigger/policy는 drop if exists 후 생성, 이전 버전 정책도 정리). 트랜잭션 미적용
--   - 실행 직후 첫 관리자 수동 승격 필요:
--     update public.profiles set role = 'admin' where email = '<관리자 이메일>';
--   - 실행 후 확인: select grantee from information_schema.routine_privileges
--     where routine_name = 'submit_form_response';  → anon·authenticated·PUBLIC이 없어야 한다(소유자 postgres는 나올 수 있음)
--   - 후속 과제: 스팸/rate limit
-- ============================================================


-- ------------------------------------------------------------
-- 1. 관리자 판별 함수
--    security definer: profiles RLS를 거치지 않고 role을 읽는다
-- ------------------------------------------------------------

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;


-- ------------------------------------------------------------
-- 2. profiles 권한 보정
--    001은 role 기본값이 'admin'이고 자기 프로필 update에 with check가 없어
--    로그인한 누구나 스스로 admin이 될 수 있었다.
--    폼 빌더 클라이언트 계정이 생기므로 기본값을 'client'로 바꾸고 role 변경을 막는다.
-- ------------------------------------------------------------

alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles
  add constraint profiles_role_check check (role in ('user', 'admin', 'client'));
alter table public.profiles alter column role set default 'client';

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select p.role from public.profiles p where p.id = auth.uid())
  );

-- insert 시 role을 직접 지정해 admin으로 가입하는 것도 막는다
drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id and role = 'client');


-- ------------------------------------------------------------
-- 3. 기존 "authenticated 전체 허용" 정책을 admin 전용으로 축소
--    cms.api의 테이블 쓰기는 service_role(admin.ts)로만 하므로 동작 영향 없음.
--    클라이언트 계정이 게시글·상품을 수정하지 못하게 하는 목적.
-- ------------------------------------------------------------

-- (news / portfolios / statkit_products 정책은 004에서 해당 테이블을 삭제했으므로 제외)

drop policy if exists "statkit_posts_admin_all" on public.statkit_posts;
create policy "statkit_posts_admin_all"
  on public.statkit_posts for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "statkit_content_api_configs_admin_all" on public.statkit_content_api_configs;
create policy "statkit_content_api_configs_admin_all"
  on public.statkit_content_api_configs for all to authenticated
  using (public.is_admin()) with check (public.is_admin());


-- ------------------------------------------------------------
-- 4. stelion_forms
--    fields: 질문 배열 jsonb. 각 항목
--      { id, type, label, description?, required, options?: string[], imageUrl? }
--    type: short_text | long_text | radio | checkbox | dropdown | date | phone
--          | email | consent | file | section | image
-- ------------------------------------------------------------

create table if not exists public.stelion_forms (
  id               uuid        primary key default gen_random_uuid(),
  owner_id         uuid        not null references auth.users(id) on delete cascade,
  slug             text        not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{2,59}$'),
  title            text        not null,
  description      text,
  fields           jsonb       not null default '[]'::jsonb check (jsonb_typeof(fields) = 'array'),
  status           text        not null default 'draft' check (status in ('draft', 'published', 'closed')),
  max_responses    integer     check (max_responses is null or max_responses > 0),
  close_at         timestamptz,
  success_message  text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index if not exists stelion_forms_owner_idx on public.stelion_forms(owner_id);

drop trigger if exists stelion_forms_updated_at on public.stelion_forms;
create trigger stelion_forms_updated_at
  before update on public.stelion_forms
  for each row execute procedure public.set_updated_at();

alter table public.stelion_forms enable row level security;

drop policy if exists "stelion_forms_public_read_published" on public.stelion_forms;
create policy "stelion_forms_public_read_published"
  on public.stelion_forms for select
  using (status = 'published');

drop policy if exists "stelion_forms_owner_all" on public.stelion_forms; -- 이전 버전 정리
-- 쓰기는 cms.api(service_role)만 한다. 클라이언트 계정이 PostgREST로 직접
-- 폼을 만들어 published로 노출하지 못하도록 owner 쓰기 정책은 두지 않는다.

drop policy if exists "stelion_forms_admin_read" on public.stelion_forms;
create policy "stelion_forms_admin_read"
  on public.stelion_forms for select to authenticated
  using (public.is_admin());


-- ------------------------------------------------------------
-- 5. stelion_form_responses
--    answers: [{ fieldId, label, type, value }] — 제출 시점 라벨을 함께 저장해
--    폼을 나중에 수정해도 과거 응답이 그대로 읽힌다.
--    익명 직접 insert 정책 없음 → 제출은 submit_form_response RPC로만.
-- ------------------------------------------------------------

create table if not exists public.stelion_form_responses (
  id          uuid        primary key default gen_random_uuid(),
  form_id     uuid        not null references public.stelion_forms(id) on delete cascade,
  answers     jsonb       not null check (jsonb_typeof(answers) = 'array'),
  status      text        not null default 'submitted'
                check (status in ('submitted', 'paid', 'confirmed', 'cancelled')),
  admin_memo  text,
  user_agent  text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists stelion_form_responses_form_created_idx
  on public.stelion_form_responses(form_id, created_at desc);

drop trigger if exists stelion_form_responses_updated_at on public.stelion_form_responses;
create trigger stelion_form_responses_updated_at
  before update on public.stelion_form_responses
  for each row execute procedure public.set_updated_at();

alter table public.stelion_form_responses enable row level security;

drop policy if exists "stelion_form_responses_owner_read" on public.stelion_form_responses;
create policy "stelion_form_responses_owner_read"
  on public.stelion_form_responses for select to authenticated
  using (
    exists (
      select 1 from public.stelion_forms f
      where f.id = form_id and f.owner_id = auth.uid()
    )
  );

drop policy if exists "stelion_form_responses_admin_all" on public.stelion_form_responses;
create policy "stelion_form_responses_admin_all"
  on public.stelion_form_responses for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());


-- ------------------------------------------------------------
-- 6. 제출 RPC
--    폼 행을 for update로 잠가 선착순 정원 검사와 insert를 원자적으로 처리한다.
--    (동시에 30번째·31번째 제출이 들어와도 한 건만 통과)
--    에러 메시지 코드는 앱에서 한국어 문구로 매핑한다.
-- ------------------------------------------------------------

create or replace function public.submit_form_response(
  p_slug text,
  p_answers jsonb,
  p_user_agent text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_form public.stelion_forms%rowtype;
  v_count integer;
  v_id uuid;
begin
  if p_answers is null or jsonb_typeof(p_answers) <> 'array' then
    raise exception 'INVALID_ANSWERS';
  end if;
  if jsonb_array_length(p_answers) > 100 or pg_column_size(p_answers) > 100000 then
    raise exception 'INVALID_ANSWERS';
  end if;

  select * into v_form
  from public.stelion_forms
  where slug = p_slug
  for update;

  if not found or v_form.status = 'draft' then
    raise exception 'FORM_NOT_FOUND';
  end if;

  if v_form.status = 'closed' or (v_form.close_at is not null and v_form.close_at <= now()) then
    raise exception 'FORM_CLOSED';
  end if;

  if v_form.max_responses is not null then
    select count(*) into v_count
    from public.stelion_form_responses
    where form_id = v_form.id and status <> 'cancelled';

    if v_count >= v_form.max_responses then
      raise exception 'FORM_FULL';
    end if;
  end if;

  insert into public.stelion_form_responses (form_id, answers, user_agent)
  values (v_form.id, p_answers, left(p_user_agent, 500))
  returning id into v_id;

  return v_id;
end;
$$;

-- Supabase는 public 스키마 함수에 anon/authenticated 직접 grant를 기본 부여하므로 명시적으로 회수한다
revoke all on function public.submit_form_response(text, jsonb, text) from public, anon, authenticated;
-- service_role 전용: anon 공개 키로 PostgREST /rpc를 직접 호출해
-- cms.api의 X-API-Key·buildAnswers 검증을 우회하지 못하게 한다.
grant execute on function public.submit_form_response(text, jsonb, text) to service_role;


-- ------------------------------------------------------------
-- 7. Storage
--    form-assets  (public)  : 빌더 이미지 블록. 경로 {owner_id}/...
--    form-uploads (private) : 응답자 첨부. 경로 {form_id}/{uuid}/파일명
--                             익명은 insert만, 읽기는 cms.api가 service_role signed URL로.
-- ------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('form-assets', 'form-assets', true, 5242880,
   array['image/png', 'image/jpeg', 'image/webp', 'image/gif']),
  ('form-uploads', 'form-uploads', false, 10485760,
   array['image/png', 'image/jpeg', 'image/webp', 'application/pdf',
         'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
         'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
         'application/haansofthwp', 'application/x-hwp'])
on conflict (id) do nothing;

drop policy if exists "form_assets_owner_insert" on storage.objects;
create policy "form_assets_owner_insert"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'form-assets'
    and public.is_admin()
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "form_assets_owner_delete" on storage.objects;
create policy "form_assets_owner_delete"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'form-assets'
    and public.is_admin()
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "form_uploads_anon_insert" on storage.objects; -- 이전 버전 정리
-- 응답자 익명 업로드(form-uploads insert) 정책은 두지 않는다.
-- 파일 업로드는 이번 범위 밖이며, 도입 시 cms.api가 service_role signed upload URL로 처리한다.

drop policy if exists "form_uploads_owner_read" on storage.objects;
create policy "form_uploads_owner_read"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'form-uploads'
    and exists (
      select 1 from public.stelion_forms f
      where f.id::text = (storage.foldername(name))[1]
        and f.owner_id = auth.uid()
    )
  );
