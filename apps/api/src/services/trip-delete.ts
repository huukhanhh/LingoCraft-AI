import { FieldValue, type Firestore } from 'firebase-admin/firestore';

const BATCH_SIZE = 400;

/** DEC-23. Thu hồi quyền trước khi dọn dữ liệu, chỉ đọc mã document từng đợt. */
export async function deleteTrip(
  db: Firestore,
  tripId: string,
  organizerId: string,
): Promise<void> {
  const trip = db.collection('trips').doc(tripId);
  const related = (name: 'invites' | 'aiRequests') =>
    db.collection(name).where('tripId', '==', tripId).select().limit(BATCH_SIZE);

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
  async function cleanUp() {
    await clear('invites');
    await clear('aiRequests');
    for (const collection of await trip.listCollections()) await db.recursiveDelete(collection);
  }

  // Giữ quyền cho Organizer để có thể thử lại nếu dọn dữ liệu thất bại.
  await trip.update({ memberIds: [organizerId], shareCode: FieldValue.delete(), deleting: true });
  await cleanUp();
  await trip.delete();
  // Một transaction có thể vừa ghi sau khi collection tương ứng đã được dọn.
  await cleanUp();
}
