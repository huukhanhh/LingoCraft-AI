import { readFileSync } from 'node:fs';
import type { PlaceKind, PlacesResponse, SuggestedPlace } from '@trekmate/shared';
import { placeKey } from './gemini.js';

type Row = [id: string, name: string, address: string, lat: number, lng: number];
type Area = { id: string; name: string; aliases: string[]; kinds: Record<PlaceKind, Row[]> };

/**
 * Địa điểm quanh các điểm du lịch, lọc sẵn từ dữ liệu mở Overture Maps (FR-35, DEC-19).
 * Tạo lại bằng `scripts/build-places.py`. Chỉ đọc file khi có người mở màn Tìm địa điểm.
 */
let loaded: Area[] | undefined;
const areas = () =>
  (loaded ??= (
    JSON.parse(readFileSync(new URL('../../data/places.json', import.meta.url), 'utf8')) as {
      areas: Area[];
    }
  ).areas);

const toPlace = ([id, name, address, lat, lng]: Row): SuggestedPlace => ({
  id,
  name,
  address,
  location: { lat, lng },
});

const words = (text: string) =>
  ` ${text
    .normalize('NFC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()} `;
const bare = (text: string) => ` ${placeKey(text.replaceAll(',', ' '))} `;
const joined = (text: string) => ` ${bare(text).replaceAll(' ', '')} `;

/** "Vinh" trùng chữ không dấu của "vịnh", "Vĩnh", nên chỉ nhận khi đứng riêng: "Vinh, Nghệ An". */
const isVinh = (destination: string) =>
  destination
    .split(/[,–\-/&]/)
    .some((part) => /^ (tp |thành phố )?vinh (nghệ an )?$/.test(words(part)));

/**
 * Khu vực được nhắc đầu tiên trong điểm đến: "Đà Nẵng – Hội An" chọn Đà Nẵng. So cả dấu trước,
 * để "Vịnh Hạ Long" không thành thành phố Vinh; không khớp mới bỏ dấu ("Da Nang"),
 * rồi bỏ cả khoảng trắng trong tên ("Danang").
 */
export function areaOf(destination: string): string | null {
  for (const [key, text] of [
    [words, words(destination)],
    [bare, bare(destination)],
    [joined, bare(destination)],
  ] as const) {
    const [best] = areas()
      .flatMap(({ id, name, aliases }) => [name, ...aliases].map((a) => ({ id, key: key(a) })))
      .map((option) => ({ ...option, at: text.indexOf(option.key) }))
      .filter(({ at, key }) => at >= 0 && (key !== ' vinh ' || isVinh(destination)))
      .sort((a, b) => a.at - b.at || b.key.length - a.key.length);
    if (best) return best.id;
  }
  return null;
}

/** Điểm đến chỉ gồm đúng tên một khu vực, không kèm chữ nào khác. */
export function exactArea(destination: string): string | null {
  const text = words(destination);
  return (
    areas().find((a) => [a.name, ...a.aliases].some((name) => words(name) === text))?.id ?? null
  );
}

export function listPlaces(destination: string, kind: PlaceKind, chosen?: string): PlacesResponse {
  const id = areas().some((a) => a.id === chosen) ? chosen! : areaOf(destination);
  return {
    area: id,
    areas: areas().map(({ id, name }) => ({ id, name })),
    places:
      areas()
        .find((a) => a.id === id)
        ?.kinds[kind].map(toPlace) ?? [],
  };
}

export function findPlace(area: string, placeId: string): SuggestedPlace | undefined {
  const kinds = areas().find((a) => a.id === area)?.kinds;
  const row =
    kinds &&
    Object.values(kinds)
      .flat()
      .find(([id]) => id === placeId);
  return row && toPlace(row);
}
