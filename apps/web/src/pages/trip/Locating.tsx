/** Dòng báo đang tìm vị trí. Luôn có trong trang để trình đọc màn hình nghe được khi chữ đổi. */
export function Locating({ count }: { count: number }) {
  return (
    <p role="status" className={count ? 'notice-soft' : 'sr-only'}>
      {count ? `Đang tìm vị trí trên bản đồ, còn ${count} địa điểm…` : ''}
    </p>
  );
}
/** Quy định của Nominatim: ghi nguồn ở nơi dùng kết quả tìm vị trí. */
export const OsmSource = () => (
  <small>
    Vị trí địa điểm: ©{' '}
    <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
      OpenStreetMap
    </a>
    , Overture Maps.
  </small>
);
