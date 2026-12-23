import { adminRoutes } from './admin.js';
import { budgetRoutes } from './budget.js';
import { itineraryRoutes } from './itinerary.js';
import { tripRoutes } from './trips.js';
import type { Router } from 'express';
import type { Env } from '../config/env.js';
import type { Guards } from '../middleware/guards.js';
import { healthRouter } from './health.js';

import { accountRoutes } from './accounts.js';
import type { AppDeps } from '../lib/deps.js';
import type { Logger } from '../lib/logger.js';
import { idSchema } from '@trekmate/shared';
import { AppError } from '../lib/app-error.js';
export interface RouteContext {
  deps: AppDeps;
  logger: Logger;
  env: Env;
  guards: Guards;
}

export function registerRoutes(api: Router, ctx: RouteContext): void {
  for (const name of ['uid', 'tripId', 'itemId', 'taskId', 'code', 'requestId', 'expenseId'])
    api.param(name, (_req, _res, next, value) =>
      next(
        idSchema.safeParse(value).success
          ? undefined
          : new AppError('validation-failed', 'Mã không hợp lệ.'),
      ),
    );
  api.use(healthRouter(ctx.env));
  accountRoutes(api, ctx);
  adminRoutes(api, ctx);
  tripRoutes(api, ctx);
  itineraryRoutes(api, ctx);
  budgetRoutes(api, ctx);
}
