import { Timestamp, type DocumentReference } from 'firebase-admin/firestore';
import {
  allocate,
  expenseSchema,
  settle,
  type Budget,
  type Expense,
  type ExpenseInput,
  type Trip,
  type Payee,
  type Settlement,
} from '@trekmate/shared';
import { AppError } from '../lib/app-error.js';
import { hash, requireData, invalid } from './trips.js';

export function budgetService(trip: DocumentReference, uid: string) {
  const db = trip.firestore;
  const expenses = trip.collection('expenses');
  const latest = trip.collection('settlements').doc('latest');
  const payees = trip.collection('payees');
  return {
    async configure(input: Budget) {
      if (Object.values(input.ratios).reduce((n, x) => n + x, 0) !== 100)
        throw new AppError('budget-ratio-invalid', 'Tổng tỷ lệ phải bằng 100%.');
      const batch = db.batch();
      batch.set(trip.collection('budget').doc('main'), {
        ...input,
        allocations: allocate(input),
        updatedAt: Timestamp.now(),
      });
      batch.update(trip, { updatedAt: Timestamp.now() });
      await batch.commit();
    },
    async expense(id: string | undefined, input: Partial<ExpenseInput> | null, key?: string) {
      const ref = id
        ? expenses.doc(id)
        : key
          ? expenses.doc(hash(JSON.stringify([uid, key])))
          : expenses.doc();
      await db.runTransaction(async (tx) => {
        const data = requireData<Trip>(await tx.get(trip));
        const prev = await tx.get(ref);
        if (!id && prev.exists) return;
        const old = id ? requireData<Expense>(prev) : undefined;
        if (old && old.createdBy !== uid && data.organizerId !== uid)
          throw new AppError('forbidden', 'Bạn không thể sửa khoản chi này.');
        const last = await tx.get(latest);
        const now = Timestamp.now();
        if (input) {
          const parsed = expenseSchema.safeParse({ ...old, ...input });
          if (!parsed.success) return invalid('amount', 'Kiểm tra thông tin khoản chi.');
          const { payerId, sharerIds } = parsed.data;
          if ([payerId, ...sharerIds].some((u) => !data.memberIds.includes(u)))
            invalid('sharerIds', 'Chỉ chọn thành viên của chuyến.');
          tx.set(ref, {
            ...parsed.data,
            id: ref.id,
            createdBy: old?.createdBy ?? uid,
            createdAt: prev.get('createdAt') ?? now,
            updatedAt: now,
          });
        } else tx.delete(ref);
        if (last.exists) tx.update(latest, { status: 'stale' });
        tx.update(trip, { updatedAt: now });
      });
      return { id: ref.id };
    },
    async compute() {
      await db.runTransaction(async (tx) => {
        const data = requireData<Trip>(await tx.get(trip));
        const rows = (await tx.get(expenses)).docs.map((d) => d.data() as Expense);
        const computedAt = Timestamp.now();
        tx.set(latest, { ...settle(data.memberIds, rows), status: 'valid', computedAt });
        tx.update(trip, { updatedAt: computedAt });
      });
    },
    async bank(input: Payee) {
      await db.runTransaction(async (tx) => {
        const data = requireData<Trip>(await tx.get(trip));
        if (!data.memberIds.includes(uid))
          throw new AppError('not-trip-member', 'Bạn không có quyền xem chuyến đi này.');
        tx.set(payees.doc(uid), { ...input, updatedAt: Timestamp.now() });
      });
    },
    async transfer(index: number, version: unknown) {
      return db.runTransaction(async (tx) => {
        const result = await tx.get(latest);
        if (
          !result.exists ||
          result.get('status') !== 'valid' ||
          result.get('computedAt').toDate().toISOString() !== version
        )
          throw new AppError('settlement-stale', 'Hãy tính lại quyết toán.');
        const row = (result.get('transfers') as Settlement['transfers'])[index];
        if (!row) throw new AppError('not-found', 'Không tìm thấy khoản chuyển.');
        const current = requireData<Trip>(await tx.get(trip));
        if (![row.fromUid, row.toUid, current.organizerId].includes(uid))
          throw new AppError('forbidden', 'Bạn không liên quan đến khoản chuyển này.');
        const payee = (await tx.get(payees.doc(row.toUid))).data();
        return { payee: payee ?? null, amount: row.amount };
      });
    },
  };
}
