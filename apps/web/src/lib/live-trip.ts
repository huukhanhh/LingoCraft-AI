import { collection, doc, onSnapshot, type DocumentData } from 'firebase/firestore';
import { db } from './firestore';

export type LiveList = 'items' | 'tasks' | 'members';
export const LIVE_SOURCES = 4;

/**
 * Nghe thay đổi của một chuyến (ADR-03, chỉ đọc). Tách riêng file để SDK Firestore tải sau,
 * trang chuyến hiện dữ liệu từ API trước. Bỏ dữ liệu trong cache, chỉ báo dữ liệu từ server.
 */
export function watchTrip(
  id: string,
  on: {
    trip: () => void;
    list: (name: LiveList, rows: DocumentData[], changedBy: unknown[]) => void;
    lost: (name: LiveList | 'trip') => void;
  },
) {
  const ref = doc(db, 'trips', id);
  const lists: LiveList[] = ['items', 'tasks', 'members'];
  const stops = [
    onSnapshot(
      ref,
      (snap) => {
        if (!snap.metadata.fromCache) on.trip();
      },
      () => on.lost('trip'),
    ),
    ...lists.map((name) =>
      onSnapshot(
        collection(ref, name),
        (snap) => {
          if (snap.metadata.fromCache) return;
          on.list(
            name,
            snap.docs.map((row) => row.data()),
            snap.docChanges().map((change) => change.doc.get('updatedBy') as unknown),
          );
        },
        () => on.lost(name),
      ),
    ),
  ];
  return () => stops.forEach((stop) => stop());
}
