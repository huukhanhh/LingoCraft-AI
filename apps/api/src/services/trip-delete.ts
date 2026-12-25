import type { Firestore } from 'firebase-admin/firestore';

const BATCH_SIZE = 400;

/** DEC-23. Thu hồi quyền trước khi dọn dữ liệu, chỉ đọc mã document từng đợt. */
export async function deleteTrip(db: Firestore, tripId: string): Promise<void> {
  const trip = db.collection('trips').doc(tripId);
  const related = (name: 'invites' | 'aiRequests') =>
    db.collection(name).where('tripId', '==', tripId).select().limit(BATCH_SIZE);

  // Các thao tác tạo lời mời đọc chuyến trong transaction. Sau khi xoá chuyến
  // không thể phát sinh lời mời mới, kể cả khi request đã qua middleware.
  await trip.delete();
  async function clear(name: 'invites' | 'aiRequests') {
    const query = related(name);
    for (;;) {
      const page = await query.get();
      if (page.empty) return;
      const batch = db.batch();
      for (const doc of page.docs) batch.delete(doc.ref);
      await batch.commit();
      if (page.size < BATCH_SIZE) return;
    }
  }
  await clear('invites');
  await db.recursiveDelete(trip);
  await clear('aiRequests');
}
