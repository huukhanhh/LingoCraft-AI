import { randomBytes, createHash } from 'node:crypto';
import {
  FieldValue,
  Timestamp,
  type Firestore,
  type DocumentSnapshot,
} from 'firebase-admin/firestore';
import {
  defaultRatios,
  dayCount,
  type TripInput,
  type Task,
  type Member,
  type Trip,
  type Item,
  type SharedTrip,
} from '@trekmate/shared';
import { AppError } from '../lib/app-error.js';
export function requireData<T>(doc: DocumentSnapshot) {
  if (!doc.exists) throw new AppError('not-found', 'Không tìm thấy dữ liệu.');
  return doc.data() as T;
}
export function invalid(field: string, message: string): never {
  throw new AppError('validation-failed', message, { fields: { [field]: message } });
}
export function hash(value: string) {
  return createHash('sha256').update(value).digest('hex');
}
/** Link chỉ để xem (FR-34). Ai có link cũng gọi được, nên chỉ trả đúng các trường của SharedTrip (DEC-17). */
export async function sharedTrip(db: Firestore, code: string): Promise<SharedTrip> {
  const [doc] = (await db.collection('trips').where('shareCode', '==', code).limit(1).get()).docs;
  if (!doc) throw new AppError('not-found', 'Link chia sẻ không đúng hoặc đã được tắt.');
  const { name, destination, startDate, endDate } = doc.data() as Trip;
  const items = (await doc.ref.collection('items').get()).docs.map((row) => {
    const item = row.data() as Item;
    return {
      id: item.id,
      day: item.day,
      order: item.order,
      title: item.title,
      placeName: item.placeName,
      placeId: item.placeId,
      startTime: item.startTime,
      durationMin: item.durationMin,
      verified: item.verified,
      location: item.location,
      source: item.source,
    };
  });
  return { name, destination, startDate, endDate, items };
}
export function tripService(db: Firestore, uid: string) {
  const trips = db.collection('trips');
  const invites = db.collection('invites');
  const user = db.collection('users').doc(uid);
  return {
    async list() {
      return (await trips.where('memberIds', 'array-contains', uid).get()).docs
        .map((d) => d.data() as Trip)
        .sort((a, b) => a.startDate.localeCompare(b.startDate));
    },
    async create(input: TripInput, key?: string) {
      const ref = key ? trips.doc(hash(JSON.stringify([uid, key]))) : trips.doc();
      return db.runTransaction(async (tx) => {
        if (key && (await tx.get(ref)).exists) return { id: ref.id };
        const profile = requireData<Member>(await tx.get(user));
        const now = Timestamp.now();
        tx.create(ref, {
          ...input,
          id: ref.id,
          organizerId: uid,
          memberIds: [uid],
          createdAt: now,
          updatedAt: now,
        });
        tx.create(ref.collection('members').doc(uid), {
          uid,
          displayName: profile.displayName,
          ...(profile.avatarUrl ? { avatarUrl: profile.avatarUrl } : {}),
          role: 'organizer',
          joinedAt: now,
        });
        return { id: ref.id };
      });
    },
    async update(id: string, input: Partial<TripInput>) {
      const ref = trips.doc(id);
      await db.runTransaction(async (tx) => {
        const next = { ...requireData<Trip>(await tx.get(ref)), ...input };
        if (next.endDate < next.startDate) invalid('endDate', 'Ngày về không được trước ngày đi.');
        if ((await tx.get(ref.collection('items').where('day', '>', dayCount(next)).limit(1))).size)
          invalid('endDate', 'Hãy chuyển các hoạt động nằm ngoài ngày mới trước.');
        tx.update(ref, { ...input, updatedAt: Timestamp.now() });
      });
    },
    async overview(id: string) {
      const ref = trips.doc(id);
      const rows = async (name: string) =>
        (await ref.collection(name).get()).docs.map((d) => d.data());
      async function summary() {
        const [budget, expenses, last, me] = await Promise.all([
          ref.collection('budget').doc('main').get(),
          rows('expenses'),
          ref.collection('settlements').doc('latest').get(),
          ref.collection('payees').doc(uid).get(),
        ]);
        return {
          ratios: budget.get('ratios') ?? defaultRatios,
          expenses,
          payee: me.data(),
          settlement: last.exists
            ? { ...last.data(), computedAt: last.get('computedAt').toDate().toISOString() }
            : undefined,
          total: budget.get('total') ?? 0,
          spent: expenses.reduce((total, d) => total + d.amount, 0),
        };
      }
      const [trip, members, items, tasks, links, budget] = await Promise.all([
        ref.get(),
        rows('members'),
        rows('items'),
        rows('tasks'),
        invites.where('tripId', '==', id).get(),
        summary().catch(() => null),
      ]);
      const data = requireData<Trip>(trip);
      const active = links.docs.filter(
        (d) => d.get('status') === 'active' && d.get('expiresAt').toMillis() > Date.now(),
      );
      return {
        ...data,
        members,
        items,
        tasks,
        budget,
        pendingInvites: active.length,
        inviteLinks:
          data.organizerId === uid
            ? active.map((d) => ({
                code: d.id,
                expiresAt: d.get('expiresAt').toDate().toISOString(),
              }))
            : [],
      };
    },
    /** Mỗi chuyến một link. Gọi lại khi đang chia sẻ thì trả link cũ, để link đã gửi không hỏng. */
    async share(tripId: string) {
      const ref = trips.doc(tripId);
      return db.runTransaction(async (tx) => {
        const snapshot = await tx.get(ref);
        if (snapshot.get('deleting')) throw new AppError('not-found', 'Chuyến đang được xoá.');
        const { shareCode } = requireData<Trip>(snapshot);
        const code = shareCode ?? randomBytes(24).toString('base64url');
        if (!shareCode) tx.update(ref, { shareCode: code });
        return { code };
      });
    },
    async unshare(tripId: string) {
      await trips.doc(tripId).update({ shareCode: FieldValue.delete() });
    },
    async invite(tripId: string) {
      const code = randomBytes(24).toString('base64url');
      const expiresAt = Timestamp.fromMillis(Date.now() + 7 * 86400000);
      await db.runTransaction(async (tx) => {
        const snapshot = await tx.get(trips.doc(tripId));
        requireData<Trip>(snapshot);
        if (snapshot.get('deleting')) throw new AppError('not-found', 'Chuyến đang được xoá.');
        tx.create(invites.doc(code), {
          tripId,
          createdBy: uid,
          code,
          status: 'active',
          createdAt: Timestamp.now(),
          expiresAt,
        });
      });
      return { code, expiresAt: expiresAt.toDate().toISOString() };
    },
    async revoke(tripId: string, code: string) {
      const ref = invites.doc(code);
      await db.runTransaction(async (tx) => {
        if ((await tx.get(ref)).get('tripId') !== tripId)
          throw new AppError('invite-not-found', 'Không tìm thấy lời mời.');
        tx.update(ref, { status: 'revoked' });
      });
    },
    async invitation(code: string, accept: boolean) {
      return db.runTransaction(async (tx) => {
        const invite = (await tx.get(invites.doc(code))).data();
        if (!invite) throw new AppError('invite-not-found', 'Không tìm thấy lời mời.');
        if (invite.status === 'revoked')
          throw new AppError('invite-revoked', 'Lời mời đã bị thu hồi.');
        if (invite.status !== 'active' || invite.expiresAt.toMillis() <= Date.now())
          throw new AppError('invite-expired', 'Lời mời đã hết hạn.');
        const ref = trips.doc(invite.tripId);
        const snapshot = await tx.get(ref);
        if (snapshot.get('deleting'))
          throw new AppError('invite-not-found', 'Không tìm thấy lời mời.');
        const trip = requireData<Trip>(snapshot);
        const joined = trip.memberIds.includes(uid);
        if (!accept) {
          const invitedBy = (await tx.get(ref.collection('members').doc(invite.createdBy))).get(
            'displayName',
          );
          return {
            name: trip.name,
            startDate: trip.startDate,
            endDate: trip.endDate,
            invitedBy,
            ...(joined ? { joinedTripId: ref.id } : {}),
          };
        }
        if (!joined) {
          if (trip.memberIds.length >= 20)
            throw new AppError('trip-full', 'Chuyến đi đã đủ 20 thành viên.');
          const { displayName, avatarUrl } = requireData<Member>(await tx.get(user));
          tx.create(ref.collection('members').doc(uid), {
            uid,
            displayName,
            ...(avatarUrl ? { avatarUrl } : {}),
            role: 'member',
            joinedAt: Timestamp.now(),
          });
          tx.update(ref, { memberIds: [...trip.memberIds, uid], updatedAt: Timestamp.now() });
        }
        return { tripId: ref.id };
      });
    },
    async task(tripId: string, taskId: string | undefined, input: Partial<Task> | null) {
      const trip = trips.doc(tripId);
      const tasks = trip.collection('tasks');
      const ref = taskId ? tasks.doc(taskId) : tasks.doc();
      await db.runTransaction(async (tx) => {
        const data = requireData<Trip>(await tx.get(trip));
        if (taskId) {
          const old = requireData<Task>(await tx.get(ref));
          if (
            uid !== data.organizerId &&
            uid !== old.createdBy &&
            (!input || uid !== old.assigneeId)
          )
            throw new AppError('forbidden', 'Bạn không có quyền thay đổi việc này.');
        }
        if (!input) {
          tx.delete(ref);
          return;
        }
        if (input.assigneeId && !data.memberIds.includes(input.assigneeId))
          invalid('assigneeId', 'Người phụ trách phải thuộc chuyến đi.');
        const update = { ...input, updatedBy: uid, updatedAt: Timestamp.now() };
        if (taskId) tx.update(ref, update);
        else
          tx.create(ref, {
            ...update,
            id: ref.id,
            createdBy: uid,
            createdAt: Timestamp.now(),
            status: 'todo',
          });
      });
      return { id: ref.id };
    },
  };
}
