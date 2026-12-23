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
  z.string().trim().min(1, 'Không được bỏ trống.').max(max, 'Nội dung quá dài.');
export const idSchema = z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/);
export const registerSchema = z.object({
  displayName: text(50).min(2, 'Tên cần ít nhất 2 ký tự.'),
  email: z.email('Email chưa đúng định dạng.').max(254),
  password: z.string().min(8, 'Mật khẩu cần ít nhất 8 ký tự.').max(128),
});
export const otpSchema = z.object({ code: z.string().regex(/^\d{6}$/, 'Nhập đúng 6 chữ số.') });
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
  retryAfterSec?: number;
}
export const tripFields = z.object({
  name: text(80),
  destination: text(120),
  startDate: z.iso.date(),
  endDate: z.iso.date(),
  travelerCount: z.int().min(1).max(20, 'Tối đa 20 người.'),
});
export const tripSchema = tripFields.refine((v) => v.startDate <= v.endDate, {
  path: ['endDate'],
  message: 'Ngày về không được trước ngày đi.',
});
export type TripInput = z.infer<typeof tripSchema>;
export type Trip = TripInput & { id: string; organizerId: string; memberIds: string[] };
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
  description: z.string().trim().max(1000).optional(),
  assigneeId: idSchema.nullable().optional(),
  dueDate: z.iso.date().nullable().optional(),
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
  day: z.int().positive(),
  title: text(120),
  placeName: z.string().trim().max(200).optional(),
  startTime: timeSchema.nullish(),
  durationMin: z.int().positive().max(1440).nullish(),
  estimatedCost: z.int().nonnegative().nullish(),
});
export type Activity = z.infer<typeof itemSchema> & {
  order: number;
  verified: boolean;
  placeId?: string;
  location?: { lat: number; lng: number };
  source: 'ai' | 'manual';
};
export type Item = Activity & { id: string };
export const orderSchema = z.object({ itemIds: z.array(idSchema).min(1).max(200) });
export const planSchema = preferencesSchema.extend({
  budgetPerPerson: z.int().positive().optional(),
  note: z.string().trim().max(300).optional(),
});
export type PlanInput = z.infer<typeof planSchema> &
  Pick<Trip, 'destination' | 'travelerCount'> & { days: number };
export type PlanResponse =
  | { requestId: string; status: 'running' }
  | { requestId: string; status: 'succeeded' | 'applied'; preview: Activity[] };
export const applySchema = z.object({ mode: z.literal('replace').optional() });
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
  displayName: registerSchema.shape.displayName.optional(),
  phone: z
    .string()
    .trim()
    .regex(/^[+0-9 ()-]{0,22}$/)
    .optional(),
  avatarUrl: z
    .string()
    .max(80000)
    .regex(/^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/=]+$/)
    .optional(),
});
export const reasonSchema = z.object({ reason: text(500).min(10, 'Cần ít nhất 10 ký tự.') });
export type AdminEntry = Pick<Profile, 'email' | 'uid' | 'displayName' | 'status' | 'role'>;
export type Audit = {
  id: string;
  actorUid: string;
  targetUid: string;
  action: 'lock' | 'unlock';
  reason: string;
  result: 'ok' | 'email-failed';
  createdAt: string;
};
