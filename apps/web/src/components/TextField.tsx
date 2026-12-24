import { useState, type InputHTMLAttributes, type ReactNode } from 'react';

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  /** Lỗi tại trường; có lỗi thì ẩn `hint`. */
  error?: ReactNode;
  hint?: ReactNode;
}

/** Ô nhập có nhãn, gợi ý và lỗi. `type="password"` có thêm nút hiện mật khẩu (prototype-screens AUTH-01). */
export function TextField({ id, label, error, hint, type, ...props }: TextFieldProps) {
  const [visible, setVisible] = useState(false);
  const isPassword = type === 'password';
  const describedBy = error ? `${id}-err` : hint ? `${id}-hint` : undefined;

  return (
    <div>
      <label htmlFor={id}>{label}</label>
      <div className="relative mt-1.5">
        <input
          {...props}
          id={id}
          type={isPassword && visible ? 'text' : type}
          aria-invalid={!!error}
          aria-describedby={describedBy}
          className={`focus:border-brand focus:outline-brand aria-invalid:border-error min-h-12 text-base transition-colors focus:outline-2 focus:outline-offset-0 ${isPassword ? 'pr-16' : ''}`}
        />
        {isPassword && (
          <button
            type="button"
            aria-label={visible ? `Ẩn ${label.toLowerCase()}` : `Hiện ${label.toLowerCase()}`}
            aria-controls={id}
            onClick={() => setVisible((v) => !v)}
            className="text-brand absolute inset-y-0 right-0 min-w-14 bg-transparent px-3 text-sm hover:bg-transparent hover:underline"
          >
            {visible ? 'Ẩn' : 'Hiện'}
          </button>
        )}
      </div>
      {error ? (
        <p id={`${id}-err`} className="text-error mt-1.5 text-sm">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="mt-1.5 text-sm">
            {hint}
          </p>
        )
      )}
    </div>
  );
}
