import { z } from 'zod';

/** Loại địa điểm chọn được khi tìm quanh điểm đến (FR-35, DEC-19). */
export const PLACE_KINDS = ['sight', 'food', 'cafe', 'stay'] as const;
export const placeKindSchema = z.enum(PLACE_KINDS, { error: 'Chọn loại địa điểm.' });
export type PlaceKind = z.infer<typeof placeKindSchema>;

export interface SuggestedPlace {
  id: string;
  name: string;
  /** Số nhà, tên đường; rỗng khi dữ liệu không có. */
  address: string;
  location: { lat: number; lng: number };
}

export const placeQuerySchema = z.object({
  kind: placeKindSchema,
  /** Bỏ trống thì lấy theo điểm đến của chuyến. */
  area: z.string().max(40).optional(),
});
export interface PlacesResponse {
  /** `null` khi điểm đến của chuyến chưa có trong danh sách khu vực. */
  area: string | null;
  areas: { id: string; name: string }[];
  places: SuggestedPlace[];
}

/** Thêm một địa điểm vào lịch. Server lấy tên và toạ độ từ dữ liệu của mình (BR-11). */
export const addPlaceSchema = z.object({
  area: z.string().min(1).max(40),
  placeId: z.string().min(1).max(60),
  day: z.int('Chọn ngày trong chuyến đi.').positive('Chọn ngày trong chuyến đi.'),
});
export type AddPlaceInput = z.infer<typeof addPlaceSchema>;
