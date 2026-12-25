import { Route, Routes } from 'react-router';
import { lazyPage } from '../components/lazy-page';
import { AccountStatusPage } from '../pages/auth/AccountStatusPage';
import { GooglePage } from '../pages/auth/GooglePage';
import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';
import { VerifyEmailPage } from '../pages/auth/VerifyEmailPage';
import { HomePage } from '../pages/home/HomePage';
import { NotFoundPage } from '../pages/sys/NotFoundPage';
import { TripsPage } from '../pages/user/TripsPage';
import { RequireActive } from './RequireActive';
import { SessionEvents } from './session';

// Tải ngay: màn đầu tiên người dùng gặp (trang chủ, đăng nhập, đăng ký, danh sách chuyến). Còn lại tải khi mở.
const RecoveryPage = lazyPage(() =>
  import('../pages/auth/RecoveryPage').then((m) => m.RecoveryPage),
);
const InvitePage = lazyPage(() => import('../pages/user/InvitePage').then((m) => m.InvitePage));
const SharedPage = lazyPage(() => import('../pages/trip/SharedPage').then((m) => m.SharedPage));
const ProfilePage = lazyPage(() => import('../pages/user/ProfilePage').then((m) => m.ProfilePage));
const PreferencesPage = lazyPage(() =>
  import('../pages/user/PreferencesPage').then((m) => m.PreferencesPage),
);
const NewTripPage = lazyPage(() => import('../pages/user/NewTripPage').then((m) => m.NewTripPage));
const AdminPage = lazyPage(() => import('../pages/user/AdminPage').then((m) => m.AdminPage));

const overview = () => import('../pages/trip/OverviewPage');
const TripPage = lazyPage(() => {
  // Tải song song với khung chuyến, vì hầu như luôn mở Tổng quan trước
  overview().catch(() => {});
  return import('../pages/trip/TripPage').then((m) => m.TripPage);
});
const OverviewPage = lazyPage(() => overview().then((m) => m.OverviewPage));
const MembersPage = lazyPage(() => import('../pages/trip/MembersPage').then((m) => m.MembersPage));
const TasksPage = lazyPage(() => import('../pages/trip/TasksPage').then((m) => m.TasksPage));
const AIPage = lazyPage(() => import('../pages/trip/AIPage').then((m) => m.AIPage));
const ItineraryPage = lazyPage(() =>
  import('../pages/trip/ItineraryPage').then((m) => m.ItineraryPage),
);
const PlacesPage = lazyPage(() => import('../pages/trip/PlacesPage').then((m) => m.PlacesPage));
const MapPage = lazyPage(() => import('../pages/trip/MapPage').then((m) => m.MapPage));
const PrintPage = lazyPage(() => import('../pages/trip/PrintPage').then((m) => m.PrintPage));
const BudgetPage = lazyPage(() => import('../pages/trip/BudgetPage').then((m) => m.BudgetPage));
const ExpensesPage = lazyPage(() =>
  import('../pages/trip/ExpensesPage').then((m) => m.ExpensesPage),
);
const SettlementPage = lazyPage(() =>
  import('../pages/trip/SettlementPage').then((m) => m.SettlementPage),
);
const QRPage = lazyPage(() => import('../pages/trip/QRPage').then((m) => m.QRPage));

export function AppRoutes() {
  return (
    <>
      <SessionEvents />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/auth/login" element={<LoginPage />} />
        <Route path="/auth/register" element={<RegisterPage />} />
        <Route path="/auth/google" element={<GooglePage />} />
        <Route path="/auth/verify-email" element={<VerifyEmailPage />} />
        <Route path="/auth/account-status" element={<AccountStatusPage />} />
        <Route path="/auth/forgot-password" element={<RecoveryPage />} />
        <Route path="/share/:code" element={<SharedPage />} />
        <Route element={<RequireActive />}>
          <Route path="/invite/:token" element={<InvitePage />} />
          <Route path="/app/profile" element={<ProfilePage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/admin/users" element={<AdminPage />} />
          <Route path="/admin/audit" element={<AdminPage audit />} />
          <Route path="/app/preferences" element={<PreferencesPage />} />
          <Route path="/app/trips" element={<TripsPage />} />
          <Route path="/app/trips/new" element={<NewTripPage />} />
          <Route path="/app/trips/:tripId" element={<TripPage />}>
            <Route index element={<OverviewPage />} />
            <Route path="budget" element={<BudgetPage />} />
            <Route path="budget/setup" element={<BudgetPage setup />} />
            <Route path="expenses" element={<ExpensesPage />} />
            <Route path="settlement" element={<SettlementPage />} />
            <Route path="settlement/:index/qr" element={<QRPage />} />
            <Route path="places" element={<PlacesPage />} />
            <Route path="map" element={<MapPage />} />
            <Route path="members" element={<MembersPage />} />
            <Route path="tasks" element={<TasksPage />} />
            <Route path="itinerary" element={<ItineraryPage />} />
            <Route path="print" element={<PrintPage />} />
            <Route path="ai" element={<AIPage />} />
          </Route>
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </>
  );
}
