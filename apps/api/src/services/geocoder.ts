import { Timestamp, type Firestore } from 'firebase-admin/firestore';
import { needsLocation, type Activity } from '@trekmate/shared';
import { z } from 'zod';
import type { Env } from '../config/env.js';
import { placeKey } from './gemini.js';
import { hash } from './trips.js';

/**
 * Tìm vị trí địa điểm bằng Nominatim của OpenStreetMap (DEC-15).
 * Quy định bắt buộc: https://operations.osmfoundation.org/policies/nominatim/
 * tối đa 1 lượt mỗi giây cho cả ứng dụng, có User-Agent riêng, lưu lại kết quả, ghi nguồn.
 */
const USER_AGENT = 'TrekMate/0.1';
const SPACING_MS = 1_200;
/** Lượt được đặt trước chừng này, đủ để ghi xong vào Firestore trước giờ gọi. */
const LEAD_MS = 200;
/** Gọi trễ tối đa chừng này. Hai lượt vì vậy cách nhau ít nhất 1,1 giây, còn dư cho đồng hồ lệch. */
const LATE_MS = 100;
/** Mỗi yêu cầu tra trong khoảng này rồi trả lời; web gọi tiếp khi còn địa điểm. */
const BUDGET_MS = 8_000;
const REQUEST_MS = 5_000;
/** Bị từ chối (403, 429) thì cả ứng dụng nghỉ chừng này. */
const PAUSE_MS = 10 * 60_000;
/** Bản đồ OpenStreetMap thay đổi, nên nơi chưa có sẽ được hỏi lại sau một tháng. */
const DAY_MS = 86_400_000;
const KEEP_MS = { found: 180 * DAY_MS, missing: 30 * DAY_MS };
/** Tìm quanh điểm đến khoảng 65 km, để không nhận nhầm nơi trùng tên ở tỉnh khác. */
const AROUND_DEG = 0.6;

const answer = z.array(
  z.object({
    osm_type: z.string().min(1),
    osm_id: z.number(),
    category: z.string(),
    type: z.string(),
    name: z.string().nullish(),
    namedetails: z.record(z.string(), z.string()).nullish(),
    lat: z.coerce.number().min(-90).max(90),
    lon: z.coerce.number().min(-180).max(180),
  }),
);
type Candidate = z.infer<typeof answer>[number];
const idOf = (row: Candidate) => `osm-${row.osm_type}-${row.osm_id}`;
type Place = { placeId: string; location: { lat: number; lng: number } };
type Stored = { place: Place | null; checkedAt: Timestamp };

/** Kết quả một lần gọi (NFR-12). Không kèm tên địa điểm. */
export type GeocodeCall = {
  durationMs: number;
  status: 'matched' | 'not-found' | 'failed' | 'timeout';
  httpStatus?: number;
};
type Context = {
  db: Firestore;
  env: Env;
  send: typeof fetch;
  onCall: (call: GeocodeCall) => void;
};
/** Hết thời gian hoặc dịch vụ lỗi: dừng, để dành các địa điểm còn lại cho lần sau. */
class Stop extends Error {}

export async function locate(rows: Activity[], destination: string, ctx: Context) {
  const { db, env, send, onCall } = ctx;
  const until = Date.now() + BUDGET_MS;
  const gate = db.doc('system/geocoder');

  /** Giữ lượt gọi kế tiếp trong Firestore, vì mỗi máy chủ Vercel không biết máy khác đang gọi. */
  async function takeTurn(): Promise<void> {
    const at = await db.runTransaction(async (tx) => {
      const turn = Math.max(Date.now() + LEAD_MS, Number((await tx.get(gate)).get('nextAt') ?? 0));
      if (turn > until) return;
      tx.set(gate, { nextAt: turn + SPACING_MS });
      return turn;
    });
    if (!at) throw new Stop();
    await new Promise((resolve) => setTimeout(resolve, at - Date.now()));
    // Ghi lượt quá chậm: gọi lúc này sẽ sát lượt kế tiếp của máy khác, nên xin lượt mới.
    if (Date.now() - at > LATE_MS) return takeTurn();
  }

  async function search(
    query: string,
    choose: (rows: Candidate[]) => Candidate | undefined,
    near?: Place,
  ): Promise<Place | null> {
    const started = Date.now();
    const signal = AbortSignal.timeout(REQUEST_MS);
    const params = new URLSearchParams({
      q: query,
      format: 'jsonv2',
      limit: '5',
      namedetails: '1',
      countrycodes: 'vn',
      'accept-language': 'vi',
    });
    if (near) {
      const { lat, lng } = near.location;
      const box = [lng - AROUND_DEG, lat + AROUND_DEG, lng + AROUND_DEG, lat - AROUND_DEG];
      params.set('viewbox', box.map((n) => n.toFixed(4)).join(','));
      params.set('bounded', '1');
    }
    let status: GeocodeCall['status'] = 'failed';
    let httpStatus: number | undefined;
    try {
      const res = await send(env.NOMINATIM_URL + '/search?' + params, {
        signal,
        headers: { 'User-Agent': USER_AGENT },
      });
      httpStatus = res.status;
      if (res.status === 403 || res.status === 429)
        await gate.set({ nextAt: Date.now() + PAUSE_MS });
      if (!res.ok) throw new Stop();
      const row = choose(answer.parse(await res.json()));
      status = row ? 'matched' : 'not-found';
      return row
        ? {
            placeId: idOf(row),
            location: { lat: row.lat, lng: row.lon },
          }
        : null;
    } catch {
      if (signal.aborted) status = 'timeout';
      throw new Stop();
    } finally {
      onCall({ durationMs: Date.now() - started, status, httpStatus });
    }
  }

  /** Hỏi kho đã lưu trước, chưa có mới gọi Nominatim. */
  async function find(name: string, near?: { destination: string; place: Place | null }) {
    const key = JSON.stringify([name.toLowerCase(), near?.destination.toLowerCase() ?? null]);
    const ref = db.collection('geocodes').doc(hash(key));
    const saved = async () => {
      const old = (await ref.get()).data() as Stored | undefined;
      const keep = KEEP_MS[old?.place ? 'found' : 'missing'];
      return old && Date.now() - old.checkedAt.toMillis() < keep ? old : undefined;
    };
    const old = await saved();
    if (old) return old.place;
    await takeTurn();
    // Trong lúc chờ lượt, yêu cầu khác có thể vừa hỏi xong đúng nơi này.
    const just = await saved();
    if (just) return just.place;
    let place: Place | null = null;
    if (!near) place = await search(name, (rows) => rows[0]);
    else
      for (const query of [name, otherName(name)]) {
        if (place || !query) break;
        if (query !== name) await takeTurn();
        // Tên quá chung thì ra chính thành phố: đó không phải vị trí của địa điểm.
        const choose = (rows: Candidate[]) =>
          bestMatch(
            query,
            rows.filter((row) => idOf(row) !== near.place?.placeId),
          );
        place = near.place
          ? await search(query, choose, near.place)
          : await search(query + ', ' + near.destination, choose);
      }
    await ref.set({ place, checkedAt: Timestamp.now() } satisfies Stored);
    return place;
  }

  try {
    let center: Place | null | undefined;
    for (const row of rows.filter(needsLocation)) {
      if (center === undefined) center = await find(destination);
      const place = await find(searchName(row.placeName!), { destination, place: center });
      row.placeChecked = true;
      if (place) Object.assign(row, place, { verified: true });
    }
  } catch (e) {
    if (!(e instanceof Stop)) throw e;
  }
}

/** Bỏ địa chỉ sau dấu phẩy và phần trong ngoặc: Nominatim đòi khớp mọi từ. */
const searchName = (name: string) =>
  (name.split(',')[0] ?? '')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim() || name;

/** Cách gọi khác để hỏi thêm một lần: OpenStreetMap ghi "Bãi biển Mỹ Khê", "Ngũ Hành Sơn". */
function otherName(name: string) {
  const other = name
    .replace(/^biển\s/i, 'Bãi biển ')
    .replace(
      /^(khu du lịch( sinh thái)?|(khu |quần thể )?(di tích( lịch sử)?|danh thắng)|danh lam thắng cảnh)\s/i,
      '',
    );
  return other === name ? undefined : other;
}

/** Từ chỉ loại ở đầu tên, OpenStreetMap thường không ghi. */
const prefix = /^(nha hang|quan an|quan|tiem|am thuc|khu du lich) /;
/** Có chữ nào trong danh sách, tính cả dấu: "phở" khác "phố", "chợ" khác "chỗ". */
const mentions = (words: string) => new RegExp(`(?<!\\p{L})(${words})(?!\\p{L})`, 'iu');
/** Tên mở đầu như vậy là nơi tham quan, không phải quán hay cửa hàng lấy theo tên đó. */
const landmark =
  /^(chợ|cầu|chùa|biển|bãi|bảo tàng|lăng|đền|đình|miếu|núi|đồi|đảo|bán đảo|hồ|sông|suối|thác|hang|động|vịnh|đèo|tháp|nhà thờ|phố|làng|công viên|quảng trường)(?!\p{L})/iu;
/** Nơi kinh doanh, đường sá hay mượn tên nơi nổi tiếng gần đó. `word` là chữ cho biết đúng là tìm loại này. */
const kinds: { type: RegExp; word: RegExp; exact: 'ok' | 'unless-landmark' | 'never' }[] = [
  {
    type: /^tourism (hotel|hostel|guest_house|motel|apartment|chalet)$/,
    word: mentions('khách sạn|hotel|resort|hostel|homestay|villa|nhà nghỉ'),
    exact: 'unless-landmark',
  },
  { type: /^leisure golf_course$/, word: mentions('golf'), exact: 'never' },
  { type: /^(office|building apartments) ?/, word: mentions('công ty'), exact: 'never' },
  {
    type: /^(shop .*|amenity (restaurant|cafe|fast_food|food_court|bar|pub|biergarten|ice_cream))$/,
    word: mentions(
      'nhà hàng|quán|tiệm|cơm|phở|bún|mì|bánh|chè|lẩu|kem|hải sản|ẩm thực|trà sữa|cà phê|cafe|café|coffee|bar|pub|bistro|restaurant|siêu thị|cửa hàng|shop',
    ),
    exact: 'unless-landmark',
  },
  // Cây cầu trên OpenStreetMap thường là một đoạn đường mang đúng tên cầu.
  { type: /^highway /, word: mentions('đường|phố|hẻm|ngõ|hầm|đèo'), exact: 'ok' },
];
/** Loại nơi tham quan: tên dài hơn tên cần tìm vẫn thường là cùng một nơi. */
const sight =
  /^(tourism|historic|natural|leisure|waterway|man_made|amenity (place_of_worship|marketplace|theatre|arts_centre)|place (island|islet|square|quarter)) ?/;

/**
 * Nominatim vẫn trả lời khi chỉ khớp một phần: hỏi "Biển Mỹ Khê" ra khách sạn "Gió Biển 2",
 * hỏi "Cầu Rồng" ra "Cà phê Cầu Rồng". Trả 2 khi trùng hẳn tên, 1 khi tên dài hơn nhưng khớp đủ,
 * 0 khi không chắc: thà để "Chưa có vị trí" (BR-11).
 */
function matchLevel(query: string, row: Candidate): 0 | 1 | 2 {
  const wanted = placeKey(query);
  const names = [row.name ?? '', ...Object.values(row.namedetails ?? {})].map(placeKey);
  const type = row.category + ' ' + row.type;
  const kind = kinds.find((k) => k.type.test(type));
  const named = !!kind?.word.test(query);
  if (names.includes(wanted)) {
    const allowed =
      !kind ||
      named ||
      kind.exact === 'ok' ||
      (kind.exact === 'unless-landmark' && !landmark.test(query));
    return allowed ? 2 : 0;
  }
  if (kind ? !named : !sight.test(type)) return 0;
  const words = new Set(wanted.split(' '));
  const core = wanted.replace(prefix, '').split(' ');
  const contained = names.some((name) => {
    const has = new Set(name.split(' '));
    // Chung đúng một chữ, như "Nhà hàng Trần" và "Tran", thì chưa đủ để nói là cùng một nơi.
    const shared = [...words].filter((word) => has.has(word)).length;
    return shared >= 2 && core.every((word) => has.has(word));
  });
  return contained ? 1 : 0;
}
/** Tên trùng hẳn thắng tên chỉ khớp đủ chữ, dù Nominatim xếp sau. */
export const bestMatch = (query: string, rows: Candidate[]) =>
  rows.find((row) => matchLevel(query, row) === 2) ??
  rows.find((row) => matchLevel(query, row) === 1);
