import { Link } from 'react-router';
import { dashboard } from '../../app/session';
import { TripForm } from './TripForm';

export function NewTripPage() {
  return (
    <div className="narrow stack">
      <Link to={dashboard}>← Chuyến đi của tôi</Link>
      <h1>Tạo chuyến đi mới</h1>
      <TripForm />
    </div>
  );
}
