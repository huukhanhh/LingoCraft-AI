import type { Router } from 'express';
import { profileSchema, registerSchema, otpSchema, preferencesSchema } from '@trekmate/shared';
import { currentUser } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { accounts } from '../services/accounts.js';
import type { RouteContext } from './index.js';
export function accountRoutes(api: Router, ctx: RouteContext) {
  const service = accounts(ctx);
  const { pendingOrActive, user } = ctx.guards;
  api.post('/auth/register', validate(registerSchema), async (req, res) => {
    res.status(201).json(await service.register(req.body, res.locals.requestId));
  });
  api.post('/auth/otp/resend', ...pendingOrActive, async (_, res) => {
    await service.send(currentUser(res.locals).uid, res.locals.requestId);
    res.sendStatus(204);
  });
  api.post('/auth/otp/verify', ...pendingOrActive, validate(otpSchema), async (req, res) => {
    await service.verify(currentUser(res.locals).uid, req.body.code);
    res.json({ status: 'active' });
  });
  api.get('/me', ...pendingOrActive, async (_, res) => {
    res.json(await service.me(currentUser(res.locals)));
  });
  api.patch('/me/profile', ...user, validate(profileSchema), async (req, res) => {
    await service.profile(currentUser(res.locals).uid, req.body);
    res.sendStatus(204);
  });
  api.put('/me/preferences', ...user, validate(preferencesSchema), async (req, res) => {
    await service.preferences(currentUser(res.locals).uid, req.body);
    res.sendStatus(204);
  });
}
