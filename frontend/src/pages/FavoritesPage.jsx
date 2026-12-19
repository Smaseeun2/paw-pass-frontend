import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { updateUserRoutes } from '../services/api';
import { toast } from '../utils/toast';
import { useFavoritesContext as useFavorites } from '../contexts/FavoritesContext';
import LazyImage from '../components/LazyImage';

// 개별 즐겨찾기 카드 (가로형: 좌측 이미지 + 우측 정보/액션)
function FavoriteCard({ spot, included, onToggleInclude, onRemove }) {
  const navigate = useNavigate();
  const spotId = spot.content_id || spot.contentId || spot.id;
  const spotSource = spot.source || 'tourapi';

  const spotName = spot.title || spot.name || '장소명 없음';
  const spotAddress = spot.addr || spot.address || spot.addr1 || '주소 정보 없음';
  const imageUrl = spot.imageUrl || spot.image || spot.firstimage || '';
  const matchStatus = spot.matchStatus || spot.match_status || '';
  const categoryLabel = spot.category_name || spot.categoryName || spot.partName || spot.part_name || '';

  const displaySpot = {
    ...spot,
    image: imageUrl,
    name: spotName,
    title: spotName,
    address: spotAddress,
    addr: spotAddress
  };

  const goDetail = () => navigate(`/detail/${spotId}?source=${spotSource}`, {
    state: { previewImage: imageUrl }
  });

  return (
    <article
      className="favorite-spot-card"
      onClick={goDetail}
      style={{
        borderRadius: '28px',
        backgroundColor: 'rgba(255,255,255,.82)',
        cursor: 'pointer',
        border: '1.5px solid rgba(255,255,255,.95)',
        boxShadow: '0 10px 30px rgba(95,80,169,.07)',
        padding: '10px',
        transition: 'box-shadow 0.25s ease',
        display: 'flex',
        gap: '16px',
        alignItems: 'stretch',
        position: 'relative'
      }}
      onMouseOver={(e) => { e.currentTarget.style.boxShadow = '0 16px 40px rgba(95,80,169,.14)'; }}
      onMouseOut={(e) => { e.currentTarget.style.boxShadow = '0 10px 30px rgba(95,80,169,.07)'; }}
    >
      <div style={{ flex: '0 0 120px', minHeight: '120px', borderRadius: '20px', backgroundColor: '#F3EEFA', overflow: 'hidden', position: 'relative' }}>
        <LazyImage
          spot={displaySpot}
          fallback={<span style={{ color: '#6A6480', fontSize: '12px', fontWeight: '700' }}>준비중</span>}
        />
      </div>

      <div style={{ flex: 1, minWidth: 0, padding: '6px 6px 6px 0', textAlign: 'left', display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minHeight: '18px' }}>
          {categoryLabel && <span style={{ fontSize: '12px', fontWeight: '700', color: '#5F50A9' }}>{categoryLabel}</span>}
          {matchStatus && (
            <span style={{
              fontSize: '11.5px', padding: '2px 8px', borderRadius: '999px', fontWeight: '700',
              backgroundColor: matchStatus === '가능' ? '#DDF5E8' : matchStatus === '조건부 가능' || matchStatus === '조건부' ? '#FFF1C9' : '#FDE3E3',
              color: matchStatus === '가능' ? '#17653F' : matchStatus === '조건부 가능' || matchStatus === '조건부' ? '#7A4E00' : '#A32222'
            }}>
              {matchStatus}
            </span>
          )}
        </div>
        <h3 style={{ margin: '2px 0 4px', fontSize: '18px', fontWeight: '700', letterSpacing: '-.4px', color: '#2B2540', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {spotName}
        </h3>
        <span style={{ fontSize: '13px', color: '#6A6480', fontWeight: '500', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {spotAddress}
        </span>
        <div style={{ marginTop: 'auto', paddingTop: '12px', display: 'flex', gap: '8px', alignItems: 'center', justifyContent: 'space-between' }}>
          <button
            type="button"
            aria-pressed={included}
            onClick={(e) => { e.stopPropagation(); onToggleInclude(); }}
            style={{
              minHeight: '44px', borderRadius: '12px', padding: '0 14px', fontSize: '13px', fontWeight: '700', cursor: 'pointer',
              border: `1.5px solid ${included ? '#5F50A9' : '#E3DAF1'}`,
              backgroundColor: included ? '#F3EEFA' : '#fff',
              color: included ? '#3F3480' : '#4A4560'
            }}
          >
            {included ? '동선에 포함' : '동선에서 제외'}
          </button>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onRemove(spotId); }}
            aria-label={`${spotName} 즐겨찾기 삭제`}
            style={{ minHeight: '44px', border: 0, background: 'transparent', color: '#6A6480', fontSize: '13px', fontWeight: '700', cursor: 'pointer', padding: '0 8px' }}
          >
            삭제
          </button>
        </div>
      </div>
    </article>
  );
}

const getSpotId = (spot) => spot.content_id || spot.contentId || spot.id;

// 현재 로그인된 유저의 동선 스토리지 키 (DetailPage / MapPage 와 동일 규칙)
const getRouteStorageKey = () => {
  try {
    const saved = localStorage.getItem('paw_pass_user');
    const user = saved ? JSON.parse(saved) : null;
    const email = user?.email || user?.id || null;
    return email ? `paw_pass_routes_${email}` : 'paw_pass_routes_guest';
  } catch {
    return 'paw_pass_routes_guest';
  }
};

function FavoritesPage() {
  const { favorites, removeFavorite } = useFavorites();
  const navigate = useNavigate();
  // 동선에서 제외된 장소 id 모음 (기본: 전부 포함)
  const [excluded, setExcluded] = useState({});
  const [isBuilding, setIsBuilding] = useState(false);

  const includedSpots = favorites.filter((spot) => !excluded[String(getSpotId(spot))]);
  const includedCount = includedSpots.length;

  const toggleInclude = (spotId) => {
    const key = String(spotId);
    setExcluded((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // 포함된 즐겨찾기를 동선(localStorage + PUT /routes)에 추가한 뒤 여행 동선 페이지로 이동
  const handleBuildRoute = async () => {
    if (includedCount === 0 || isBuilding) return;
    setIsBuilding(true);
    try {
      const storageKey = getRouteStorageKey();
      let saved = [];
      try {
        saved = JSON.parse(localStorage.getItem(storageKey) || '[]');
      } catch {
        saved = [];
      }

      const merged = [...saved];
      let skippedNoCoord = 0;
      let skippedLimit = 0;
      includedSpots.forEach((spot) => {
        const spotId = String(getSpotId(spot));
        if (merged.some((item) => String(item.id || item.contentId || item.content_id) === spotId)) return;
        const lat = Number(spot.lat || spot.map_y || spot.mapy || spot.latitude);
        const lng = Number(spot.lng || spot.map_x || spot.mapx || spot.longitude);
        if (isNaN(lat) || isNaN(lng) || lat === 0 || lng === 0) {
          skippedNoCoord += 1;
          return;
        }
        if (merged.length >= 8) {
          skippedLimit += 1;
          return;
        }
        const name = spot.title || spot.name || '장소명 없음';
        merged.push({
          id: spotId,
          contentId: spotId,
          content_id: spotId,
          name,
          title: name,
          address: spot.addr || spot.address || spot.addr1 || '',
          lat,
          lng,
          imageUrl: spot.imageUrl || spot.image || spot.firstimage || '',
          source: spot.source || 'tourapi'
        });
      });

      localStorage.setItem(storageKey, JSON.stringify(merged));
      if (localStorage.getItem('paw_pass_access_token')) {
        try {
          await updateUserRoutes(merged);
        } catch (err) {
          console.error('동선 저장 중 오류 발생:', err);
          toast.error('동선 동기화 중 오류가 발생했습니다.');
        }
      }
      if (skippedLimit > 0) toast.warning('동선은 최대 8개까지 추가할 수 있어 일부는 담지 못했어요.');
      if (skippedNoCoord > 0) toast.warning(`위치 정보가 없는 ${skippedNoCoord}곳은 동선에 담지 못했어요.`);
      navigate('/map');
    } finally {
      setIsBuilding(false);
    }
  };

  return (
    <>
      <div className="pawpass-favorites-container" style={{ padding: '40px 28px 80px', maxWidth: '1240px', boxSizing: 'border-box', margin: '0 auto', position: 'relative', zIndex: 1 }}>
        <style>{`
          @keyframes fav-rise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
          .fav-r1{animation:fav-rise .6s .05s both cubic-bezier(.2,.7,.2,1)}
          .fav-r2{animation:fav-rise .6s .15s both cubic-bezier(.2,.7,.2,1)}
          .fav-r3{animation:fav-rise .6s .25s both cubic-bezier(.2,.7,.2,1)}
          .favorite-spot-card:focus-visible,.favorites-empty-btn:focus-visible,.pawpass-favorites-container button:focus-visible{outline:3px solid #F79DC4;outline-offset:2px}
          .favorite-spots-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}
          @media (max-width:860px){.favorite-spots-grid{grid-template-columns:minmax(0,1fr)}}
          @media (prefers-reduced-motion:reduce){.fav-r1,.fav-r2,.fav-r3{animation:none}.favorite-spot-card{transition:none !important}}
        `}</style>

        <div className="favorites-header-banner fav-r1" style={{ textAlign: 'left', marginBottom: '24px' }}>
          <h1 className="favorites-header-title" style={{ fontSize: '32px', fontWeight: '800', color: '#2B2540', margin: '0 0 6px 0', letterSpacing: '-1px', wordBreak: 'keep-all', lineHeight: '1.3' }}>
            즐겨찾기
          </h1>
          <p className="favorites-header-desc" style={{ fontSize: '15px', color: '#5A5470', margin: 0, fontWeight: 500, wordBreak: 'keep-all', lineHeight: '1.6' }}>
            마음에 든 곳을 모아두고, 골라서 여행 동선으로 만들어보세요.
          </p>
        </div>

        {favorites.length > 0 ? (
          <>
            <div className="favorite-spots-grid fav-r2">
              {favorites.map((spot, index) => {
                const spotId = getSpotId(spot);
                return (
                  <FavoriteCard
                    key={spotId ? `${spotId}-${index}` : index}
                    spot={spot}
                    included={!excluded[String(spotId)]}
                    onToggleInclude={() => toggleInclude(spotId)}
                    onRemove={removeFavorite}
                  />
                );
              })}
            </div>

            <div className="fav-r3" style={{
              marginTop: '22px', backgroundColor: '#2B2540', border: '1.5px solid #2B2540', borderRadius: '28px',
              boxShadow: '0 10px 30px rgba(95,80,169,.07)', padding: '22px 28px', display: 'flex', flexWrap: 'wrap',
              gap: '16px', alignItems: 'center', justifyContent: 'space-between', color: '#fff'
            }}>
              <span style={{ fontSize: '17px', fontWeight: '700' }}>{includedCount}곳을 여행 동선에 담을 수 있어요</span>
              <button
                type="button"
                onClick={handleBuildRoute}
                disabled={includedCount === 0 || isBuilding}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: '8px', minHeight: '48px', boxSizing: 'border-box',
                  padding: '0 22px', borderRadius: '14px', border: 0, backgroundColor: '#fff', color: '#2B2540',
                  fontSize: '15px', fontWeight: '700', cursor: includedCount === 0 ? 'not-allowed' : 'pointer',
                  opacity: includedCount === 0 ? 0.5 : 1
                }}
              >
                {isBuilding ? '담는 중...' : '여행 동선 만들기'}
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#2B2540" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
              </button>
            </div>
          </>
        ) : (
          <div style={{
            textAlign: 'center', padding: '48px 20px', backgroundColor: 'rgba(255,255,255,.82)', borderRadius: '28px',
            maxWidth: '480px', margin: '0 auto', border: '1.5px solid rgba(255,255,255,.95)', boxShadow: '0 10px 30px rgba(95,80,169,.07)'
          }}>
            <p style={{ fontSize: '17px', fontWeight: '800', color: '#2B2540', margin: '0 0 6px 0' }}>아직 즐겨찾기한 곳이 없어요.</p>
            <p style={{ fontSize: '13.5px', color: '#5A5470', margin: '0 0 22px 0', wordBreak: 'keep-all', lineHeight: '1.45' }}>관광지 탐색이나 상세 페이지에서 하트를 눌러 추가해 보세요!</p>
            <button
              type="button"
              className="favorites-empty-btn"
              onClick={() => navigate('/search')}
              style={{ padding: '12px 26px', minHeight: '44px', backgroundColor: '#5F50A9', color: '#ffffff', border: 'none', borderRadius: '12px', cursor: 'pointer', fontWeight: '800', fontSize: '14px' }}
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
