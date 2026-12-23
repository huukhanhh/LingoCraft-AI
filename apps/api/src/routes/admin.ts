import type { Router } from 'express';
import { reasonSchema } from '@trekmate/shared';
import { currentUser } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { administration } from '../services/admin.js';
import type { RouteContext } from './index.js';
export function adminRoutes(api: Router, ctx: RouteContext) {
  const service = administration(ctx);
  const { admin } = ctx.guards;
  api.get('/admin/users', ...admin, async (req, res) => {
    res.json(
      await service.search(typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 100) : ''),
    );
  });
  api.get('/admin/audit', ...admin, async (_, res) => {
    res.json(await service.audit());
  });
  for (const action of ['lock', 'unlock'] as const) {
    api.post(`/admin/users/:uid/${action}`, ...admin, validate(reasonSchema), async (req, res) => {
      res.json(
        await service.change(currentUser(res.locals).uid, req.params.uid, action, req.body.reason),
      );
    });
  }
}
