export const valid = {
  days: Array.from({ length: 4 }, (_, i) => ({
    day: i + 1,
    activities: [8, 10].map((hour) => ({
      startTime: String(hour).padStart(2, '0') + ':00',
      placeName: 'Điểm ' + i + '-' + hour,
      title: 'Tham quan',
      estimatedCostPerPerson: 20000,
    })),
  })),
};
export const reply = (data: unknown) =>
  Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify(data) }] } }] });
/** Nominatim giả: tìm thấy đúng tên được hỏi, trừ khi truyền `rows`. */
export const place = (url: unknown, rows?: object[]) => {
  const name = new URL(String(url)).searchParams.get('q');
  return Response.json(
    rows ?? [
      {
        osm_type: 'node',
        osm_id: [...name!].reduce((sum, c) => sum * 31 + c.charCodeAt(0), 7) % 1e9,
        category: 'tourism',
        type: 'attraction',
        name,
        lat: '16.4',
        lon: '107.6',
      },
    ],
  );
};
export const isGeocode = (url: unknown) => String(url).includes('nominatim');
