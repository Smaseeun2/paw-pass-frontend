import { Link } from 'react-router-dom';

function NotFoundPage() {
  return (
    <div style={{ padding: '80px 28px', display: 'flex', justifyContent: 'center', position: 'relative', zIndex: 1 }}>
      <style>{`
        .notfound-tile {
          background: rgba(255,255,255,.82);
          border: 1.5px solid rgba(255,255,255,.95);
          border-radius: 28px;
          box-shadow: 0 1px 0 rgba(255,255,255,.8) inset, 0 10px 30px rgba(95,80,169,.07);
          animation: notFoundRise .6s .05s both cubic-bezier(.2,.7,.2,1);
        }
        .notfound-btn { transition: box-shadow .2s ease; }
        .notfound-btn:hover { box-shadow: 0 8px 20px rgba(95,80,169,.25); }
        .notfound-btn:focus-visible { outline: 3px solid #F79DC4; outline-offset: 2px; }
        @keyframes notFoundRise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
        @media (prefers-reduced-motion: reduce) {
          .notfound-tile { animation: none; }
          .notfound-btn { transition: none; }
        }
      `}</style>
      <div className="notfound-tile" style={{ width: '100%', maxWidth: '520px', boxSizing: 'border-box', padding: '48px 32px', textAlign: 'center' }}>
        <h1 style={{ fontSize: '32px', fontWeight: '800', letterSpacing: '-1px', color: '#5F50A9', margin: '0 0 12px 0' }}>404</h1>
        <h2 style={{ fontSize: '20px', fontWeight: '800', color: '#2B2540', margin: '0 0 10px 0', letterSpacing: '-0.4px' }}>페이지를 찾을 수 없습니다</h2>
        <p style={{ color: '#5A5470', fontSize: '15px', lineHeight: '1.6', margin: '0 0 28px 0' }}>
          요청하신 페이지가 사라졌거나 잘못된 경로입니다.
        </p>
        <Link
          to="/"
          className="notfound-btn"
          style={{ display: 'inline-flex', alignItems: 'center', minHeight: '44px', padding: '0 24px', boxSizing: 'border-box', backgroundColor: '#5F50A9', color: '#ffffff', textDecoration: 'none', borderRadius: '12px', fontWeight: '700', fontSize: '14px' }}
        >
          홈으로 돌아가기
        </Link>
      </div>
    </div>
  );
}

export default NotFoundPage;
