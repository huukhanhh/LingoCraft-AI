import { idSchema } from '@trekmate/shared';
import type { Router } from 'express';
import type { Env } from '../config/env.js';
import { AppError } from '../lib/app-error.js';
import type { AppDeps } from '../lib/deps.js';
import type { Logger } from '../lib/logger.js';
import type { Guards } from '../middleware/guards.js';
import { accountRoutes } from './accounts.js';
import { adminRoutes } from './admin.js';
import { authRouter } from './auth.js';
import { budgetRoutes } from './budget.js';
import { commentRoutes } from './comments.js';
import { healthRouter } from './health.js';
import { itineraryRoutes } from './itinerary.js';
import { meRouter } from './me.js';
import { tripRoutes } from './trips.js';

export interface RouteContext {
  env: Env;
  guards: Guards;
  deps: AppDeps;
  logger: Logger;
}

export function registerRoutes(api: Router, ctx: RouteContext): void {
  for (const name of [
    'uid',
    'tripId',
    'itemId',
    'taskId',
    'code',
    'requestId',
    'expenseId',
    'commentId',
    'sampleId',
  ])
    api.param(name, (_req, _res, next, value) =>
      next(
        idSchema.safeParse(value).success
          ? undefined
          : new AppError('validation-failed', 'Mã không hợp lệ.'),
      ),
    );
  api.use(healthRouter(ctx.env));
  api.use(authRouter(ctx.deps, ctx.logger, ctx.guards)); // #2 công khai; #3–4 pendingOrActive
  api.use(meRouter(ctx.deps, ctx.guards)); // #5
  accountRoutes(api, ctx);
  adminRoutes(api, ctx);
  tripRoutes(api, ctx);
  itineraryRoutes(api, ctx);
  budgetRoutes(api, ctx);
  commentRoutes(api, ctx);
}
