import cors from 'cors';
import express, { type Express } from 'express';
import { API_BASE_PATH } from '@trekmate/shared';
import type { Env } from './config/env.js';
import { createFirebaseDeps, type AppDeps } from './lib/deps.js';
import { createLogger, type Logger } from './lib/logger.js';
import { errorHandler, notFound } from './middleware/error-handler.js';
import { requestId } from './middleware/request-id.js';
import { createGuards } from './middleware/guards.js';
import { registerRoutes } from './routes/index.js';

export interface CreateAppOptions {
  env: Env;
  logger?: Logger;
  /** Test truyền bản giả; bỏ trống thì dùng Firebase Admin SDK. */
  deps?: AppDeps;
}

/**
 * Tạo app Express. Test gọi hàm này với env giả; src/index.ts gọi với process.env.
 * Thứ tự middleware theo api-spec.md §2. Router mới gắn trong routes/index.ts.
 */
export function createApp({
  env,
  logger = createLogger(env.LOG_LEVEL),
  deps = createFirebaseDeps(env),
}: CreateAppOptions): Express {
  const app = express();
  app.disable('x-powered-by');

  app.use(requestId);
  app.use(cors({ origin: env.WEB_ORIGIN, exposedHeaders: ['X-Request-Id'] }));
  app.use(express.json({ limit: '100kb' }));

  const api = express.Router();
  // Dữ liệu theo từng người và thay đổi liên tục: trình duyệt, proxy không được giữ lại, kể cả lỗi 410.
  api.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  registerRoutes(api, { env, guards: createGuards(deps), deps, logger });

  app.use(API_BASE_PATH, api);
  app.use(notFound);
  app.use(errorHandler(logger));
  return app;
}
