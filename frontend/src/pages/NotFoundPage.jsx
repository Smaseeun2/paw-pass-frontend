import { Link } from 'react-router-dom';

function NotFoundPage() {
  return (
    <div style={{ padding: '100px 20px', textAlign: 'center' }}>
      <h1 style={{ fontSize: '64px', fontWeight: '800', letterSpacing: '-1px', color: '#5F50A9', margin: '0 0 16px 0' }}>404</h1>
      <h2 style={{ fontSize: '24px', fontWeight: '800', color: '#2B2540', marginBottom: '12px' }}>페이지를 찾을 수 없습니다</h2>
      <p style={{ color: '#6A6480', marginBottom: '32px' }}>
        요청하신 페이지가 사라졌거나 잘못된 경로입니다.
      </p>
      <Link 
        to="/" 
        style={{ display: 'inline-flex', alignItems: 'center', minHeight: '44px', padding: '0 24px', boxSizing: 'border-box', backgroundColor: '#5F50A9', color: '#ffffff', textDecoration: 'none', borderRadius: '12px', fontWeight: '700' }}
      >
        홈으로 돌아가기
      </Link>
    </div>
  );
}

export default NotFoundPage;
