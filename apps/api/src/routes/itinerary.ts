import type { Router, Response } from 'express';
import { applySchema, itemSchema, orderSchema, planSchema } from '@trekmate/shared';
import { firestore } from '../lib/firebase-admin.js';
import { currentUser } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { editItems, locateItems } from '../services/items.js';
import { plans } from '../services/plans.js';
import type { RouteContext } from './index.js';
export function itineraryRoutes(api: Router, ctx: RouteContext) {
  const organizer = ctx.guards.tripOrganizer;
  const trip = (id: string) => firestore(ctx.env).collection('trips').doc(id);
  const service = (id: string, res: Response) => plans(ctx, trip(id), currentUser(res.locals).uid);
  api.post('/trips/:tripId/ai-plans', ...organizer, validate(planSchema), async (req, res) => {
    const plan = await service(req.params.tripId, res).create(req.body, req.get('Idempotency-Key'));
    res.status(plan.status === 'running' ? 202 : 200).json(plan);
  });
  api.get('/trips/:tripId/ai-plans', ...organizer, async (req, res) => {
    res.json(await service(req.params.tripId, res).list());
  });
  api.get('/trips/:tripId/ai-plans/:requestId', ...organizer, async (req, res) => {
    res.json(await service(req.params.tripId, res).get(req.params.requestId));
  });
  api.post(
    '/trips/:tripId/ai-plans/:requestId/apply',
    ...organizer,
    validate(applySchema),
    async (req, res) => {
      await service(req.params.tripId, res).apply(req.params.requestId, req.body.mode);
      res.json({ status: 'applied' });
    },
  );
  api.post('/trips/:tripId/ai-plans/:requestId/locate', ...organizer, async (req, res) => {
    res.json(await service(req.params.tripId, res).locate(req.params.requestId));
  });
  api.post('/trips/:tripId/items/locate', ...organizer, async (req, res) => {
    res.json(await locateItems(ctx, trip(req.params.tripId)));
  });
  api.post('/trips/:tripId/items', ...organizer, validate(itemSchema), async (req, res) => {
    await editItems(trip(req.params.tripId), { action: 'save', input: req.body });
    res.sendStatus(204);
  });
  api.patch(
    '/trips/:tripId/items/:itemId',
    ...organizer,
    validate(itemSchema.partial()),
    async (req, res) => {
      await editItems(trip(req.params.tripId), {
        action: 'save',
        id: req.params.itemId,
        input: req.body,
      });
      res.sendStatus(204);
    },
  );
  api.delete('/trips/:tripId/items/:itemId', ...organizer, async (req, res) => {
    await editItems(trip(req.params.tripId), { action: 'delete', id: req.params.itemId });
    res.sendStatus(204);
  });
  api.put(
    '/trips/:tripId/days/:day/order',
    ...organizer,
    validate(orderSchema),
    async (req, res) => {
      await editItems(trip(req.params.tripId), {
        action: 'order',
        day: Number(req.params.day),
        ids: req.body.itemIds,
      });
      res.sendStatus(204);
    },
  );
}
