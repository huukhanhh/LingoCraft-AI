import { Component, type ReactNode } from 'react';

/** Lỗi khi vẽ giao diện: giữ lối thoát thay vì để trắng cả trang. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="wrap">
        <div role="alert" className="card empty">
          <h1>Trang gặp lỗi</h1>
          <p>Dữ liệu đã lưu không bị ảnh hưởng. Hãy tải lại trang.</p>
          <div className="row justify-center">
            <button type="button" onClick={() => window.location.reload()}>
              Tải lại trang
            </button>
            <a className="btn secondary" href="/app/trips">
              Chuyến đi của tôi
            </a>
          </div>
        </div>
      </main>
    );
  }
}
