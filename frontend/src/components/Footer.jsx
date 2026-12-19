import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

function FrontDogIllustration() {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '16px' }}>
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#5F50A9" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="8" x2="12" y2="12.5" />
        <circle cx="12" cy="16" r="0.6" fill="#5F50A9" />
      </svg>
    </div>
  );
}

function Footer() {
  const { user, withdraw } = useAuth();
  const navigate = useNavigate();
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleConfirmWithdraw = async () => {
    setIsProcessing(true);
    try {
      await withdraw(() => {
        setShowWithdrawModal(false);
        navigate('/');
      });
    } catch {
      setIsProcessing(false);
    }
  };

  return (
    <>
      <footer 
        className="pawpass-footer"
        style={{ 
          backgroundColor: 'transparent', 
          borderTop: '1px solid #EEE8F7', 
          padding: '36px 28px 32px 28px', 
          marginTop: 'auto',
          width: '100%',
          boxSizing: 'border-box',
          position: 'relative',
          zIndex: 10,
          margin: 0
        }}
      >
        <style>{`
          .pawpass-footer a:focus-visible, .pawpass-footer button:focus-visible { outline: 3px solid #F79DC4; outline-offset: 2px; border-radius: 4px; }
        `}</style>
        <div style={{ maxWidth: '1240px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '12px', alignItems: 'center', textAlign: 'center' }}>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', justifyContent: 'center' }}>
            <img 
              src="/logo.png" 
              alt="PawPass 로고" 
              style={{ 
                width: '28px', 
                height: '28px', 
                objectFit: 'contain',
                display: 'block'
              }} 
            />
            <span style={{ 
              fontFamily: 'inherit',
              fontWeight: '800', 
              fontSize: '20px', 
              letterSpacing: '-0.7px',
              display: 'inline-flex',
              alignItems: 'baseline',
              lineHeight: 1
            }}>
              <span style={{ color: '#5F50A9', fontWeight: '800', display: 'inline-flex', alignItems: 'baseline' }}>
                <span style={{ marginRight: '-1.2px' }}>P</span>
                <span style={{ fontSize: '0.84em', letterSpacing: '-0.5px' }}>AW</span>
              </span>
              <span style={{ 
                color: '#2B2540',
                fontWeight: '800',
                display: 'inline-flex',
                alignItems: 'baseline'
              }}>
                <span style={{ marginRight: '-1.2px' }}>P</span>
                <span style={{ fontSize: '0.84em', letterSpacing: '-0.5px' }}>ASS</span>
              </span>
            </span>
          </div>
          <p style={{ fontSize: '13px', color: '#6A6480', margin: 0 }}>반려동물과 함께하는 완벽한 여행 설계</p>
          
          <div style={{ display: 'flex', gap: '16px', fontSize: '13px', margin: '10px 0', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center' }}>
            <Link 
              to="/support" 
              style={{ color: '#5A5470', textDecoration: 'none' }}
              onMouseOver={(e) => { e.currentTarget.style.color = '#2B2540'; }}
              onMouseOut={(e) => { e.currentTarget.style.color = '#5A5470'; }}
            >
              고객센터
            </Link>

            <span style={{ color: '#E3DAF1' }}>|</span>
            <a 
              href="mailto:pawpass.support@gmail.com" 
              style={{ color: '#5A5470', textDecoration: 'none' }}
              onMouseOver={(e) => { e.currentTarget.style.color = '#2B2540'; }}
              onMouseOut={(e) => { e.currentTarget.style.color = '#5A5470'; }}
            >
              제휴 및 문의하기
            </a>
            
            {user && (
              <>
                <span style={{ color: '#E3DAF1' }}>|</span>
                <button 
                  onClick={() => setShowWithdrawModal(true)}
                  style={{ 
                    background: 'none', 
                    border: 'none', 
                    padding: 0, 
                    color: '#5A5470', 
                    textDecoration: 'none', 
                    cursor: 'pointer',
                    fontSize: '13px',
                    fontFamily: 'inherit'
                  }}
                  onMouseOver={(e) => { e.currentTarget.style.color = '#2B2540'; }}
                  onMouseOut={(e) => { e.currentTarget.style.color = '#5A5470'; }}
                >
                  회원탈퇴
                </button>
              </>
            )}
          </div>

          <p style={{ fontSize: '12px', color: '#6A6480', margin: 0 }}>
            이메일: <a href="mailto:pawpass.support@gmail.com" style={{ color: '#5F50A9', textDecoration: 'none' }}>pawpass.support@gmail.com</a>
          </p>
          
          <p style={{ fontSize: '11px', color: '#6A6480', margin: '4px 0 0 0' }}>
            관광지 정보 출처: ⓒ한국관광공사 ⓒ한국문화정보원<br />
            © {new Date().getFullYear()} PawPass. All rights reserved.
          </p>

        </div>
      </footer>

      {/* 화면 중앙 회원탈퇴 모달 */}
      {showWithdrawModal && (
        <div 
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(43, 37, 64, 0.5)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 99999,
            padding: '20px',
            boxSizing: 'border-box'
          }}
          onClick={() => !isProcessing && setShowWithdrawModal(false)}
        >
          <div 
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '28px',
              border: '1.5px solid rgba(255,255,255,.95)',
              maxWidth: '420px',
              width: '100%',
              padding: '32px 24px',
              textAlign: 'center',
              boxShadow: '0 10px 30px rgba(95, 80, 169, 0.14)',
              position: 'relative',
              animation: 'modalFadeIn 0.2s ease'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <style>{`
              @keyframes modalFadeIn {
                from { opacity: 0; }
                to { opacity: 1; }
              }
              @media (prefers-reduced-motion: reduce) { div[style*="modalFadeIn"] { animation: none !important; } }
            `}</style>

            {/* 강아지 정면 일러스트 */}
            <FrontDogIllustration />

            <h3 style={{ fontSize: '20px', fontWeight: '800', color: '#2B2540', margin: '0 0 8px 0', letterSpacing: '-0.5px' }}>
              정말 PawPass를 떠나시겠어요?
            </h3>
            
            <p style={{ fontSize: '13.5px', color: '#5A5470', lineHeight: '1.6', margin: '0 0 24px 0', wordBreak: 'keep-all' }}>
              회원 탈퇴 시 등록하신 소중한 <strong style={{ color: '#2B2540' }}>반려동물 정보, 즐겨찾기 목록, 저장된 맞춤 동선</strong>이 모두 영구 삭제되며 복구할 수 없습니다.
            </p>

            {/* 액션 버튼 그룹 */}
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setShowWithdrawModal(false)}
                disabled={isProcessing}
                style={{
                  flex: 1.2,
                  padding: '13px 0',
                  backgroundColor: '#5F50A9',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '12px',
                  minHeight: '44px',
                  fontSize: '14px',
                  fontWeight: '700',
                  cursor: isProcessing ? 'not-allowed' : 'pointer',
                  transition: 'box-shadow 0.2s ease'
                }}
                onMouseOver={(e) => !isProcessing && (e.currentTarget.style.boxShadow = '0 6px 20px rgba(95,80,169,.14)')}
                onMouseOut={(e) => !isProcessing && (e.currentTarget.style.boxShadow = 'none')}
              >
                계속 함께하기
              </button>

              <button
                type="button"
                onClick={handleConfirmWithdraw}
                disabled={isProcessing}
                style={{
                  flex: 0.8,
                  padding: '13px 0',
                  backgroundColor: '#FDE3E3',
                  color: '#A32222',
                  border: 'none',
                  borderRadius: '12px',
                  minHeight: '44px',
                  fontSize: '13.5px',
                  fontWeight: '700',
                  cursor: isProcessing ? 'not-allowed' : 'pointer',
                  transition: 'all 0.2s ease'
                }}
                onMouseOver={(e) => !isProcessing && (e.currentTarget.style.backgroundColor = '#F9CFCF')}
                onMouseOut={(e) => !isProcessing && (e.currentTarget.style.backgroundColor = '#FDE3E3')}
              >
                {isProcessing ? '처리 중...' : '탈퇴하기'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default Footer;

