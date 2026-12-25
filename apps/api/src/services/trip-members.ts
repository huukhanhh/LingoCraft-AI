import { Timestamp, type Firestore } from 'firebase-admin/firestore';
import type { Expense, Trip } from '@trekmate/shared';
import { AppError } from '../lib/app-error.js';
import { requireData } from './trips.js';

/**
 * Rời chuyến hoặc mời thành viên ra khỏi chuyến (DEC-24).
 * Chỉ chính thành viên đó (tự rời) hoặc người tổ chức (mời thành viên khác ra) mới gọi được.
 * Người tổ chức không rời được chuyến của mình; người còn tên trong khoản chi cũng chưa rời/bị mời ra được.
 */
export async function removeMember(
  db: Firestore,
  tripId: string,
  actorUid: string,
  targetUid: string,
): Promise<void> {
  const tripRef = db.collection('trips').doc(tripId);
  const invitesCol = db.collection('invites');

  await db.runTransaction(async (tx) => {
    const data = requireData<Trip>(await tx.get(tripRef));
    const isSelf = actorUid === targetUid;
    const isOrganizer = actorUid === data.organizerId;

    if (!isSelf && !isOrganizer) {
      throw new AppError('forbidden', 'Chỉ người tổ chức mới có quyền mời thành viên khác ra.');
    }
    if (targetUid === data.organizerId) {
      throw new AppError(
        'validation-failed',
        'Người tổ chức không thể rời chuyến. Hãy dùng chức năng Xoá chuyến.',
      );
    }
    if (!data.memberIds.includes(targetUid)) {
      throw new AppError('not-found', 'Thành viên không thuộc chuyến đi này.');
    }

    const [expensesSnap, tasksSnap, settlementDoc, invitesSnap] = await Promise.all([
      tx.get(tripRef.collection('expenses')),
      tx.get(tripRef.collection('tasks').where('assigneeId', '==', targetUid)),
      tx.get(tripRef.collection('settlements').doc('latest')),
      !isSelf ? tx.get(invitesCol.where('tripId', '==', tripId)) : Promise.resolve(null),
    ]);

    const hasSharedExpense = expensesSnap.docs.some((doc) => {
      const expense = doc.data() as Expense;
      return expense.payerId === targetUid || expense.sharerIds.includes(targetUid);
    });
    if (hasSharedExpense) {
      throw new AppError('validation-failed', 'Còn khoản chi chung, hãy xử lý trước');
    }

    const now = Timestamp.now();
    tx.update(tripRef, {
      memberIds: data.memberIds.filter((id) => id !== targetUid),
      updatedAt: now,
    });
    tx.delete(tripRef.collection('members').doc(targetUid));
    tx.delete(tripRef.collection('payees').doc(targetUid));

    for (const taskDoc of tasksSnap.docs) {
      tx.update(taskDoc.ref, {
        assigneeId: null,
        updatedBy: actorUid,
        updatedAt: now,
      });
    }

    // Khi người tổ chức mời ai ra, thu hồi mọi link mời đang chờ để họ không vào lại bằng link cũ.
    if (invitesSnap) {
      for (const inviteDoc of invitesSnap.docs) {
        if (inviteDoc.get('status') === 'active') {
          tx.update(inviteDoc.ref, { status: 'revoked' });
        }
      }
    }

    if (settlementDoc.exists) {
      tx.update(settlementDoc.ref, { status: 'stale' });
    }
  });
}
