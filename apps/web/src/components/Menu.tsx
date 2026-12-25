import { useRef, useState, type ReactNode } from 'react';
import { Icon } from './Icon';

/** Chỗ cho bốn mục và thanh điều hướng dưới đáy trên điện thoại. Thiếu chỗ thì mở lên trên. */
const ROOM = 270;
/** Nút ⋯ mở các thao tác phụ của một thẻ. Bấm ra ngoài, Esc hoặc chọn một mục thì đóng. */
export function Menu({ label, children }: { label: string; children: ReactNode }) {
  const [open, show] = useState(false);
  const [above, flip] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  function close() {
    // Trả con trỏ về nút ⋯ trước khi các mục biến mất, để bàn phím không mất chỗ
    trigger.current?.focus();
    show(false);
  }
  return (
    // tabIndex: Safari không focus vào nút khi bấm chuột, nên khung phải nhận focus thì onBlur mới đúng
    <div
      tabIndex={-1}
      className="relative -mt-2 -mr-2 shrink-0 outline-none"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) show(false);
      }}
      onKeyDown={(e) => {
        if (open && e.key === 'Escape') close();
      }}
    >
      <button
        ref={trigger}
        type="button"
        className="icon"
        aria-label={label}
        aria-expanded={open}
        onClick={(e) => {
          const { top, bottom } = e.currentTarget.getBoundingClientRect();
          flip(bottom + ROOM > window.innerHeight && top > ROOM);
          show(!open);
        }}
      >
        <Icon name="more" />
      </button>
      {open && (
        <div className={'menu ' + (above ? 'bottom-full' : 'top-full')} onClick={close}>
          {children}
        </div>
      )}
    </div>
  );
}
