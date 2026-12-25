import type { Router, Response } from 'express';
import { tripFields, tripSchema, taskSchema, taskPatch } from '@trekmate/shared';
import { firestore } from '../lib/firebase-admin.js';
import { currentUser } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { deleteTrip } from '../services/trip-delete.js';
import { removeMember } from '../services/trip-members.js';
import { sharedTrip, tripService } from '../services/trips.js';
import type { RouteContext } from './index.js';

export function tripRoutes(api: Router, { env, guards }: RouteContext) {
  const { user, tripMember, tripOrganizer } = guards;
  const service = (res: Response) => tripService(firestore(env), currentUser(res.locals).uid);
  api.get('/trips', ...user, async (_, res) => {
    res.json(await service(res).list());
  });
  api.post('/trips', ...user, validate(tripSchema), async (req, res) => {
    res.status(201).json(await service(res).create(req.body, req.get('Idempotency-Key')));
  });
  api.get('/trips/:tripId', ...tripMember, async (req, res) => {
    res.json(await service(res).overview(req.params.tripId));
  });
  api.patch(
    '/trips/:tripId',
    ...tripOrganizer,
    validate(tripFields.partial()),
    async (req, res) => {
      await service(res).update(req.params.tripId, req.body);
      res.sendStatus(204);
    },
  );
  api.delete('/trips/:tripId', ...tripOrganizer, async (req, res) => {
    await deleteTrip(firestore(env), req.params.tripId, currentUser(res.locals).uid);
    res.sendStatus(204);
  });
  api.post('/trips/:tripId/invites', ...tripOrganizer, async (req, res) => {
    res.status(201).json(await service(res).invite(req.params.tripId));
  });
  api.delete('/trips/:tripId/invites/:code', ...tripOrganizer, async (req, res) => {
    await service(res).revoke(req.params.tripId, req.params.code);
    res.sendStatus(204);
  });
  api.delete('/trips/:tripId/members/:uid', ...tripMember, async (req, res) => {
    await removeMember(
      firestore(env),
      req.params.tripId,
      currentUser(res.locals).uid,
      req.params.uid,
    );
    res.sendStatus(204);
  });
  api.post('/trips/:tripId/share', ...tripOrganizer, async (req, res) => {
    res.status(201).json(await service(res).share(req.params.tripId));
  });
  api.delete('/trips/:tripId/share', ...tripOrganizer, async (req, res) => {
    await service(res).unshare(req.params.tripId);
    res.sendStatus(204);
  });
  // Công khai: không qua guards
  api.get('/shared/:code', async (req, res) => {
    res.json(await sharedTrip(firestore(env), req.params.code));
  });
  api.get('/invites/:code', ...user, async (req, res) => {
    res.json(await service(res).invitation(req.params.code, false));
  });
  api.post('/invites/:code/accept', ...user, async (req, res) => {
    res.json(await service(res).invitation(req.params.code, true));
  });
  api.post('/trips/:tripId/tasks', ...tripMember, validate(taskSchema), async (req, res) => {
    res.status(201).json(await service(res).task(req.params.tripId, undefined, req.body));
  });
  api.patch(
    '/trips/:tripId/tasks/:taskId',
    ...tripMember,
    validate(taskPatch),
    async (req, res) => {
      res.json(await service(res).task(req.params.tripId, req.params.taskId, req.body));
    },
  );
  api.delete('/trips/:tripId/tasks/:taskId', ...tripMember, async (req, res) => {
    await service(res).task(req.params.tripId, req.params.taskId, null);
    res.sendStatus(204);
  });
}
