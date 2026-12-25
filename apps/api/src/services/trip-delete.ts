import type { DocumentReference, Firestore } from 'firebase-admin/firestore';

const BATCH_SIZE = 400;

async function deleteRefs(db: Firestore, refs: DocumentReference[]): Promise<void> {
  for (let i = 0; i < refs.length; i += BATCH_SIZE) {
    const batch = db.batch();
    for (const ref of refs.slice(i, i + BATCH_SIZE)) batch.delete(ref);
    await batch.commit();
  }
}

/**
 * Xoá hoàn toàn một chuyến đi (DEC-23, db-schema.md §7).
 * Xoá document chuyến và các lời mời trước để mọi thành viên, link mời và link chia sẻ
 * mất hiệu lực ngay, sau đó dọn toàn bộ collection con và aiRequests của chuyến.
 */
export async function deleteTrip(db: Firestore, tripId: string): Promise<void> {
  const tripRef = db.collection('trips').doc(tripId);
  const inviteSnap = await db.collection('invites').where('tripId', '==', tripId).get();

  await deleteRefs(db, [tripRef, ...inviteSnap.docs.map((doc) => doc.ref)]);

  await db.recursiveDelete(tripRef);

  const aiSnap = await db.collection('aiRequests').where('tripId', '==', tripId).get();
  if (!aiSnap.empty) {
    await deleteRefs(
      db,
      aiSnap.docs.map((doc) => doc.ref),
    );
  }
}
