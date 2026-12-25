import { Timestamp, type DocumentReference } from 'firebase-admin/firestore';
import {
  dayCount,
  vietnamDate,
  type PlanInput,
  type Trip,
  type Activity,
  type PlanResponse,
  type ErrorCode,
} from '@trekmate/shared';
import type { RouteContext } from '../routes/index.js';
import { AppError } from '../lib/app-error.js';
import { invalid, hash, requireData } from './trips.js';
import { generate, type GeminiFailure } from './gemini.js';

interface StoredPlan {
  id: string;
  tripId: string;
  uid: string;
  inputHash: string;
  createdAt: Timestamp;
  cacheOriginAt?: Timestamp;
  model: string;
  promptVersion: string;
  /** Places đã trả lời cho mọi địa điểm. False hoặc thiếu: chưa có khoá, khoá sai hoặc Places lỗi. */
  placesChecked?: boolean;
  input: PlanInput;
  status: PlanResponse['status'] | 'failed';
  preview?: Activity[];
  errorCode?: ErrorCode;
}
const promptVersion = 'p2';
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
  const hasPlaces = !!env.PLACES_API_KEY;
  function scoped(data: StoredPlan) {
    if (data.tripId !== trip.id || data.uid !== uid)
      throw new AppError('not-found', 'Không tìm thấy đề xuất.');
    return data;
  }
  return {
    async get(id: string) {
      return response(scoped(requireData<StoredPlan>(await requests.doc(id).get())));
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
              // Vừa có khoá Places, hoặc vừa sửa khoá sai, thì tạo lại để địa điểm có vị trí trên bản đồ.
              (!hasPlaces || old.placesChecked) &&
              start - (old.cacheOriginAt ?? old.createdAt).toMillis() < 86400000,
          )
          // Ưu tiên lịch có đủ vị trí, rồi tới lịch mới nhất: đúng lịch người dùng vừa xem.
          .sort(
            (a, b) =>
              Number(b.placesChecked ?? false) - Number(a.placesChecked ?? false) ||
              b.createdAt.toMillis() - a.createdAt.toMillis(),
          );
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
            placesChecked: applied.placesChecked ?? false,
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
      let placesChecked = hasPlaces;
      try {
        const { preview, ...stats } = await generate(
          reservation.input,
          env,
          ctx.deps.fetch ?? fetch,
          (call) => {
            const answered = call.status === 'matched' || call.status === 'not-found';
            placesChecked &&= answered;
            logger.log(answered ? 'info' : 'warn', 'places-search', {
              requestId: ref.id,
              tripId: trip.id,
              ...call,
            });
          },
        );
        const durationMs = Date.now() - start;
        await ref.update({ status: 'succeeded', preview, durationMs, placesChecked });
        logger.log('info', 'ai-plan', {
          ...fields,
          durationMs,
          status: 'succeeded',
          activities: preview.length,
          verifiedRatio: preview.filter((p) => p.verified).length / preview.length,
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
    async apply(id: string, replace: boolean) {
      const ref = requests.doc(id);
      await db.runTransaction(async (tx) => {
        const plan = scoped(requireData<StoredPlan>(await tx.get(ref)));
        if (plan.status === 'applied') return;
        if (plan.status !== 'succeeded' || !plan.preview)
          invalid('requestId', 'Lịch trình chưa sẵn sàng.');
        const current = requireData<Trip>(await tx.get(trip));
        if (
          dayCount(current) !== plan.input.days ||
          current.destination.toLowerCase() !== plan.input.destination.toLowerCase() ||
          current.travelerCount !== plan.input.travelerCount
        )
          invalid('requestId', 'Chuyến đi đã thay đổi. Hãy tạo lại lịch.');
        const items = trip.collection('items');
        const existing = await tx.get(items);
        if (existing.size && !replace)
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
