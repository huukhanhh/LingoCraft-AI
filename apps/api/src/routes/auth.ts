import { Router } from 'express';
import { registerInputSchema, verifyOtpInputSchema } from '@trekmate/shared';
import type { AppDeps } from '../lib/deps.js';
import type { Logger } from '../lib/logger.js';
import { currentUser } from '../middleware/auth.js';
import type { Guards } from '../middleware/guards.js';
import { validate } from '../middleware/validate.js';
import { signInWithGoogle } from '../services/auth/google.js';
import { resendOtp, verifyOtp } from '../services/auth/otp-flow.js';
import { registerAccount, type RegisterCommand } from '../services/auth/register.js';

/** Nhóm `/auth/*` (api-spec.md §3 #2–#4). */
export function authRouter(deps: AppDeps, logger: Logger, guards: Guards): Router {
  const router = Router();

  // #2 — Công khai (US-AUTH-02)
  router.post('/auth/register', validate(registerInputSchema), async (req, res) => {
    const input = req.body as RegisterCommand; // đã qua validate: email chữ thường, tên đã trim
    res.status(201).json(await registerAccount(deps, logger, input));
  });

  // #3 — Pending (US-AUTH-03-AC01…AC04)
  router.post(
    '/auth/otp/verify',
    ...guards.pendingOrActive,
    validate(verifyOtpInputSchema),
    async (req, res) => {
      const { code } = req.body as { code: string };
      res.json(await verifyOtp(deps, logger, currentUser(res.locals), code));
    },
  );

  // #4 — Pending (US-AUTH-03-AC05)
  router.post('/auth/otp/resend', ...guards.pendingOrActive, async (_req, res) => {
    res.json(await resendOtp(deps, logger, currentUser(res.locals)));
  });

  // #4b — Pending, phiên Google (FR-33)
  router.post('/auth/google', ...guards.pendingOrActive, async (_req, res) => {
    res.json(await signInWithGoogle(deps, logger, currentUser(res.locals)));
  });

  return router;
}
