import Link from 'next/link';
import EmptyState from '@/components/admin/EmptyState';
import { requireAdmin } from '@/libs/auth/requireAdmin';
import { getOwnerId } from '@/libs/forms/owner';
import { listForms, listResponses } from '@/libs/supabase/queries/forms.admin';
import type { AnswerValue, ResponseStatus } from '@/types/form';

const PAGE_SIZE = 20;

const STATUS_LABEL: Record<ResponseStatus, string> = {
  submitted: '접수',
  paid: '결제완료',
  confirmed: '확정',
  cancelled: '취소',
};

const STATUS_STYLE: Record<ResponseStatus, string> = {
  submitted: 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300',
  paid: 'bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-300',
  confirmed: 'bg-green-50 text-green-600 dark:bg-green-900/30 dark:text-green-300',
  cancelled: 'bg-red-50 text-red-500 dark:bg-red-900/30 dark:text-red-300',
};

function formatValue(value: AnswerValue): string {
  if (typeof value === 'boolean') return value ? '동의' : '미동의';
  if (Array.isArray(value)) return value.join(', ');
  return value;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' });
}

export default async function ResponsesPage({
  searchParams,
}: {
  searchParams: { form?: string; page?: string };
}) {
  await requireAdmin();

  let ownerId: string;
  try {
    ownerId = getOwnerId();
  } catch {
    return <EmptyState message="STELION_OWNER_ID 환경변수가 설정되지 않았습니다" />;
  }

  const { forms } = await listForms(ownerId, 1, 100);
  const selected = forms.find((f) => f.id === searchParams.form) ?? forms[0];
  const requestedPage = Math.min(10_000, Math.max(1, Number.parseInt(searchParams.page ?? '1', 10) || 1));
  const fetchPage = (n: number) => listResponses(ownerId, selected.id, { page: n, limit: PAGE_SIZE });
  let result: Awaited<ReturnType<typeof listResponses>> = null;
  let page = requestedPage;
  if (selected) {
    try {
      result = await fetchPage(requestedPage);
    } catch (error) {
      // 범위를 벗어난 page는 PostgREST가 416으로 거절한다. 1페이지로 total을 얻어 마지막 페이지로 보정한다
      if (requestedPage === 1) throw error;
      result = await fetchPage(1);
      page = Math.min(requestedPage, Math.max(1, Math.ceil((result?.total ?? 0) / PAGE_SIZE)));
      if (page !== 1) result = await fetchPage(page);
    }
  }
  const total = result?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const responses = result?.responses ?? [];

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-gray-100">폼 응답</h1>
        <p className="text-sm text-gray-400 mt-0.5">
          {selected ? `${selected.title} · 총 ${total}건` : '등록된 폼이 없습니다'}
        </p>
      </div>

      {forms.length === 0 ? (
        <EmptyState message="등록된 폼이 없습니다" />
      ) : (
        <>
          <div className="flex flex-wrap gap-2 mb-4">
            {forms.map((f) => (
              <Link
                key={f.id}
                href={`/responses?form=${f.id}`}
                className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                  f.id === selected?.id
                    ? 'bg-black text-white dark:bg-white dark:text-black'
                    : 'bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'
                }`}
              >
                {f.title}
              </Link>
            ))}
          </div>

          {responses.length === 0 ? (
            <EmptyState message="아직 접수된 응답이 없습니다" />
          ) : (
            <div className="flex flex-col gap-2">
              {responses.map((r) => (
                <details
                  key={r.id}
                  className="group bg-white dark:bg-gray-800 rounded-xl shadow-sm px-4 py-3 sm:px-6 sm:py-4"
                >
                  <summary className="flex items-center gap-3 cursor-pointer list-none">
                    <span
                      className={`shrink-0 px-2 py-0.5 rounded-full text-xs ${STATUS_STYLE[r.status]}`}
                    >
                      {STATUS_LABEL[r.status]}
                    </span>
                    <span className="flex-1 min-w-0 truncate text-sm text-gray-700 dark:text-gray-200">
                      {r.answers[0] ? `${r.answers[0].label}: ${formatValue(r.answers[0].value)}` : '(응답 없음)'}
                    </span>
                    <span className="shrink-0 text-xs text-gray-400">{formatDate(r.created_at)}</span>
                  </summary>
                  <dl className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-700 flex flex-col gap-3">
                    {r.answers.map((a) => (
                      <div key={a.fieldId}>
                        <dt className="text-xs text-gray-400">{a.label}</dt>
                        <dd className="text-sm text-gray-800 dark:text-gray-100 whitespace-pre-wrap break-words">
                          {formatValue(a.value)}
                        </dd>
                      </div>
                    ))}
                    {r.admin_memo && (
                      <div>
                        <dt className="text-xs text-gray-400">관리자 메모</dt>
                        <dd className="text-sm text-gray-800 dark:text-gray-100 whitespace-pre-wrap">
                          {r.admin_memo}
                        </dd>
                      </div>
                    )}
                  </dl>
                </details>
              ))}
            </div>
          )}

          {totalPages > 1 && selected && (
            <div className="flex items-center justify-center gap-4 mt-6 text-sm text-gray-500">
              {page > 1 ? (
                <Link href={`/responses?form=${selected.id}&page=${page - 1}`}>이전</Link>
              ) : (
                <span className="text-gray-300">이전</span>
              )}
              <span>
                {page} / {totalPages}
              </span>
              {page < totalPages ? (
                <Link href={`/responses?form=${selected.id}&page=${page + 1}`}>다음</Link>
              ) : (
                <span className="text-gray-300">다음</span>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
