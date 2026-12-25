import { PLACE_KINDS } from '@trekmate/shared';
import { expect, it } from 'vitest';
import { areaOf, exactArea, findPlace, listPlaces } from '../src/services/places.js';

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
    ['TP. Vinh, Nghệ An', 'vinh'],
    ['Vinh - Cửa Lò', 'vinh'],
    ['Vinh Ha Long', 'ha-long'],
    ['Vinh Long', 'vinh-long'],
    ['vinh nha trang', 'nha-trang'],
    ['Vĩnh Phúc', null],
    ['Vinh Hy', 'phan-rang'],
    ['Hanoi', 'ha-noi'],
    ['Nhatrang, Khanh Hoa', 'nha-trang'],
    ['DakLak', 'buon-ma-thuot'],
    ['Lâm Đồng', 'da-lat'],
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

it('TC-PLACE-01-07 (FR-35): nơi nổi tiếng nằm đúng chỗ, không lạc sang khu vực khác', () => {
  for (const [area, name, lat, lng] of [
    ['ha-noi', 'Hồ Gươm', 21.0287, 105.8522],
    ['ha-noi', 'Lăng Bác', 21.0368, 105.8346],
    ['ha-noi', 'Văn Miếu Quốc Tử Giám', 21.0294, 105.8355],
    ['ha-noi', 'Chợ Đồng Xuân', 21.0381, 105.8494],
    ['tp-ho-chi-minh', 'Chợ Bến Thành', 10.7725, 106.698],
    ['tp-ho-chi-minh', 'Nhà thờ Đức Bà', 10.7798, 106.699],
    ['tp-ho-chi-minh', 'Hồ Con Rùa', 10.7827, 106.6959],
    ['da-nang', 'Cầu Rồng', 16.0611, 108.2274],
    ['da-nang', 'Biển Mỹ Khê', 16.062, 108.247],
    ['ba-na', 'Bà Nà Hills', 15.9977, 107.9886],
    ['hoi-an', 'Chùa Cầu', 15.8771, 108.326],
    ['hue', 'Chùa Thiên Mụ', 16.4537, 107.5447],
    ['hue', 'Lăng Khải Định', 16.399, 107.5905],
    ['da-lat', 'Hồ Xuân Hương', 11.9416, 108.443],
    ['da-lat', 'Thác Datanla', 11.902, 108.45],
    ['nha-trang', 'Tháp Bà Ponagar', 12.2654, 109.1955],
    ['phu-quoc', 'Dinh Cậu', 10.2171, 103.9563],
    ['vung-tau', 'Bãi Sau', 10.335, 107.093],
    ['ninh-binh', 'Tràng An', 20.2506, 105.9],
    ['ninh-binh', 'Chùa Bái Đính', 20.277, 105.864],
    ['can-tho', 'Bến Ninh Kiều', 10.0337, 105.788],
  ] as const) {
    const place = listPlaces('', 'sight', area).places.find((p) => p.name === name);
    expect(place, name).toBeDefined();
    const { location } = place!;
    expect(Math.hypot(location.lat - lat, location.lng - lng) * 111, name).toBeLessThan(2.6);
  }
  for (const [area, name] of [
    ['ha-noi', 'Tràng An'],
    ['tp-ho-chi-minh', 'Mũi Né'],
    ['tp-ho-chi-minh', 'Hồ Xuân Hương'],
    ['da-nang', 'Bà Nà Hills'],
    ['can-tho', 'Lăng Bác'],
  ] as const)
    expect(listPlaces('', 'sight', area).places.map((p) => p.name)).not.toContain(name);
});

it('TC-PLAN-01-42 (DEC-22): chỉ nhận điểm đến đúng tên khu vực để dùng chung lịch mẫu', () => {
  expect(exactArea('huế')).toBe('hue');
  expect(exactArea(' Sài Gòn ')).toBe('tp-ho-chi-minh');
  for (const other of ['Nhà cô Lan, Huế', 'Đà Nẵng – Hội An', 'Bangkok', ''])
    expect(exactArea(other), other).toBeNull();
});
