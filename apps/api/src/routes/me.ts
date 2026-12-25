import { Router } from 'express';
import type { MeResponse } from '@trekmate/shared';
import type { AppDeps } from '../lib/deps.js';
import { currentUser } from '../middleware/auth.js';
import type { Guards } from '../middleware/guards.js';

/** Nhóm `/me` (api-spec.md §3 #5–#7). #6 và #7 ở accounts.ts. */
export function meRouter(deps: AppDeps, guards: Guards): Router {
  const router = Router();

  // #5 — Pending, User (US-AUTH-01-AC03: client đọc status để chuyển AUTH-03; locked bị guard chặn → 403)
  router.get('/me', ...guards.pendingOrActive, async (_req, res) => {
    const user = currentUser(res.locals);
    // Tài khoản xác minh OTP trước DEC-18 chưa được Firebase ghi nhận email. Lỗi thì để lần sau.
    const sync =
      user.status === 'active' && user.emailVerified === false
        ? deps.accounts.markEmailVerified(user.uid).catch(() => undefined)
        : undefined;
    const [profile] = await Promise.all([deps.accounts.getProfile(user.uid), sync]);
    const body: MeResponse = {
      uid: user.uid,
      email: user.email,
      ...profile,
      // Claim là nguồn sự thật (db-schema §3 users), không đọc status từ document
      status: user.status,
      role: user.role,
    };
    res.json(body);
  });

  return router;
}
