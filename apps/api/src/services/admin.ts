import { Timestamp, FieldValue } from 'firebase-admin/firestore';
import type { AdminEntry } from '@trekmate/shared';
import type { RouteContext } from '../routes/index.js';
import { firebaseAuth, firestore } from '../lib/firebase-admin.js';
import { AppError } from '../lib/app-error.js';
import { deliver } from './mail/mailer.js';
export function administration({ env, logger }: RouteContext) {
  const users = () => firestore(env).collection('users');
  const logs = () => firestore(env).collection('adminAuditLogs');
  // Firestore phân biệt hoa thường nên thử các cách viết hoa thường gặp của tên (US-ADMIN-01-AC01)
  const spellings = (q: string) => {
    const upper = (s: string) => s.toLocaleUpperCase('vi');
    const lower = q.toLocaleLowerCase('vi');
    return new Set([
      q,
      lower,
      upper(q),
      lower.replace(/^\S/u, upper),
      lower.replace(/(?<!\S)\S/gu, upper),
    ]);
  };
  return {
    async search(q: string) {
      const list = async (field: string, prefix: string) => {
        const query = users().orderBy(field);
        const snap = await (
          prefix ? query.where(field, '>=', prefix).where(field, '<=', prefix + '\uf8ff') : query
        )
          .limit(40)
          .get();
        return snap.docs.map((d) => {
          const { displayName, email, role, status } = d.data() as AdminEntry;
          return { uid: d.id, displayName, email, role, status };
        });
      };
      const rows = await list('email', q.toLowerCase());
      if (q)
        rows.push(
          ...(await Promise.all([...spellings(q)].map((s) => list('displayName', s)))).flat(),
        );
      return [...new Map(rows.map((u) => [u.uid, u])).values()];
    },
    async audit() {
      const { docs } = await logs().orderBy('createdAt', 'desc').limit(100).get();
      const uids = [...new Set(docs.flatMap((d) => [d.get('actorUid'), d.get('targetUid')]))];
      const people = uids.length
        ? await firestore(env).getAll(...uids.map((uid: string) => users().doc(uid)))
        : [];
      const names = new Map(
        people
          .filter((p) => p.exists)
          .map((p) => [p.id, `${p.get('displayName')} (${p.get('email')})`]),
      );
      return docs.map((d) => ({
        ...d.data(),
        actor: names.get(d.get('actorUid')),
        target: names.get(d.get('targetUid')),
        createdAt: d.get('createdAt').toDate().toISOString(),
      }));
    },
    async change(actorUid: string, targetUid: string, action: 'lock' | 'unlock', reason: string) {
      if (actorUid === targetUid)
        throw new AppError('cannot-lock-self', 'Không thể tự khoá tài khoản.');
      const auth = firebaseAuth(env);
      const ref = users().doc(targetUid);
      const user = (await ref.get()).data() as AdminEntry | undefined;
      if (!user) throw new AppError('user-not-found', 'Không tìm thấy người dùng.');
      const lock = action === 'lock';
      if (user.role !== 'user' || user.status !== (lock ? 'active' : 'locked'))
        throw new AppError('forbidden', 'Trạng thái tài khoản không phù hợp.');
      const record = await auth.getUser(targetUid);
      if (record.customClaims?.role === 'admin')
        throw new AppError('forbidden', 'Không thể đổi trạng thái quản trị viên.');
      const status = lock ? 'locked' : 'active';
      // Khoá trước khi thu hồi, chỉ mở lại sau khi đã đồng bộ claim.
      if (lock) await auth.updateUser(targetUid, { disabled: true });
      await auth.setCustomUserClaims(targetUid, { ...record.customClaims, status });
      if (lock) await auth.revokeRefreshTokens(targetUid);
      else await auth.updateUser(targetUid, { disabled: false });
      const entry = logs().doc();
      const batch = firestore(env).batch();
      const now = Timestamp.now();
      batch.update(ref, {
        status,
        updatedAt: now,
        lockedReason: lock ? reason : FieldValue.delete(),
      });
      batch.create(entry, {
        id: entry.id,
        actorUid,
        targetUid,
        action,
        reason,
        result: 'email-failed',
        createdAt: now,
      });
      await batch.commit();
      try {
        await deliver(
          env,
          user.email,
          'Trạng thái tài khoản TrekMate',
          'Tài khoản của bạn đã được ' + (lock ? 'khoá' : 'mở khoá') + '. Lý do: ' + reason,
        );
      } catch {
        logger.log('warn', 'admin-email-failed', { actorUid, targetUid, action });
        return { status, result: 'email-failed' };
      }
      await entry.update({ result: 'ok' });
      return { status, result: 'ok' };
    },
  };
}
