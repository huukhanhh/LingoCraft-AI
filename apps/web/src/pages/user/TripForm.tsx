import { useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { tripSchema, type Trip, type TripInput } from '@trekmate/shared';
import { dashboard } from '../../app/session';
import { ActionForm, check, Field, Notice, useAction, values, write } from '../../components/ui';
import { ApiError } from '../../lib/api-client';

export function TripForm({
  trip,
  done,
  inline,
}: {
  trip?: Trip;
  done?: () => Promise<void>;
  inline?: boolean;
}) {
  const navigate = useNavigate();
  const action = useAction();
  const [key] = useState(() => crypto.randomUUID());
  // Nội dung các lần gửi không rõ server đã nhận hay chưa (mất phản hồi)
  const unconfirmed = useRef<string[]>([]);
  async function create(input: TripInput) {
    const body = JSON.stringify(input);
    try {
      const { id } = await write<{ id: string }>('/trips', input, 'POST', key);
      // Cùng khoá thì server trả chuyến của lần gửi trước (AC05), nên lưu tiếp phần vừa sửa
      if (unconfirmed.current.some((sent) => sent !== body))
        await write('/trips/' + id, input, 'PATCH');
      return id;
    } catch (error) {
      // 4xx: server đã từ chối, chắc chắn chưa ghi. Còn lại thì chưa biết
      if (!(error instanceof ApiError && error.status >= 400 && error.status < 500))
        unconfirmed.current.push(body);
      throw error;
    }
  }
  return (
    <ActionForm
      action={action}
      inline={inline}
      onEdit={(_, name) => {
        // Lỗi "ngày về trước ngày đi" nằm ở ô Ngày về nhưng có thể sửa bằng ô Ngày đi
        if (name === 'startDate') action.clearField('endDate');
      }}
      onSave={async (form) => {
        const data = values(form);
        const input = check(tripSchema, { ...data, travelerCount: Number(data.travelerCount) });
        if (trip) {
          await write('/trips/' + trip.id, input, 'PATCH');
          await done?.();
        } else navigate(dashboard + '/' + (await create(input)), { replace: true });
      }}
    >
      <Field
        label="Tên chuyến đi"
        name="name"
        maxLength={80}
        required
        placeholder="Ví dụ: Mùa hè cùng hội bạn"
        defaultValue={trip?.name}
        error={action.error}
      />
      <Field
        label="Điểm đến"
        name="destination"
        required
        maxLength={120}
        placeholder="Thành phố, tỉnh…"
        defaultValue={trip?.destination}
        error={action.error}
      />
      <div className="pair">
        <Field
          label="Ngày đi"
          name="startDate"
          type="date"
          required
          defaultValue={trip?.startDate}
          error={action.error}
        />
        <Field
          label="Ngày về"
          name="endDate"
          type="date"
          required
          defaultValue={trip?.endDate}
          error={action.error}
        />
      </div>
      <Field
        label="Số người"
        type="number"
        name="travelerCount"
        required
        min={1}
        max={20}
        defaultValue={trip?.travelerCount ?? 2}
        error={action.error}
      />
      <Notice error={action.error} />
      <button disabled={action.busy}>{trip ? 'Lưu thay đổi' : 'Tạo chuyến'}</button>
    </ActionForm>
  );
}
