import { useNavigate } from 'react-router-dom';
import { useFavoritesContext as useFavorites } from '../contexts/FavoritesContext';
import LazyImage from '../components/LazyImage';

// 개별 즐겨찾기 카드 (탐색 페이지 카드와 100% 동일한 규격 및 디자인)
function FavoriteCard({ spot, onRemove }) {
  const navigate = useNavigate();
  const spotId = spot.content_id || spot.contentId || spot.id;
  const spotSource = spot.source || 'tourapi';

  // GET /favorites 응답에 포함된 title, addr을 직접 활용 (불필요한 /tours/{contentId} 재호출 제거)
  const spotName = spot.title || spot.name || '장소명 없음';
  const spotAddress = spot.addr || spot.address || spot.addr1 || '주소 정보 없음';
  const imageUrl = spot.imageUrl || spot.image || spot.firstimage || '';
  const matchStatus = spot.matchStatus || spot.match_status || '';
  
  // LazyImage 및 지도 연동에 넘겨줄 객체
  const displaySpot = {
    ...spot,
    image: imageUrl,
    name: spotName,
    title: spotName,
    address: spotAddress,
    addr: spotAddress
  };

  const lat = Number(displaySpot.lat || displaySpot.map_y || displaySpot.mapy || displaySpot.latitude);
  const lng = Number(displaySpot.lng || displaySpot.map_x || displaySpot.mapx || displaySpot.longitude);
  const kakaoMapUrl = (!isNaN(lat) && !isNaN(lng) && lat !== 0 && lng !== 0)
    ? `https://map.kakao.com/link/map/${encodeURIComponent(spotName)},${lat},${lng}`
    : `https://map.kakao.com/link/search/${encodeURIComponent(spotAddress !== '주소 정보 없음' ? spotAddress : spotName)}`;

  const naverMapUrl = `https://map.naver.com/p/search/${encodeURIComponent(spotName !== '장소명 없음' ? spotName : spotAddress)}`;

  return (
    <div 
      className="favorite-spot-card"
      onClick={() => navigate(`/detail/${spotId}?source=${spotSource}`, {
        state: { previewImage: imageUrl }
      })}
      style={{ 
        borderRadius: '20px', 
        backgroundColor: '#ffffff', 
        cursor: 'pointer', 
        border: '1.5px solid #EEE8F7',
        boxShadow: 'none', 
        padding: '16px', 
        transition: 'box-shadow 0.2s ease',
        display: 'flex', 
        flexDirection: 'column', 
        justifyContent: 'space-between',
        position: 'relative'
      }}
      onMouseOver={(e) => { 
        e.currentTarget.style.boxShadow = '0 6px 20px rgba(95,80,169,.14)'; 
      }}
      onMouseOut={(e) => { 
        e.currentTarget.style.boxShadow = 'none'; 
      }}
    >
      <div>
        <div style={{ 
          position: 'relative', 
          width: '100%', 
          height: '208px', 
          backgroundColor: '#F3EEFA', 
          borderRadius: '14px', 
          marginBottom: '16px', 
          display: 'flex', 
          flexDirection: 'column', 
          alignItems: 'center', 
          justifyContent: 'center', 
          overflow: 'hidden' 
        }}>
          <LazyImage 
            spot={displaySpot} 
            fallback={
              <div style={{ color: '#6A6480', fontSize: '13px', fontWeight: '700', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                                <span>대표 이미지 준비중</span>
              </div>
            } 
          />
          <button
            type="button"
            className="spot-card-favorite-btn"
            onClick={(e) => { 
              e.stopPropagation(); 
              onRemove(spotId); 
            }}
            style={{ 
              position: 'absolute', 
              top: '12px', 
              right: '12px', 
              backgroundColor: 'rgba(255, 255, 255, 0.92)', 
              backdropFilter: 'blur(4px)',
              WebkitBackdropFilter: 'blur(4px)',
              borderRadius: '50%', 
              width: '36px', 
              height: '36px', 
              minWidth: '36px',
              minHeight: '36px',
              maxWidth: '36px',
              maxHeight: '36px',
              padding: 0,
              cursor: 'pointer', 
              zIndex: 10,
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              fontSize: '18px',
              lineHeight: 1,
              border: '1.5px solid #EEE8F7',
              boxShadow: 'none'
            }}
            title="즐겨찾기 해제"
            aria-label="즐겨찾기 해제"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="#F472B6" stroke="#E0569A" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 2.7 4.8 6.2 4.8c2 0 3.4 1.1 4.3 2.4.4.5.6.8 1.5.8.9 0 1.1-.3 1.5-.8.9-1.3 2.3-2.4 4.3-2.4 3.5 0 5.3 3.6 3.8 7C19.5 16.4 12 21 12 21z"/></svg>
          </button>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '4px' }}>
          <div style={{ flex: 1, minWidth: 0, paddingRight: '6px' }}>
            <h4 style={{ margin: 0, fontSize: '17px', fontWeight: '800', color: '#2B2540', marginBottom: '4px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', letterSpacing: '-0.3px' }}>
              {spotName}
            </h4>
          </div>
          {matchStatus && (
            <span style={{ 
              fontSize: '12.5px', padding: '4px 8px', borderRadius: '999px', fontWeight: '700', 
              backgroundColor: matchStatus === '가능' ? '#DDF5E8' : matchStatus === '조건부 가능' || matchStatus === '조건부' ? '#FFF1C9' : '#FDE3E3', 
              color: matchStatus === '가능' ? '#17653F' : matchStatus === '조건부 가능' || matchStatus === '조건부' ? '#7A4E00' : '#A32222',
              flexShrink: 0
            }}>
              {matchStatus}
            </span>
          )}
        </div>

        <p style={{ margin: '0 0 12px 0', fontSize: '13.5px', color: '#6A6480', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {spotAddress}
        </p>
      </div>

      {/* 카드 하단 액션 (자세히 보기 + 지도 링크 버튼 그룹) */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '16px' }}>
        <span style={{ color: '#5F50A9', fontSize: '13px', fontWeight: '800' }}>자세히 보기 →</span>
        <div style={{ display: 'flex', gap: '6px' }}>
          <a 
            href={kakaoMapUrl} 
            target="_blank" 
            rel="noreferrer" 
            onClick={(e) => e.stopPropagation()}
            style={{ 
              display: 'inline-block', padding: '6px 12px', 
              backgroundColor: '#fff', border: '1.5px solid #E3DAF1', color: '#4A4560', borderRadius: '12px', 
              fontSize: '12.5px', fontWeight: '700', textDecoration: 'none', 
              boxSizing: 'border-box' 
            }}
          >
            카카오맵 ↗
          </a>
          <a 
            href={naverMapUrl} 
            target="_blank" 
            rel="noreferrer" 
            onClick={(e) => e.stopPropagation()}
            style={{ 
              display: 'inline-block', padding: '6px 12px', 
              backgroundColor: '#fff', border: '1.5px solid #E3DAF1', color: '#4A4560', borderRadius: '12px', 
              fontSize: '12.5px', fontWeight: '700', textDecoration: 'none', 
              boxSizing: 'border-box' 
            }}
          >
            네이버 지도 ↗
          </a>
        </div>
      </div>
    </div>
  );
}

function FavoritesPage() {
  const { favorites, removeFavorite } = useFavorites();
  const navigate = useNavigate();

  return (
    <>
      <div className="pawpass-favorites-container" style={{ padding: '36px 20px 60px 20px', maxWidth: '1200px', margin: '0 auto', position: 'relative', zIndex: 1 }}>
        
        {/* 상단 모던 히어로 카드 배너 */}
        <div 
          className="favorites-header-banner"
          style={{ 
            textAlign: 'center', 
            padding: '28px 20px 24px 20px', 
            marginBottom: '24px',
            position: 'relative',
            boxSizing: 'border-box'
          }}
        >
          <h1 
            className="favorites-header-title"
            style={{ fontSize: '32px', fontWeight: '800', color: '#2B2540', margin: '0 0 8px 0', letterSpacing: '-1px', wordBreak: 'keep-all', lineHeight: '1.3' }}
          >
            나의 즐겨찾기 목록
          </h1>
          <p 
            className="favorites-header-desc"
            style={{ fontSize: '15px', color: '#5A5470', margin: '0', wordBreak: 'keep-all', lineHeight: '1.55' }}
          >
            관심 있는 반려동물 동반 장소를 모아보고<br />
            나만의 맞춤 여행 계획을 완성해보세요.<br />
            <span style={{ display: 'inline-block', marginTop: '6px', fontSize: '13px', color: '#6A6480' }}>
              카드의 하트를 누르면 즐겨찾기에서 삭제됩니다.
            </span>
          </p>
        </div>

        {favorites.length > 0 ? (
          <div className="favorite-spots-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '24px' }}>
            {favorites.map((spot, index) => {
              const spotId = spot.content_id || spot.contentId || spot.id;
              return (
                <FavoriteCard 
                  key={spotId ? `${spotId}-${index}` : index} 
                  spot={spot} 
                  onRemove={removeFavorite} 
                />
              );
            })}
          </div>
        ) : (
          <div style={{ 
            textAlign: 'center', 
            padding: '60px 20px', 
            backgroundColor: '#ffffff', 
            borderRadius: '20px', 
            maxWidth: '480px',
            margin: '0 auto',
            border: '1.5px solid #EEE8F7'
          }}>
            <p style={{ fontSize: '17px', fontWeight: '800', color: '#2B2540', margin: '0 0 6px 0' }}>즐겨찾기한 관광지가 없습니다.</p>
            <p style={{ fontSize: '13.5px', color: '#5A5470', margin: '0 0 22px 0', wordBreak: 'keep-all', lineHeight: '1.45' }}>관광지 탐색이나 상세 페이지에서 하트를 눌러 추가해 보세요!</p>
            <button 
              type="button"
              onClick={() => navigate('/search')}
              style={{ 
                padding: '12px 26px', 
                minHeight: '44px',
                backgroundColor: '#5F50A9', 
                color: '#ffffff', 
                border: 'none', 
                borderRadius: '12px', 
                cursor: 'pointer', 
                fontWeight: '800',
                fontSize: '14px',
                transition: 'box-shadow 0.2s'
              }}
              onMouseOver={(e) => { e.currentTarget.style.boxShadow = '0 6px 20px rgba(95,80,169,.14)'; }}
              onMouseOut={(e) => { e.currentTarget.style.boxShadow = 'none'; }}
            >
              관광지 탐색하러 가기 →
            </button>
          </div>
        )}
      </div>
    </>
  );
}

export default FavoritesPage;