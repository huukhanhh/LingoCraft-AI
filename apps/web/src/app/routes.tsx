import { ProfilePage, AdminPage } from '../pages/user/AccountPage';
import { Route, Routes } from 'react-router';
import { AccountStatusPage } from '../pages/auth/AccountStatusPage';
import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';
import { VerifyEmailPage } from '../pages/auth/VerifyEmailPage';
import { HomePage } from '../pages/home/HomePage';
import { RequireActive } from './RequireActive';
import { NotFoundPage } from '../pages/sys/NotFoundPage';
import { SessionEvents } from './session';
import { NewTripPage, InvitePage, PreferencesPage, TripsPage } from '../pages/user/TripsPage';
import { lazyPage } from '../components/lazy-page';
const RecoveryPage = lazyPage(() =>
  import('../pages/auth/RecoveryPage').then((m) => m.RecoveryPage),
);
const TripPage = lazyPage(() => import('../pages/trip/TripPage').then((m) => m.TripPage));
const OverviewPage = lazyPage(() => import('../pages/trip/TripPage').then((m) => m.OverviewPage));
const MembersPage = lazyPage(() => import('../pages/trip/TripPage').then((m) => m.MembersPage));
const TasksPage = lazyPage(() => import('../pages/trip/TasksPage').then((m) => m.TasksPage));
const AIPage = lazyPage(() => import('../pages/trip/ItineraryPage').then((m) => m.AIPage));
const ItineraryPage = lazyPage(() =>
  import('../pages/trip/ItineraryPage').then((m) => m.ItineraryPage),
);
const BudgetPage = lazyPage(() => import('../pages/trip/BudgetPage').then((m) => m.BudgetPage));
const ExpensesPage = lazyPage(() => import('../pages/trip/BudgetPage').then((m) => m.ExpensesPage));
const SettlementPage = lazyPage(() =>
  import('../pages/trip/BudgetPage').then((m) => m.SettlementPage),
);
const QRPage = lazyPage(() => import('../pages/trip/BudgetPage').then((m) => m.QRPage));
const MapPage = lazyPage(() => import('../pages/trip/MapPage').then((m) => m.MapPage));
export function AppRoutes() {
  return (
    <>
      <SessionEvents />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/auth/login" element={<LoginPage />} />
        <Route path="/auth/register" element={<RegisterPage />} />
        <Route path="/auth/verify-email" element={<VerifyEmailPage />} />
        <Route path="/auth/account-status" element={<AccountStatusPage />} />
        <Route path="/auth/forgot-password" element={<RecoveryPage />} />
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
            <Route path="map" element={<MapPage />} />
            <Route path="members" element={<MembersPage />} />
            <Route path="tasks" element={<TasksPage />} />
            <Route path="itinerary" element={<ItineraryPage />} />
            <Route path="ai" element={<AIPage />} />
          </Route>
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </>
  );
}
