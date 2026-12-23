import { RecoveryPage } from '../pages/auth/RecoveryPage';
import { ProfilePage, AdminPage } from '../pages/user/AccountPage';
import { Route, Routes } from 'react-router';
import { HomePage } from '../pages/home/HomePage';
import { NotFoundPage } from '../pages/sys/NotFoundPage';
import { SessionProvider, Protected } from './session';
import { AuthPage, StatusPage } from '../pages/auth/AuthPage';
import { TripsPage, NewTripPage, InvitePage, PreferencesPage } from '../pages/user/TripsPage';
import { TripPage, OverviewPage, MembersPage } from '../pages/trip/TripPage';
import { TasksPage } from '../pages/trip/TasksPage';
import { AIPage, ItineraryPage } from '../pages/trip/ItineraryPage';
import { BudgetPage, ExpensesPage, SettlementPage, QRPage } from '../pages/trip/BudgetPage';
import { MapPage } from '../pages/trip/MapPage';
export function AppRoutes() {
  return (
    <SessionProvider>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/auth/login" element={<AuthPage key="login" mode="login" />} />
        <Route path="/auth/forgot-password" element={<RecoveryPage />} />
        <Route path="/auth/register" element={<AuthPage key="register" mode="register" />} />
        <Route path="/auth/verify-email" element={<AuthPage key="verify" mode="verify" />} />
        <Route path="/auth/account-status" element={<StatusPage />} />
        <Route element={<Protected />}>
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
    </SessionProvider>
  );
}
