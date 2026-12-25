import { registerInputSchema } from './auth.js';
import { z } from 'zod';
import {
  PACES,
  TRAVEL_INTERESTS,
  TASK_STATUSES,
  type AccountStatus,
  type AccountRole,
  type TripRole,
} from './domain.js';
const text = (max: number) =>
  z
    .string('Không được bỏ trống.')
    .trim()
    .min(1, 'Không được bỏ trống.')
    .max(max, 'Nội dung quá dài.');
export const idSchema = z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/);
export const preferencesSchema = z.object({
  interests: z
    .array(z.enum(TRAVEL_INTERESTS))
    .max(4)
    .transform((v) => [...new Set(v)]),
  pace: z.enum(PACES),
});
export type Preferences = z.infer<typeof preferencesSchema>;
export interface Profile extends Partial<Preferences> {
  phone?: string;
  avatarUrl?: string;
  uid: string;
  displayName: string;
  email: string;
  status: AccountStatus;
  role: AccountRole;
}
export const tripFields = z.object({
  name: text(80),
  destination: text(120),
  startDate: z.iso.date('Chọn ngày đi hợp lệ.'),
  endDate: z.iso.date('Chọn ngày về hợp lệ.'),
  travelerCount: z
    .int('Số người phải là số nguyên.')
    .min(1, 'Cần ít nhất 1 người.')
    .max(20, 'Tối đa 20 người.'),
});
export const tripSchema = tripFields.refine((v) => v.startDate <= v.endDate, {
  path: ['endDate'],
  message: 'Ngày về không được trước ngày đi.',
});
export type TripInput = z.infer<typeof tripSchema>;
export type Trip = TripInput & {
  id: string;
  organizerId: string;
  memberIds: string[];
  /** Mã của link chỉ để xem (FR-34). Không có nghĩa là chưa chia sẻ. */
  shareCode?: string;
};
export function dayCount(trip: Pick<Trip, 'startDate' | 'endDate'>) {
  return 1 + (Date.parse(trip.endDate) - Date.parse(trip.startDate)) / 86400000;
}
export function vietnamDate(now = Date.now()) {
  return new Date(now + 7 * 3600000).toISOString().slice(0, 10);
}
export type Member = { avatarUrl?: string; uid: string; role: TripRole; displayName: string };
export type Invite = { code: string; expiresAt: string };
export type Invitation = Pick<TripInput, 'name' | 'startDate' | 'endDate'> & {
  invitedBy: string;
  joinedTripId?: string;
};
export const taskSchema = z.object({
  title: text(120),
  description: z.string().trim().max(1000, 'Nội dung quá dài.').optional(),
  assigneeId: idSchema.nullable().optional(),
  dueDate: z.iso.date('Chọn ngày hợp lệ.').nullable().optional(),
});
export const taskPatch = taskSchema
  .partial()
  .extend({ status: z.enum(TASK_STATUSES).optional() })
  .refine((x) => Object.keys(x).length > 0);
export type Task = z.infer<typeof taskSchema> & {
  id: string;
  status: (typeof TASK_STATUSES)[number];
  createdBy: string;
  updatedBy: string;
};
export const timeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
export const itemSchema = z.object({
  day: z.int('Chọn ngày trong chuyến đi.').positive('Chọn ngày trong chuyến đi.'),
  title: text(120),
  placeName: z.string().trim().max(200, 'Nội dung quá dài.').optional(),
  startTime: timeSchema.nullish(),
  durationMin: z
    .int('Thời lượng phải là số nguyên.')
    .positive('Thời lượng phải lớn hơn 0.')
    .max(1440, 'Tối đa 1440 phút (24 giờ).')
    .nullish(),
  estimatedCost: z
    .int('Chi phí phải là số nguyên.')
    .nonnegative('Chi phí không được âm.')
    .nullish(),
});
export type Activity = z.infer<typeof itemSchema> & {
  order: number;
  verified: boolean;
  placeId?: string;
  location?: { lat: number; lng: number };
  /** Đã hỏi OpenStreetMap, dù có tìm thấy hay không. */
  placeChecked?: boolean;
  source: 'ai' | 'manual';
};
/** Địa điểm do AI gợi ý còn chờ tìm vị trí. */
export const needsLocation = (row: Activity) =>
  row.source === 'ai' && !!row.placeName && !row.verified && !row.placeChecked;
/**
 * US-PLAN-02-AC05: hai hoạt động cùng ngày có chồng giờ không.
 * Không có giờ bắt đầu thì không tính; không có thời lượng thì coi như một thời điểm.
 */
export function timesOverlap(
  a: Pick<Activity, 'startTime' | 'durationMin'>,
  b: Pick<Activity, 'startTime' | 'durationMin'>,
) {
  if (!a.startTime || !b.startTime) return false;
  const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
  const [startA, startB] = [minutes(a.startTime), minutes(b.startTime)];
  if (startA === startB) return true;
  return startA < startB
    ? startB < startA + (a.durationMin ?? 0)
    : startA < startB + (b.durationMin ?? 0);
}
export type Item = Activity & { id: string };
/** Phần của chuyến mà người có link chỉ để xem đọc được, không cần đăng nhập (DEC-17). */
export type SharedTrip = Pick<Trip, 'name' | 'destination' | 'startDate' | 'endDate'> & {
  items: Omit<Item, 'estimatedCost' | 'placeChecked'>[];
};
export const orderSchema = z.object({ itemIds: z.array(idSchema).min(1).max(200) });
export const planSchema = preferencesSchema.extend({
  budgetPerPerson: z.int().positive().optional(),
  note: z.string().trim().max(300).optional(),
});
export type PlanInput = z.infer<typeof planSchema> &
  Pick<Trip, 'destination' | 'travelerCount'> & { days: number };
export type PlanResponse = { requestId: string; status: 'running' } | ReadyPlan;
export type ReadyPlan = {
  requestId: string;
  status: 'succeeded' | 'applied';
  preview: Activity[];
};
/** Một lịch AI đã tạo trước đó, kèm yêu cầu đã nhập để phân biệt với các lịch khác. */
export type PastPlan = ReadyPlan & { createdAt: string; options: z.infer<typeof planSchema> };
/** Lịch mẫu của điểm đến, tạo từ lựa chọn có sẵn của người dùng khác (DEC-22). */
export type SamplePlan = Preferences & { id: string; activities: number };
/** Số địa điểm còn chờ tìm vị trí sau lần gọi này. */
export type LocateResponse = { pending: number };
/** `replace`: thay lịch hiện có. `again`: ghi lại một lịch đã từng áp dụng, cũng thay lịch hiện có. */
export const applySchema = z.object({ mode: z.enum(['replace', 'again']).optional() });
export type TripView = Trip & {
  members: Member[];
  inviteLinks: Invite[];
  pendingInvites: number;
  tasks: Task[];
  items: Item[];
  budget: import('./budget.js').Summary | null;
};
export const profileSchema = z.object({
  uid: idSchema.optional(),
  displayName: registerInputSchema.shape.displayName.optional(),
  phone: z
    .string()
    .trim()
    .regex(/^[+0-9 ()-]{0,22}$/, 'Số điện thoại chỉ gồm chữ số, dấu + và tối đa 22 ký tự.')
    .optional(),
  avatarUrl: z
    .string()
    .max(80000, 'Ảnh quá lớn.')
    .regex(/^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/=]+$/, 'Ảnh không hợp lệ.')
    .optional(),
});
export const reasonSchema = z.object({ reason: text(500).min(10, 'Cần ít nhất 10 ký tự.') });
export type AdminEntry = Pick<Profile, 'email' | 'uid' | 'displayName' | 'status' | 'role'>;
export type Audit = {
  id: string;
  actorUid: string;
  targetUid: string;
  /** "Tên (email)" lúc đọc nhật ký; thiếu khi tài khoản không còn. */
  actor?: string;
  target?: string;
  action: 'lock' | 'unlock';
  reason: string;
  result: 'ok' | 'email-failed';
  createdAt: string;
};
