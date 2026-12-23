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
export const place = () =>
  Response.json({ places: [{ id: 'test', location: { latitude: 16.4, longitude: 107.6 } }] });
