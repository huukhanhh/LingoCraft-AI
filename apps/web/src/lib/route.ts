import type { LatLng, Item } from '@trekmate/shared';
type Point = Item & { location: LatLng };
export function located(row: Item): row is Point {
  return row.verified && !!row.location && !!row.placeId;
}
export function distance(a: LatLng, b: LatLng) {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((a.lat - b.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((a.lng - b.lng) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(Math.min(1, h)));
}
function lengthOf(rows: Point[]) {
  return rows.reduce(
    (sum, point, i) => sum + distance((rows[i - 1] ?? point).location, point.location),
    0,
  );
}
// Đường chim bay. Thử đảo từng đoạn, giữ điểm đầu và vị trí những mục chưa xác minh.
export function suggest(items: Item[]) {
  const points = items.filter(located);
  if (points.length < 3) return;
  const before = lengthOf(points);
  const at = (i: number) => points[i]?.location;
  function edge(i: number, j: number) {
    const a = at(i),
      b = at(j);
    return a && b ? distance(a, b) : 0;
  }
  for (let round = 0; round < points.length; round++) {
    let gain = 0,
      start = 0,
      end = 0;
    for (let i = 1; i < points.length - 1; i++)
      for (let j = i + 1; j < points.length; j++) {
        const saved = edge(i - 1, i) + edge(j, j + 1) - edge(i - 1, j) - edge(i, j + 1);
        if (saved > gain) {
          gain = saved;
          start = i;
          end = j;
        }
      }
    if (gain < 0.001) break;
    points.splice(start, end - start + 1, ...points.slice(start, end + 1).reverse());
  }
  let index = 0;
  const rows = items.map((i) => (located(i) ? (points[index++] ?? i) : i));
  return { before, after: lengthOf(points), rows };
}
