import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="empty-state">
      <h1>٤٠٤</h1>
      <h2>هذه الصفحة غير موجودة</h2>
      <p>ربما نُقل المنتج أو تغيّر رابطه.</p>
      <Link to="/" className="button button-primary">
        الصفحة الرئيسية
      </Link>
    </div>
  );
}
