import { Timestamp, type DocumentReference } from 'firebase-admin/firestore';
import {
  dayCount,
  needsLocation,
  vietnamDate,
  type PastPlan,
  type PlanInput,
  type Preferences,
  type Trip,
  type Activity,
  type PlanResponse,
  type ErrorCode,
} from '@trekmate/shared';
import type { RouteContext } from '../routes/index.js';
import { AppError } from '../lib/app-error.js';
import { invalid, hash, requireData } from './trips.js';
import { generate, type GeminiFailure } from './gemini.js';
import { locate } from './geocoder.js';
import { geocoding } from './items.js';
import { listSamples, readSample, saveSample } from './plan-samples.js';

interface StoredPlan {
  id: string;
  tripId: string;
  uid: string;
  inputHash: string;
  createdAt: Timestamp;
  cacheOriginAt?: Timestamp;
  /** Bản mở lại của một đề xuất đã áp dụng, cùng nội dung với bản gốc. */
  cachedFrom?: string;
  model: string;
  promptVersion: string;
  input: PlanInput;
  status: PlanResponse['status'] | 'failed';
  preview?: Activity[];
  errorCode?: ErrorCode;
}
const promptVersion = 'p3';
/** Số lịch cũ hiện trong danh sách, đủ cho hai ngày dùng hết lượt. */
const HISTORY = 10;
/** Lịch chỉ dùng được khi chuyến chưa đổi số ngày, điểm đến và số người. */
const fits = (trip: Trip, input: PlanInput) =>
  dayCount(trip) === input.days &&
  trip.destination.toLowerCase() === input.destination.toLowerCase() &&
  trip.travelerCount === input.travelerCount;
function response(data: StoredPlan): PlanResponse {
  if (data.status === 'failed')
    throw new AppError(data.errorCode ?? 'ai-invalid-output', 'Không thể tạo lịch trình lần này.');
  if (data.status === 'running' || !data.preview) return { requestId: data.id, status: 'running' };
  return { requestId: data.id, status: data.status, preview: data.preview };
}

export function plans(ctx: RouteContext, trip: DocumentReference, uid: string) {
  const db = trip.firestore;
  const requests = db.collection('aiRequests');
  const { env, logger } = ctx;
  const model = env.GEMINI_MODEL ?? '';
  function scoped(data: StoredPlan) {
    if (data.tripId !== trip.id || data.uid !== uid)
      throw new AppError('not-found', 'Không tìm thấy đề xuất.');
    return data;
  }
  return {
    async get(id: string) {
      return response(scoped(requireData<StoredPlan>(await requests.doc(id).get())));
    },
    /** Lịch người này đã tạo cho chuyến, mới nhất trước. Xem lại và áp dụng không tốn lượt. */
    async list(): Promise<PastPlan[]> {
      const [current, found] = await Promise.all([
        trip.get(),
        requests.where('tripId', '==', trip.id).get(),
      ]);
      const data = requireData<Trip>(current);
      return found.docs
        .map((doc) => doc.data() as StoredPlan)
        .filter((old) => old.uid === uid && !old.cachedFrom && fits(data, old.input))
        .sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis())
        .flatMap(({ id, status, preview, createdAt, input }) => {
          if (!preview || (status !== 'succeeded' && status !== 'applied')) return [];
          const { interests, pace, budgetPerPerson, note } = input;
          const options = { interests, pace, budgetPerPerson, note };
          const at = createdAt.toDate().toISOString();
          return [{ requestId: id, status, preview, createdAt: at, options }];
        })
        .slice(0, HISTORY);
    },
    /** Ẩn mẫu cùng lựa chọn với một lịch trong "Lịch đã tạo", vì đó thường là chính lịch ấy. */
    async samples() {
      const [current, plans] = await Promise.all([trip.get(), this.list()]);
      const data = requireData<Trip>(current);
      const choice = ({ pace, interests }: Preferences) => [pace, ...interests.toSorted()].join();
      const seen = new Set(
        plans
          .map((p) => p.options)
          .flatMap((o) => (o.note || o.budgetPerPerson ? [] : [choice(o)])),
      );
      const target = { destination: data.destination, days: dayCount(data) };
      return (await listSamples(db, target)).filter((sample) => !seen.has(choice(sample)));
    },
    /** Mở một lịch mẫu thành bản xem trước của người này. Không gọi Gemini, không tốn lượt. */
    async openSample(sampleId: string): Promise<PlanResponse> {
      const { destination, travelerCount, ...rest } = requireData<Trip>(await trip.get());
      const target = { destination, days: dayCount(rest) };
      const sample = await readSample(db, sampleId, target, travelerCount);
      if (!sample) throw new AppError('not-found', 'Lịch mẫu không còn dùng được. Hãy tải lại.');
      const ref = requests.doc(
        hash(JSON.stringify([trip.id, uid, sample.version, target, travelerCount])),
      );
      return db.runTransaction(async (tx) => {
        requireData<Trip>(await tx.get(trip));
        const old = (await tx.get(ref)).data() as StoredPlan | undefined;
        if (old) return response(old);
        const plan: StoredPlan = {
          id: ref.id,
          tripId: trip.id,
          uid,
          input: { ...sample.options, ...target, travelerCount },
          // Để trống: yêu cầu tạo lịch sau đó vẫn gọi Gemini, không nhận lại lịch mẫu
          inputHash: '',
          model,
          promptVersion,
          status: 'succeeded',
          preview: sample.preview,
          createdAt: Timestamp.now(),
        };
        tx.create(ref, plan);
        return response(plan);
      });
    },
    async create(options: Omit<PlanInput, 'destination' | 'days' | 'travelerCount'>, key?: string) {
      const start = Date.now();
      const day = vietnamDate(start);
      const counter = db.collection('aiUsage').doc(uid + '_' + day.replaceAll('-', ''));
      const ref = key ? requests.doc(hash(JSON.stringify([trip.id, uid, key]))) : requests.doc();
      const reservation = await db.runTransaction(async (tx) => {
        const data = requireData<Trip>(await tx.get(trip));
        const days = dayCount(data);
        if (days > 7) invalid('days', 'AI hỗ trợ chuyến từ 1 đến 7 ngày.');
        const input: PlanInput = {
          ...options,
          destination: data.destination,
          days,
          travelerCount: data.travelerCount,
        };
        const inputHash = hash(
          JSON.stringify(
            {
              ...input,
              destination: input.destination.toLowerCase(),
              interests: [...input.interests].sort(),
            },
            Object.keys(input).sort(),
          ),
        );
        const prior = await tx.get(requests.where('tripId', '==', trip.id));
        const history = prior.docs
          .map((doc) => doc.data() as StoredPlan)
          .filter((old) => old.uid === uid);
        const sameRequest = history.find((old) => old.id === ref.id);
        if (sameRequest) return { cached: response(sameRequest) };
        const running = history.find(
          (old) => old.status === 'running' && start - old.createdAt.toMillis() < 60000,
        );
        if (running) {
          if (running.inputHash === inputHash) return { cached: response(running) };
          // DEF-12: đầu vào khác thì không được trả kết quả của yêu cầu cũ. Chưa trừ lượt ở đây
          throw new AppError(
            'ai-in-progress',
            'Đang tạo một lịch trình khác cho chuyến này. Đợi khoảng 1 phút rồi thử lại.',
          );
        }

        const matches = history
          .filter(
            (old) =>
              old.inputHash === inputHash &&
              old.preview &&
              // Đổi prompt hoặc model thì lịch cũ không còn đại diện cho kết quả sẽ nhận được.
              old.promptVersion === promptVersion &&
              old.model === model &&
              start - (old.cacheOriginAt ?? old.createdAt).toMillis() < 86400000,
          )
          // Lịch mới nhất: đúng lịch người dùng vừa xem.
          .sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis());
        const preview = matches.find((old) => old.status === 'succeeded');
        if (preview) return { cached: response(preview) };
        const applied = matches.find((old) => old.status === 'applied');
        if (applied?.preview) {
          // Một lần áp dụng chỉ ghi đúng một lần. Mở lại tạo bản xem trước riêng,
          // giữ mốc cache ban đầu để không gia hạn thêm 24 giờ.
          const reopened: StoredPlan = {
            id: ref.id,
            tripId: trip.id,
            uid,
            input,
            inputHash,
            status: 'succeeded',
            preview: applied.preview,
            model: applied.model,
            promptVersion: applied.promptVersion,
            createdAt: Timestamp.now(),
            cacheOriginAt: applied.cacheOriginAt ?? applied.createdAt,
          };
          tx.create(ref, { ...reopened, cachedFrom: applied.id });
          return { cached: response(reopened) };
        }
        const count = Number((await tx.get(counter)).get('count') ?? 0);
        if (count >= env.AI_DAILY_LIMIT) {
          const resetAt = new Date(Date.parse(day + 'T00:00:00+07:00') + 86400000).toISOString();
          throw new AppError(
            'ai-limit-reached',
            'Bạn đã hết lượt tạo lịch hôm nay. Thử lại lúc 0 giờ ngày mai (giờ Việt Nam).',
            { resetAt },
          );
        }
        tx.set(counter, { uid, day, count: count + 1 });
        tx.create(ref, {
          id: ref.id,
          tripId: trip.id,
          uid,
          input,
          inputHash,
          model,
          promptVersion,
          status: 'running',
          createdAt: Timestamp.now(),
        });
        return { input };
      });
      if (reservation.cached) return reservation.cached;
      const fields = { uid, tripId: trip.id, requestId: ref.id, model, promptVersion };
      try {
        const { preview, ...stats } = await generate(
          reservation.input,
          env,
          ctx.deps.fetch ?? fetch,
        );
        const durationMs = Date.now() - start;
        await ref.update({ status: 'succeeded', preview, durationMs });
        // Lưu lịch mẫu lỗi thì người dùng vẫn có lịch của mình
        if (!stats.shortDays)
          await saveSample(db, reservation.input, preview).catch(() =>
            logger.log('warn', 'plan-sample', { requestId: ref.id, status: 'failed' }),
          );
        logger.log('info', 'ai-plan', {
          ...fields,
          durationMs,
          status: 'succeeded',
          activities: preview.length,
          ...stats,
        });
        return { status: 'succeeded', requestId: ref.id, preview };
      } catch (e) {
        const errorCode = e instanceof AppError ? e.code : 'internal';
        const durationMs = Date.now() - start;
        await db.runTransaction(async (tx) => {
          if (errorCode === 'ai-unavailable') {
            const count = Number((await tx.get(counter)).get('count'));
            tx.update(counter, { count: Math.max(0, count - 1) });
          }
          tx.update(ref, { status: 'failed', durationMs, errorCode });
        });
        logger.log('warn', 'ai-plan', {
          ...fields,
          durationMs,
          status: 'failed',
          errorCode,
          ...(e instanceof AppError ? (e.cause as GeminiFailure | undefined) : {}),
        });
        throw e;
      }
    },
    /** Tìm vị trí cho bản xem trước, mỗi lần gọi một phần (DEC-15). */
    async locate(id: string) {
      const ref = requests.doc(id);
      const plan = scoped(requireData<StoredPlan>(await ref.get()));
      if (plan.preview?.some(needsLocation)) {
        await locate(plan.preview, plan.input.destination, geocoding(ctx, trip));
        await ref.update({ preview: plan.preview });
      }
      return response(plan);
    },
    async apply(id: string, mode?: 'replace' | 'again') {
      const ref = requests.doc(id);
      await db.runTransaction(async (tx) => {
        const plan = scoped(requireData<StoredPlan>(await tx.get(ref)));
        // Gửi lặp thì không ghi lần hai, trừ khi người dùng chủ động dùng lại lịch cũ.
        if (plan.status === 'applied' && mode !== 'again') return;
        if (!plan.preview) invalid('requestId', 'Lịch trình chưa sẵn sàng.');
        const current = requireData<Trip>(await tx.get(trip));
        if (!fits(current, plan.input))
          invalid('requestId', 'Chuyến đi đã thay đổi. Hãy tạo lại lịch.');
        const items = trip.collection('items');
        const existing = await tx.get(items);
        if (existing.size && !mode)
          throw new AppError('itinerary-exists', 'Thay thế toàn bộ lịch trình hiện tại?');
        const now = Timestamp.now();
        for (const doc of existing.docs) tx.delete(doc.ref);
        for (const row of plan.preview) {
          const target = items.doc();
          tx.create(target, {
            ...row,
            id: target.id,
            aiRequestId: id,
            createdAt: now,
            updatedAt: now,
          });
        }
        tx.update(ref, { status: 'applied', appliedAt: now });
        tx.update(trip, { itineraryUpdatedAt: now });
      });
    },
  };
}
