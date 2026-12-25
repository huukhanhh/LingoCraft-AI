import { PACES, TRAVEL_INTERESTS, type Preferences } from '@trekmate/shared';
import { useSession } from '../../app/session';

export const interests = {
  phuot: 'Phượt',
  nghi_duong: 'Nghỉ dưỡng',
  am_thuc: 'Ẩm thực',
  van_hoa: 'Văn hoá',
};
export const paces = { thu_tha: 'Thư thả', vua_phai: 'Vừa phải', day_dac: 'Dày đặc' };
export function PreferenceFields() {
  const { profile } = useSession();
  return (
    <>
      <fieldset>
        <legend>Sở thích du lịch</legend>
        <div className="flex flex-wrap gap-2">
          {TRAVEL_INTERESTS.map((key) => (
            <label key={key} className="check">
              <input
                name="interests"
                type="checkbox"
                value={key}
                defaultChecked={profile?.interests?.includes(key)}
              />
              {interests[key]}
            </label>
          ))}
        </div>
      </fieldset>
      <label>
        Nhịp độ
        <select name="pace" defaultValue={profile?.pace ?? 'vua_phai'}>
          {PACES.map((key) => (
            <option key={key} value={key}>
              {paces[key]}
            </option>
          ))}
        </select>
      </label>
    </>
  );
}
export function preferences(data: FormData): Preferences {
  return {
    interests: TRAVEL_INTERESTS.filter((v) => data.getAll('interests').includes(v)),
    pace: PACES.find((v) => v === data.get('pace')) ?? 'vua_phai',
  };
}
