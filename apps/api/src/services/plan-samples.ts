import { Timestamp, type Firestore } from 'firebase-admin/firestore';
import type { Activity, PlanInput, Preferences, SamplePlan } from '@trekmate/shared';
import { exactArea } from './places.js';
import { hash } from './trips.js';

/**
 * Lịch mẫu dùng chung giữa các chuyến cùng điểm đến và số ngày, để đỡ gọi Gemini (F-S2-04, DEC-22).
 * Chỉ giữ lịch tạo từ lựa chọn có sẵn: có ghi chú, ngân sách hay điểm đến tự đặt thì không lưu,
 * vì nội dung có thể mang thông tin riêng của người tạo.
 */
interface StoredSample extends Preferences {
  id: string;
  /** Khu vực và số ngày, để tìm bằng một điều kiện. */
  group: string;
  /** Chi phí ở đây tính cho một người. */
  rows: Activity[];
  createdAt: Timestamp;
}
const KEEP_MS = 90 * 86_400_000;
const SHOWN = 6;
const collection = (db: Firestore) => db.collection('planSamples');

type Target = Pick<PlanInput, 'destination' | 'days'>;
const groupOf = ({ destination, days }: Target) => {
  const area = exactArea(destination);
  return area && `${area}|${days}`;
};
const priced = (rows: Activity[], change: (cost: number) => number) =>
  rows.map((row) =>
    row.estimatedCost == null ? row : { ...row, estimatedCost: change(row.estimatedCost) },
  );

export async function saveSample(db: Firestore, input: PlanInput, preview: Activity[]) {
  const group = groupOf(input);
  if (!group || input.note || input.budgetPerPerson) return;
  const interests = [...input.interests].sort();
  const id = hash(JSON.stringify([group, input.pace, interests]));
  await collection(db)
    .doc(id)
    .set({
      id,
      group,
      pace: input.pace,
      interests,
      rows: priced(preview, (cost) => Math.round(cost / input.travelerCount)),
      createdAt: Timestamp.now(),
    } satisfies StoredSample);
}

const usable = (sample: StoredSample | undefined, group: string | null) =>
  !!sample && sample.group === group && Date.now() - sample.createdAt.toMillis() < KEEP_MS;

/** Lịch mẫu hợp với chuyến, mới nhất trước. */
export async function listSamples(db: Firestore, target: Target): Promise<SamplePlan[]> {
  const group = groupOf(target);
  if (!group) return [];
  const found = await collection(db).where('group', '==', group).get();
  return found.docs
    .map((doc) => doc.data() as StoredSample)
    .filter((sample) => usable(sample, group))
    .sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis())
    .slice(0, SHOWN)
    .map(({ id, pace, interests, rows }) => ({ id, pace, interests, activities: rows.length }));
}

export async function readSample(db: Firestore, id: string, target: Target, people: number) {
  const sample = (await collection(db).doc(id).get()).data() as StoredSample | undefined;
  if (!sample || !usable(sample, groupOf(target))) return;
  const { pace, interests, rows, createdAt } = sample;
  return {
    options: { pace, interests },
    preview: priced(rows, (cost) => cost * people),
    /** Lịch mẫu được thay bằng bản mới thì tính là lịch khác. */
    version: `${id}|${createdAt.toMillis()}`,
  };
}
