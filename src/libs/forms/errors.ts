/** 라우트가 그대로 HTTP 응답으로 바꾸는 에러. message는 클라이언트에 노출되어도 되는 문구만 쓴다. */
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string,
  ) {
    super(message);
  }
}
