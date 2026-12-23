import type { Router, Response } from 'express';
import { budgetSchema, expenseSchema, payeeSchema } from '@trekmate/shared';
import type { RouteContext } from './index.js';
import { budgetService } from '../services/budget.js';
import { firestore } from '../lib/firebase-admin.js';
import { currentUser } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
export function budgetRoutes(api: Router, { guards, env }: RouteContext) {
  const service = (tripId: string, res: Response) =>
    budgetService(firestore(env).collection('trips').doc(tripId), currentUser(res.locals).uid);
  const member = guards.tripMember;
  api.put(
    '/trips/:tripId/budget',
    ...guards.tripOrganizer,
    validate(budgetSchema),
    async (req, res) => {
      await service(req.params.tripId, res).configure(req.body);
      res.sendStatus(204);
    },
  );
  api.post('/trips/:tripId/expenses', ...member, validate(expenseSchema), async (req, res) => {
    res
      .status(201)
      .json(
        await service(req.params.tripId, res).expense(
          undefined,
          req.body,
          req.get('Idempotency-Key'),
        ),
      );
  });
  api.patch(
    '/trips/:tripId/expenses/:expenseId',
    ...member,
    validate(expenseSchema.partial()),
    async (req, res) => {
      res.json(await service(req.params.tripId, res).expense(req.params.expenseId, req.body));
    },
  );
  api.delete('/trips/:tripId/expenses/:expenseId', ...member, async (req, res) => {
    await service(req.params.tripId, res).expense(req.params.expenseId, null);
    res.sendStatus(204);
  });
  api.post('/trips/:tripId/settlements', ...member, async (req, res) => {
    await service(req.params.tripId, res).compute();
    res.sendStatus(204);
  });
  api.put('/trips/:tripId/payees/me', ...member, validate(payeeSchema), async (req, res) => {
    await service(req.params.tripId, res).bank(req.body);
    res.sendStatus(204);
  });
  api.get('/trips/:tripId/settlements/:index/qr', ...member, async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(
      await service(req.params.tripId, res).transfer(Number(req.params.index), req.query.version),
    );
  });
}
