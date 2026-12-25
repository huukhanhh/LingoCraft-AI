import { expect, it } from 'vitest';
import { isSamePlace } from '../src/services/geocoder.js';

const row = (name: string, kind: string, namedetails?: Record<string, string>) => {
  const [category = '', type = ''] = kind.split('/');
  return { osm_type: 'node', osm_id: 1, lat: 16, lon: 108, category, type, name, namedetails };
};
// Phần lớn là câu trả lời thật của Nominatim quanh Đà Nẵng, 25/12/2026
it.each([
  ['Bãi biển Mỹ Khê', 'Bãi biển Mỹ Khê', 'natural/beach'],
  ['Ngũ Hành Sơn', 'Ngũ Hành Sơn', 'natural/wood'],
  ['Bảo tàng Điêu khắc Chăm', 'Bảo tàng Nghệ thuật Điêu khắc Chăm Đà Nẵng', 'tourism/museum'],
  ['Cầu Rồng', 'Cầu Rồng', 'man_made/bridge'],
  ['Phố cổ Hội An', 'Phố cổ Hội An', 'place/quarter'],
  ['Bánh mì Phượng', 'Bánh Mì Phượng', 'amenity/restaurant'],
  ['Nhà hàng Madame Lân', 'Madame Lân', 'amenity/restaurant'],
  ['Khách sạn Mỹ Khê', 'Khách sạn Mỹ Khê', 'tourism/hotel'],
  ['Fansipan', 'Fansipan', 'natural/peak'],
])('TC-PLAN-01-24: "%s" nhận "%s"', (wanted, name, kind) => {
  expect(isSamePlace(wanted, row(name, kind))).toBe(true);
});
it.each([
  ['Biển Mỹ Khê', 'Gió Biển 2', 'tourism/hotel'],
  ['Bà Nà Hills', 'Ba Na Hills Golf Course', 'leisure/golf_course'],
  ['Nhà hàng Trần', 'Tran', 'amenity/restaurant'],
  ['Chợ Hàn', 'Khách sạn Chợ Hàn', 'tourism/hotel'],
  ['Phố cổ Hội An', 'Hội An', 'place/town'],
  ['Chùa Linh Ứng', '', 'amenity/place_of_worship'],
])('TC-PLAN-01-25 (BR-11): "%s" không nhận "%s"', (wanted, name, kind) => {
  expect(isSamePlace(wanted, row(name, kind))).toBe(false);
});
it('TC-PLAN-01-26: nhận tên gọi khác ghi trên OpenStreetMap', () => {
  const place = row('Hoàng thành Huế', 'historic/castle', { alt_name: 'Đại Nội Huế' });
  expect(isSamePlace('Đại Nội Huế', place)).toBe(true);
});
