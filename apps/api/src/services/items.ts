import { Timestamp, type DocumentReference } from 'firebase-admin/firestore';
import {
  dayCount,
  needsLocation,
  type Trip,
  type Item,
  type itemSchema,
  type LocateResponse,
  type AddPlaceInput,
} from '@trekmate/shared';
import type { z } from 'zod';
import { AppError } from '../lib/app-error.js';
import type { RouteContext } from '../routes/index.js';
import { locate, type GeocodeCall } from './geocoder.js';
import { findPlace } from './places.js';
import { requireData, invalid } from './trips.js';

type Edit =
  | { action: 'order'; day: number; ids: string[] }
  | { action: 'delete'; id: string }
  | {
      action: 'save';
      id?: string;
      input: Partial<z.infer<typeof itemSchema>>;
      /** Vị trí server đã biết chắc, ví dụ chọn từ danh sách địa điểm (FR-35). */
      place?: Required<Pick<Item, 'placeId' | 'location'>>;
    };
export async function editItems(trip: DocumentReference, edit: Edit) {
  const items = trip.collection('items');
  return trip.firestore.runTransaction(async (tx) => {
    const data = requireData<Trip>(await tx.get(trip));
    const now = Timestamp.now();
    const count = dayCount(data);
    const checkDay = (day: number) => {
      if (!Number.isInteger(day) || day < 1 || day > count)
        invalid('day', 'Ngày không thuộc chuyến đi.');
    };
    if (edit.action === 'order') {
      checkDay(edit.day);
      const existing = await tx.get(items.where('day', '==', edit.day));
      const ids = new Set(edit.ids);
      if (
        ids.size !== edit.ids.length ||
        existing.size !== ids.size ||
        existing.docs.some((d) => !ids.has(d.id))
      )
        invalid('itemIds', 'Danh sách đã thay đổi, vui lòng thử lại.');
      edit.ids.forEach((id, order) => tx.update(items.doc(id), { order, updatedAt: now }));
    } else {
      const ref = edit.id ? items.doc(edit.id) : items.doc();
      const previous = edit.id ? await tx.get(ref) : undefined;
      const old = previous ? requireData<Item>(previous) : undefined;
      if (edit.action === 'delete') tx.delete(ref);
      else {
        const day = edit.input.day ?? old?.day;
        if (!day) return invalid('day', 'Chọn ngày.');
        checkDay(day);
        const sameDay = await tx.get(items.where('day', '==', day));
        const others = sameDay.docs
          .filter((d) => d.id !== ref.id)
          .sort((a, b) => a.get('order') - b.get('order'));
        if (others.length >= 200) invalid('day', 'Ngày này đã có 200 hoạt động.');
        const start = edit.input.startTime === undefined ? old?.startTime : edit.input.startTime;
        const reposition = !old || old.day !== day || old.startTime !== start;
        const before = others.findIndex(
          (d) => (d.get('startTime') ?? '99:99') > (start ?? '99:99'),
        );
        const order = reposition ? (before < 0 ? others.length : before) : old.order;
        if (reposition)
          others.forEach((d, i) => {
            const pos = i < order ? i : i + 1;
            if (d.get('order') !== pos) tx.update(d.ref, { order: pos });
          });
        const changedPlace =
          edit.input.placeName !== undefined && old?.placeName !== edit.input.placeName;
        const saved = {
          ...old,
          ...edit.input,
          id: ref.id,
          day,
          order,
          createdAt: previous?.get('createdAt') ?? now,
          updatedAt: now,
          verified: old?.verified ?? false,
          source: old?.source ?? 'manual',
          ...(edit.place && { ...edit.place, verified: true }),
        };
        if (changedPlace && !edit.place) {
          delete saved.location;
          delete saved.placeId;
          delete saved.placeChecked;
          saved.verified = false;
        }
        tx.set(ref, saved);
      }
    }
    tx.update(trip, { itineraryUpdatedAt: now });
  });
}

export const geocoding = ({ env, deps, logger }: RouteContext, trip: DocumentReference) => ({
  db: trip.firestore,
  env,
  send: deps.fetch ?? fetch,
  onCall: (call: GeocodeCall) =>
    logger.log(
      call.status === 'matched' || call.status === 'not-found' ? 'info' : 'warn',
      'geocode',
      { tripId: trip.id, ...call },
    ),
});
/** Thêm một nơi trong danh sách gợi ý vào lịch (FR-35). */
export async function addPlace(trip: DocumentReference, { area, placeId, day }: AddPlaceInput) {
  const place = findPlace(area, placeId);
  if (!place) throw new AppError('not-found', 'Địa điểm không còn trong danh sách. Hãy tải lại.');
  await editItems(trip, {
    action: 'save',
    input: { day, title: place.name, placeName: place.name },
    place: { placeId: 'ov-' + place.id, location: place.location },
  });
}
/** Tìm vị trí cho hoạt động AI đã áp dụng mà chưa có, mỗi lần gọi một phần (DEC-15). */
export async function locateItems(
  ctx: RouteContext,
  trip: DocumentReference,
): Promise<LocateResponse> {
  const { destination } = requireData<Trip>(await trip.get());
  const found = await trip.collection('items').where('source', '==', 'ai').get();
  const waiting = found.docs
    .map((doc) => ({ ref: doc.ref, row: doc.data() as Item }))
    .filter(({ row }) => needsLocation(row));
  await locate(
    waiting.map(({ row }) => row),
    destination,
    geocoding(ctx, trip),
  );
  await Promise.all(
    waiting
      .filter(({ row }) => row.placeChecked)
      .map(({ ref, row }) =>
        // Trong lúc tìm, người dùng có thể đã sửa địa điểm hoặc xoá hoạt động.
        trip.firestore.runTransaction(async (tx) => {
          const now = await tx.get(ref);
          if (now.get('placeName') !== row.placeName) return;
          const { verified, placeChecked, placeId, location } = row;
          tx.update(ref, { verified, placeChecked, ...(location ? { placeId, location } : {}) });
        }),
      ),
  );
  return { pending: waiting.filter(({ row }) => needsLocation(row)).length };
}
