import { expect, it } from 'vitest';
import { bestMatch } from '../src/services/geocoder.js';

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
  ['Madame Lân', 'Madame Lân', 'amenity/restaurant'],
  ['Mì Quảng Bà Mua', 'Mì Quảng Bà Mua 2', 'amenity/restaurant'],
  ['Bà Nà Hills', 'Sun World Bà Nà Hills', 'tourism/theme_park'],
  ['Cầu Rồng', 'Cầu Rồng', 'highway/primary'],
  ['Chợ Hàn', 'Chợ Hàn Đà Nẵng', 'amenity/marketplace'],
  ['Novotel Danang Premier Han River', 'Novotel Danang Premier Han River', 'tourism/hotel'],
  ['Fansipan', 'Fansipan', 'natural/peak'],
])('TC-PLAN-01-24: "%s" nhận "%s"', (wanted, name, kind) => {
  expect(bestMatch(wanted, [row(name, kind)])).toBeDefined();
});
it.each([
  ['Biển Mỹ Khê', 'Gió Biển 2', 'tourism/hotel'],
  ['Bà Nà Hills', 'Ba Na Hills Golf Course', 'leisure/golf_course'],
  ['Nhà hàng Trần', 'Tran', 'amenity/restaurant'],
  ['Chợ Hàn', 'Khách sạn Chợ Hàn', 'tourism/hotel'],
  ['Chợ Hàn', 'Quà lưu niệm Chợ Hàn', 'shop/gift'],
  ['Cầu Rồng', 'Cà phê Cầu Rồng', 'amenity/cafe'],
  ['Cầu Rồng', 'Cầu Rồng', 'amenity/cafe'],
  ['Cầu Rồng', 'Đường Cầu Rồng', 'highway/residential'],
  ['Chùa Cầu', 'Nhà hàng Chùa Cầu', 'amenity/restaurant'],
  ['Biển Mỹ Khê', 'Nhà hàng Biển Mỹ Khê', 'amenity/restaurant'],
  ['Phố cổ Hội An', 'Cà phê Phố cổ Hội An', 'amenity/cafe'],
  ['Chùa Linh Ứng', 'Trường mầm non Chùa Linh Ứng', 'amenity/kindergarten'],
  ['Biển Mỹ Khê', 'Biển Mỹ Khê', 'tourism/hotel'],
  ['Chợ Hàn', 'Bãi xe Chợ Hàn', 'building/yes'],
  ['Phố cổ Hội An', 'Hội An', 'place/town'],
  ['Chùa Linh Ứng', '', 'amenity/place_of_worship'],
])('TC-PLAN-01-25 (BR-11): "%s" không nhận "%s"', (wanted, name, kind) => {
  expect(bestMatch(wanted, [row(name, kind)])).toBeUndefined();
});
it('TC-PLAN-01-26: nhận tên gọi khác ghi trên OpenStreetMap', () => {
  const place = row('Hoàng thành Huế', 'historic/castle', { alt_name: 'Đại Nội Huế' });
  expect(bestMatch('Đại Nội Huế', [place])).toBe(place);
});
it('TC-PLAN-01-35 (BR-11): xét mọi kết quả, tên trùng hẳn thắng tên dài hơn dù xếp sau', () => {
  const [borrowed, longer, exact] = [
    row('Quà lưu niệm Chợ Hàn', 'shop/gift'),
    row('Chợ Hàn Đà Nẵng', 'tourism/attraction'),
    row('Chợ Hàn', 'amenity/marketplace'),
  ];
  expect(bestMatch('Chợ Hàn', [borrowed, longer, exact])).toBe(exact);
  expect(bestMatch('Chợ Hàn', [borrowed])).toBeUndefined();
});
