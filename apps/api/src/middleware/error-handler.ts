import type { ErrorRequestHandler, RequestHandler } from 'express';
import { AppError } from '../lib/app-error.js';
import type { Logger } from '../lib/logger.js';

/** Route không tồn tại → 404 `not-found` (api-spec.md §5). */
export const notFound: RequestHandler = (_req, _res, next) => {
  next(new AppError('not-found', 'Không tìm thấy tài nguyên.'));
};

/**
 * Middleware cuối (api-spec.md §2). Lỗi lạ → 500 `internal`, không trả stack trace;
 * log kèm requestId để tra.
 */
export function errorHandler(logger: Logger): ErrorRequestHandler {
  return (err, req, res, _next) => {
    const requestId = res.locals.requestId as string | undefined;

    if (err instanceof AppError) {
      if (err.status >= 500) logger.log('error', err.message, { requestId, code: err.code });
      res.status(err.status).json(err.toBody());
      return;
    }

    // Body JSON hỏng (express.json) → 400 validation-failed
    if (err instanceof SyntaxError && 'body' in err) {
      const e = new AppError('validation-failed', 'Dữ liệu gửi lên không đúng định dạng JSON.');
      res.status(e.status).json(e.toBody());
      return;
    }

    logger.log('error', 'Unhandled error', {
      requestId,
      method: req.method,
      route: req.route?.path,
      error: err instanceof Error ? err.name : 'unknown',
    });
    const e = new AppError('internal', 'Hệ thống đang gặp sự cố. Vui lòng thử lại sau.');
    res.status(e.status).json(e.toBody());
  };
}
