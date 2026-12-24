import type { ReactNode } from 'react';
import { Link } from 'react-router';

interface AuthLayoutProps {
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
}

/**
 * Khung chung cho nhóm màn AUTH-01…AUTH-05.
 * - Mobile: ảnh ở đầu trang, form là tấm nền trắng đè lên ảnh.
 * - Từ 1024 px: form bên trái, ảnh cao hết màn hình bên phải.
 * Ảnh: Filipe Freitas, Unsplash License (unsplash.com/photos/DTPWYhYTBg0).
 * Ảnh chỉ để trang trí, tải lỗi thì vẫn còn nền màu brand và đủ nội dung chữ.
 */
export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  return (
    <div className="bg-surface flex min-h-dvh flex-col desktop:grid desktop:grid-cols-2">
      <aside className="bg-brand relative h-52 shrink-0 overflow-hidden tablet:h-72 desktop:order-last desktop:m-4 desktop:h-auto desktop:rounded-panel">
        <img
          src="/auth-hero-800.webp"
          srcSet="/auth-hero-800.webp 800w, /auth-hero-1400.webp 1400w"
          sizes="(min-width: 1024px) 50vw, 100vw"
          alt=""
          fetchPriority="high"
          onError={(e) => (e.currentTarget.hidden = true)}
          className="absolute inset-0 size-full object-cover"
        />
        <div className="from-ink/90 via-ink/60 absolute inset-0 hidden bg-linear-to-t via-45% to-transparent to-75% desktop:block" />
        <div className="absolute inset-x-10 bottom-10 hidden desktop:block">
          <p className="max-w-md text-4xl leading-tight font-bold text-white">
            Cùng lên lịch.
            <br />
            Cùng khám phá.
          </p>
          <p className="mt-3 max-w-md text-white">
            Từ gợi ý lịch trình đến phân công việc, cả nhóm luôn biết mình sẽ đi đâu và cần chuẩn bị
            gì.
          </p>
          <p className="mt-6 text-sm text-white">
            Vịnh Hạ Long, Quảng Ninh · Ảnh: Filipe Freitas / Unsplash
          </p>
        </div>
      </aside>

      <main className="bg-surface rounded-t-panel relative -mt-6 flex flex-1 flex-col px-6 pt-7 pb-10 tablet:px-10 desktop:mt-0 desktop:py-10">
        <Link to="/" className="brand min-h-11 self-start" aria-label="TrekMate, về trang chủ">
          <img src="/favicon.svg" alt="" className="size-8" />
          TrekMate
        </Link>
        <div className="mx-auto flex w-full max-w-[420px] flex-1 flex-col pt-7 desktop:justify-center desktop:pt-0">
          <h1 className="text-[28px] tablet:text-[28px]">{title}</h1>
          {subtitle && <p className="mt-2">{subtitle}</p>}
          {children}
        </div>
      </main>
    </div>
  );
}
