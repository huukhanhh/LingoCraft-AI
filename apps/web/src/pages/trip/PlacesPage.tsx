import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import {
  PLACE_KINDS,
  placeKindSchema,
  type AddPlaceInput,
  type PlaceKind,
  type PlacesResponse,
  type SuggestedPlace,
} from '@trekmate/shared';
import { Icon } from '../../components/Icon';
import { focusLater, Loading, Notice, useAction, useLoad, write } from '../../components/ui';
import { StayBudget } from './StayBudget';
import { DayPicker } from './DayPicker';
import { openingDay, useTrip } from './trip-context';

const LABEL: Record<PlaceKind, string> = {
  sight: 'Tham quan',
  food: 'Ăn uống',
  cafe: 'Cà phê',
  stay: 'Lưu trú',
};
/** Gõ "banh canh" vẫn ra "Bánh canh". */
const plain = (text: string) =>
  text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd');

/** FR-35, DEC-19: chọn địa điểm quanh điểm đến theo loại rồi thêm vào ngày đang chọn. */
export function PlacesPage() {
  const { trip, owner, path } = useTrip();
  const [search, setSearch] = useSearchParams();
  const [day, setDay] = useState(() => openingDay(trip, search.get('day')));
  const kind = placeKindSchema.catch('sight').parse(search.get('kind'));
  const area = search.get('area') ?? '';
  const { value, error, retry } = useLoad<PlacesResponse>(
    `${path}/places?${new URLSearchParams({ kind, ...(area && { area }) })}`,
  );
  // Đổi loại hay khu vực vẫn giữ ô chọn khu vực trên màn
  const [areas, setAreas] = useState<PlacesResponse['areas']>([]);
  if (value && value.areas !== areas) setAreas(value.areas);

  if (!owner) return <p>Chỉ người tổ chức thêm được địa điểm vào lịch trình.</p>;
  const show = (next: Record<string, string>) =>
    setSearch({ kind, ...(area && { area }), ...next }, { replace: true });
  return (
    <>
      <Link className="inline-flex min-h-11 items-center self-start" to={'../itinerary?day=' + day}>
        ← Lịch trình ngày {day}
      </Link>
      <h2>Tìm địa điểm</h2>
      <DayPicker trip={trip} day={day} choose={setDay} />
      <div role="group" aria-label="Loại địa điểm" className="flex flex-wrap gap-2">
        {PLACE_KINDS.map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={k === kind}
            className={k === kind ? '' : 'secondary'}
            onClick={() => show({ kind: k })}
          >
            {LABEL[k]}
          </button>
        ))}
      </div>
      {areas.length > 0 && (
        <label>
          Khu vực
          <select
            value={area || (value?.area ?? '')}
            onChange={(e) => show({ area: e.target.value })}
          >
            {!area && !value?.area && <option value="">Chọn khu vực</option>}
            {areas.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </label>
      )}
      {kind === 'stay' && <StayBudget />}
      {error ? (
        <Notice error={error} retry={retry} />
      ) : !value ? (
        <Loading>Đang tải địa điểm…</Loading>
      ) : value.area ? (
        <PlaceList key={value.area + kind} area={value.area} places={value.places} day={day} />
      ) : (
        <p>
          Chưa có danh sách riêng cho “{trip.destination}”. Hãy chọn khu vực gần nhất, hoặc tự thêm
          hoạt động ở Lịch trình.
        </p>
      )}
    </>
  );
}

function PlaceList({ area, places, day }: { area: string; places: SuggestedPlace[]; day: number }) {
  const { trip, path, refresh } = useTrip();
  const [text, setText] = useState('');
  const [added, setAdded] = useState('');
  const action = useAction();
  const shown = useMemo(() => {
    const words = plain(text).split(/\s+/).filter(Boolean);
    return places.filter((p) => {
      const line = plain(p.name + ' ' + p.address);
      return words.every((word) => line.includes(word));
    });
  }, [places, text]);
  if (!places.length)
    return (
      <div className="card empty">
        <Icon name="pin" className="text-brand mx-auto size-8" />
        <p>Chưa có địa điểm loại này ở đây. Bạn vẫn tự thêm hoạt động ở Lịch trình được.</p>
      </div>
    );

  const add = (place: SuggestedPlace) =>
    action.run(async () => {
      const input: AddPlaceInput = { area, placeId: place.id, day };
      await write(path + '/places', input);
      await refresh();
      setAdded(`Đã thêm “${place.name}” vào ngày ${day}.`);
      focusLater('dia-diem-' + place.id);
    });
  return (
    <>
      <label>
        Lọc theo tên hoặc đường
        <input
          type="search"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setAdded('');
          }}
        />
      </label>
      <p role="status" className={added ? 'notice-soft' : 'text-sm'}>
        {added || (shown.length ? `${shown.length} địa điểm` : 'Không có địa điểm nào khớp.')}
      </p>
      <Notice error={action.error} />
      <ul className="grid gap-3 desktop:grid-cols-2">
        {shown.map((p) => {
          const { lat, lng } = p.location;
          const planned = trip.items.some((i) => i.day === day && i.placeId === 'ov-' + p.id);
          return (
            <li key={p.id}>
              <article
                className="card flex h-full items-center gap-3"
                id={'dia-diem-' + p.id}
                tabIndex={-1}
              >
                <div className="min-w-0 flex-1">
                  <h3 className="break-words">{p.name}</h3>
                  {p.address && <p className="text-sm break-words">{p.address}</p>}
                  <a
                    className="inline-flex min-h-11 items-center gap-1 text-sm"
                    target="_blank"
                    rel="noreferrer"
                    aria-label={'Xem ' + p.name + ' trên bản đồ, mở trang mới'}
                    href={`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=17/${lat}/${lng}`}
                  >
                    <Icon name="pin" className="size-4" />
                    Bản đồ ↗
                  </a>
                </div>
                {planned ? (
                  <small className="tag">Đã có</small>
                ) : (
                  <button
                    type="button"
                    className="secondary shrink-0"
                    disabled={action.busy}
                    aria-label={`Thêm ${p.name} vào ngày ${day}`}
                    onClick={() => add(p)}
                  >
                    ＋ Thêm
                  </button>
                )}
              </article>
            </li>
          );
        })}
      </ul>
      <small>
        Dữ liệu mở của{' '}
        <a href="https://overturemaps.org" target="_blank" rel="noreferrer">
          Overture Maps
        </a>
        , lọc tự động, chưa có giá. Hãy kiểm tra vị trí và giờ mở cửa trước khi đi.
      </small>
    </>
  );
}
