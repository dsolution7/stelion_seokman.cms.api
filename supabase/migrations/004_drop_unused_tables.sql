-- ============================================================
-- 004_drop_unused_tables.sql  (2026-12-28 실행 완료 — 재실행 불필요)
-- 사이드바에서 제거된 주문·견적·상품·포트폴리오 테이블 삭제
--
-- ⚠️ 되돌릴 수 없다. 실행 전 데이터를 백업할 것 (supabase/backups/ 참고).
-- 실행 방법: Supabase 대시보드 → SQL Editor 에서 직접 실행 (CASCADE 사용 안 함)
--
-- ⚠️ statkit.cms.api와 공유 중인 Supabase 프로젝트(lrqqxzlxuilwfumitwmc)에서는 실행 금지
--    (statkit의 products·portfolios·orders·quote_submissions가 함께 삭제된다).
--    실행 전 대시보드의 프로젝트 ref를 반드시 확인할 것.
--
-- 삭제 대상 : orders, quote_submissions, statkit_products, portfolios, statkit_portfolios
-- 유지 대상 : profiles, statkit_posts(블로그), statkit_content_api_configs, stelion_* 폼 테이블
-- 실행 순서 : FK 의존 순서 (orders → products)
-- ============================================================

begin;

-- 1. REST API 노출 설정 행 제거 (blog, users 행은 유지)
delete from public.statkit_content_api_configs
where resource_slug in ('products', 'portfolio', 'orders', 'quotes');

-- 2. 테이블 삭제 (orders가 products를 참조하므로 orders 먼저)
drop table if exists public.orders;
drop table if exists public.quote_submissions;
drop table if exists public.statkit_products;
drop table if exists public.statkit_portfolios;
drop table if exists public.portfolios;

commit;
