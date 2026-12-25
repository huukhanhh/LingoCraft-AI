import { PLACE_KINDS } from '@trekmate/shared';
import { expect, it } from 'vitest';
import { areaOf, findPlace, listPlaces } from '../src/services/places.js';

it('TC-PLACE-01-01 (FR-35): nhận ra khu vực từ điểm đến người dùng gõ', () => {
  for (const [destination, area] of [
    ['Đà Nẵng', 'da-nang'],
    ['da nang', 'da-nang'],
    ['Đà Nẵng – Hội An', 'da-nang'],
    ['Hội An, Quảng Nam', 'hoi-an'],
    ['TP.HCM', 'tp-ho-chi-minh'],
    ['Thành phố Hồ Chí Minh', 'tp-ho-chi-minh'],
    ['Sài Gòn', 'tp-ho-chi-minh'],
    ['Vịnh Hạ Long', 'ha-long'],
    ['Vĩnh Long', 'vinh-long'],
    ['Vinh', 'vinh'],
    ['Mũi Né', 'phan-thiet'],
    ['SaPa', 'sa-pa'],
    ['Bangkok', null],
    ['', null],
  ] as const)
    expect(areaOf(destination), destination).toBe(area);
});

it('TC-PLACE-01-02 (FR-35): dữ liệu đủ khu vực, toạ độ trong Việt Nam, mã không trùng', () => {
  const { areas } = listPlaces('Huế', 'sight');
  expect(areas.length).toBeGreaterThan(70);
  expect(new Set(areas.map((a) => a.id)).size).toBe(areas.length);
  for (const { id } of areas) {
    const all = PLACE_KINDS.flatMap((kind) => listPlaces('', kind, id).places);
    expect(all.length, id).toBeGreaterThan(3);
    expect(new Set(all.map((p) => p.id)).size, id).toBe(all.length);
    for (const { name, location } of all) {
      expect(name.length).toBeLessThanOrEqual(60);
      expect(location.lat).toBeGreaterThan(8);
      expect(location.lat).toBeLessThan(23.6);
      expect(location.lng).toBeGreaterThan(102);
      expect(location.lng).toBeLessThan(110);
    }
  }
});

it('TC-PLACE-01-03 (FR-35): lọc theo loại; khu vực chọn tay thắng điểm đến; không biết thì trả rỗng', () => {
  const sights = listPlaces('Huế', 'sight');
  expect(sights.area).toBe('hue');
  expect(sights.places.map((p) => p.name)).toContain('Chùa Thiên Mụ');
  expect(listPlaces('Huế', 'food').places).not.toContainEqual(sights.places[0]);
  expect(listPlaces('Huế', 'sight', 'da-lat').area).toBe('da-lat');
  expect(listPlaces('Huế', 'sight', 'khong-co').area).toBe('hue');
  expect(listPlaces('Bangkok', 'sight')).toMatchObject({ area: null, places: [] });
  expect(findPlace('hue', sights.places[0]!.id)).toEqual(sights.places[0]);
  expect(findPlace('hue', 'khong-co')).toBeUndefined();
});
