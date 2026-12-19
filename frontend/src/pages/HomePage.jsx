// src/pages/HomePage.jsx
import { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFavoritesContext as useFavorites } from '../contexts/FavoritesContext';
import { fetchPetsFromDB, fetchExploreSpots } from '../services/api';
import LazyImage from '../components/LazyImage';
import { loadKakaoMapSdk } from '../utils/kakaoMapLoader';
import { toast } from '../utils/toast';
import { REGION_OPTIONS, findRegion } from '../constants/regions';
import { CATEGORY_OPTIONS } from '../constants/categories';

const HOME_CATEGORIES = [
  { name: '자연/풍경', val: 'NATURE', img: 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=400&q=80' },
  { name: '카페', val: 'CAFE', img: 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=400&q=80' },
  { name: '음식점/식당', val: 'FOOD', img: 'https://images.unsplash.com/photo-1544148103-0773bf10d330?auto=format&fit=crop&w=400&q=80' },
  { name: '문화/예술', val: 'CULTURE', img: 'https://images.unsplash.com/photo-1518998053901-5348d3961a04?auto=format&fit=crop&w=400&q=80' },
  { name: '숙박시설', val: 'STAY', img: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=400&q=80' },
  { name: '동물병원', val: 'HOSPITAL', img: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=400&q=80' }
];

// 체중 시뮬레이터용 예시 장소 (실제 데이터 아님, 저장되지 않음)
const SAMPLE_SPOTS = [
  { name: '멍멍이 정원', max: 10 },
  { name: '댕댕이 카페', max: 7 },
  { name: '반려동물 문화센터', max: 15 }
];

const VERDICTS = {
  ok: { label: '가능', bg: '#DDF5E8', fg: '#17653F' },
  cond: { label: '조건부', bg: '#FFF1C9', fg: '#7A4E00' },
  no: { label: '불가', bg: '#FDE3E3', fg: '#A32222' }
};

const getWeightVerdict = (weight, max) => {
  if (weight <= max) return VERDICTS.ok;
  if (weight <= max + 5) return VERDICTS.cond;
  return VERDICTS.no;
};

function HomePage() {
  const navigate = useNavigate();
  const { toggleFavorite, isFavorite } = useFavorites();

  const [user] = useState(() => {
    try {
      const saved = localStorage.getItem('paw_pass_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [recommendedSpots, setRecommendedSpots] = useState([]);
  const [isLoadingSpots, setIsLoadingSpots] = useState(false);

  const [myPets, setMyPets] = useState([]);
  const [selectedPetIds, setSelectedPetIds] = useState([]);

  const [keyword, setKeyword] = useState('');
  const [selectedRegionCode, setSelectedRegionCode] = useState('');
  const [selectedRegionName, setSelectedRegionName] = useState('');
  const [selectedType, setSelectedType] = useState('');
  const [selectedTypeName, setSelectedTypeName] = useState('');

  const [petCounts, setPetCounts] = useState({
    small: 0,
    medium: 0,
    large: 0
  });

  const [activeDropdown, setActiveDropdown] = useState(null);
  const [weightOverride, setWeightOverride] = useState(null);
  const [isLocating, setIsLocating] = useState(false);
  const [showLocationModal, setShowLocationModal] = useState(false);
  const dropdownRef = useRef(null);

  // 📍 GPS 기반 현재 내 위치 검색 & 탐색 페이지 이동 핸들러
  const handleCurrentLocationSearch = useCallback(() => {
    if (!navigator.geolocation) {
      toast.error('현재 브라우저에서 위치 정보를 지원하지 않습니다.');
      setShowLocationModal(false);
      return;
    }

    setIsLocating(true);
    toast.info('현재 위치를 확인 중입니다...');

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;

        try {
          await loadKakaoMapSdk();
          const kakao = window.kakao;
          if (kakao && kakao.maps && kakao.maps.services) {
            const geocoder = new kakao.maps.services.Geocoder();
            geocoder.coord2RegionCode(lng, lat, (result, status) => {
              setIsLocating(false);
              setShowLocationModal(false);
              setActiveDropdown(null);

              if (status === kakao.maps.services.Status.OK && result && result.length > 0) {
                const regionInfo = result.find(r => r.region_type === 'H') || result[0];
                const region1Name = regionInfo.region_1depth_name || '';
                const matched = findRegion(region1Name);

                setSelectedRegionCode(matched.code);
                setSelectedRegionName(matched.label);

                toast.success(`현재 위치(${regionInfo.address_name || matched.fullName}) 기준으로 관광지를 탐색합니다.`);

                navigate('/search', {
                  state: {
                    regionCode: matched.code,
                    region: matched.label,
                    category: selectedType,
                    selectedPetIds,
                    keyword: keyword.trim()
                  }
                });
              } else {
                toast.info('내 위치를 확인했습니다.');
                navigate('/search', {
                  state: {
                    category: selectedType,
                    selectedPetIds,
                    keyword: keyword.trim()
                  }
                });
              }
            });
          } else {
            setIsLocating(false);
            setShowLocationModal(false);
            setActiveDropdown(null);
          }
        } catch (err) {
          console.error('위치 지오코딩 실패:', err);
          setIsLocating(false);
          setShowLocationModal(false);
          setActiveDropdown(null);
        }
      },
      (err) => {
        setIsLocating(false);
        setShowLocationModal(false);
        console.warn('위치 권한 오류:', err);
        if (err.code === 1) {
          toast.error('위치 권한이 차단되었습니다. 브라우저 위치 권한을 허용해주세요.');
        } else {
          toast.error('위치 정보를 가져올 수 없습니다. 다시 시도해주세요.');
        }
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
    );
  }, [selectedType, selectedPetIds, keyword, navigate]);

  // 1. 로그인 유저 반려동물 로드 및 대표 펫 자동 지정 (폴백 처리 포함)
  useEffect(() => {
    const loadUserPets = async () => {
      const token = localStorage.getItem('paw_pass_access_token');
      if (user && token) {
        try {
          const res = await fetchPetsFromDB();
          const serverPets = Array.isArray(res) ? res : (res?.data || []);
          setMyPets(serverPets);

          if (serverPets.length > 0) {
            const representativePet = serverPets.find(p => p.isPrimary || p.is_primary || p.isRepresentative || p.is_representative) || serverPets[0];
            if (representativePet) {
              setSelectedPetIds(prev => (prev.length === 0 ? [representativePet.id] : prev));
            }
          }
        } catch {
          setMyPets([]);
        }
      } else {
        try {
          const guestPets = JSON.parse(localStorage.getItem('paw_pass_pets_guest') || '[]');
          setMyPets(guestPets);
          
          if (guestPets.length > 0) {
            const representativePet = guestPets.find(p => p.isPrimary || p.is_primary || p.isRepresentative || p.is_representative) || guestPets[0];
            if (representativePet) {
              setSelectedPetIds(prev => (prev.length === 0 ? [representativePet.id] : prev));
            }
          }
        } catch {
          setMyPets([]);
          setSelectedPetIds([]);
        }
      }
    };
    loadUserPets();
  }, [user]);

  // 2. 실시간 추천 관광지 6개 로드 (대표 펫 ID가 있으면 펫 맞춤 파라미터 함께 전달)
  useEffect(() => {
    const loadTopSpots = async () => {
      setIsLoadingSpots(true);
      try {
        const data = await fetchExploreSpots({ page: 1, petIds: selectedPetIds });
        const rawSpots = Array.isArray(data) ? data : (data?.data || []);

        const mapped = rawSpots.slice(0, 6).map((spot) => {
          const spotId = String(spot.id || spot.content_id);
          const rawMatch = spot.match_status || spot.matchStatus;
          // 로그아웃 상태이거나 펫 정보가 없으면 '동반 확인 필요'로 표기
          const assignedMatchStatus = (selectedPetIds.length > 0) && rawMatch ? rawMatch : '동반 확인 필요';

          return {
            id: spotId,
            name: spot.title || spot.name || '장소명 없음',
            address: spot.addr || spot.address || '주소 정보 없음',
            imageUrl: spot.image || spot.imageUrl || spot.first_image || '',
            imageAttribution: spot.image_attribution || '',
            tel: spot.tel || '정보 미제공',
            source: spot.source || 'tourapi',
            matchStatus: assignedMatchStatus,
            matchReason: spot.match_reason || '',
            matchRawText: spot.match_raw_text || ''
          };
        });

        setRecommendedSpots(mapped);
      } catch (err) {
        console.warn('홈 추천 장소 로드 실패:', err);
        setRecommendedSpots([]);
      } finally {
        setIsLoadingSpots(false);
      }
    };

    loadTopSpots();
  }, [selectedPetIds]);

  const [randomPlaceholder, setRandomPlaceholder] = useState('예: 남이섬');

  // API로부터 로드된 실제 관광지 이름들을 기반으로 랜덤 플레이스홀더 순환
  useEffect(() => {
    const defaultList = ['남이섬', '해운대해수욕장', '순천만국가정원', '아침고요수목원', '스타필드 하남', '안면도자연휴양림', '경포대'];
    let spotNames = defaultList;

    if (recommendedSpots && recommendedSpots.length > 0) {
      const apiNames = recommendedSpots
        .map(s => s.name)
        .filter(n => n && n !== '장소명 없음' && n.trim().length > 1);
      if (apiNames.length > 0) {
        spotNames = apiNames;
      }
    }

    let currentIndex = Math.floor(Math.random() * spotNames.length);
    const first = setTimeout(() => {
      setRandomPlaceholder(`예: ${spotNames[currentIndex]}`);
    }, 0);

    const timer = setInterval(() => {
      currentIndex = (currentIndex + 1) % spotNames.length;
      setRandomPlaceholder(`예: ${spotNames[currentIndex]}`);
    }, 3500);

    return () => { clearTimeout(first); clearInterval(timer); };
  }, [recommendedSpots]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setActiveDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearch = () => {
    const targetRegionObj = REGION_OPTIONS.find(r => r.code === selectedRegionCode);
    const regionName = targetRegionObj && targetRegionObj.code !== '' ? targetRegionObj.label : '';

    // 비로그인 크기 힌트 계산 (로그인 유저는 petId 기반이므로 힌트 불필요)
    let guestSizeHint = '';
    if (selectedPetIds.length === 0) {
      if (petCounts.large > 0) guestSizeHint = 'large';
      else if (petCounts.medium > 0) guestSizeHint = 'medium';
      else if (petCounts.small > 0) guestSizeHint = 'small';
    }

    navigate('/search', { 
      state: { 
        keyword: keyword.trim(), 
        regionCode: selectedRegionCode,
        region: regionName, 
        type: selectedType, 
        selectedPetIds,
        petCounts,
        guestSizeHint
      } 
    });
  };

  // 체중 시뮬레이터: 선택된 첫 반려동물의 체중을 초기값으로 사용 (없으면 5kg)
  const simPet = myPets.find(p => selectedPetIds.map(String).includes(String(p.id))) || myPets[0];
  const petWeightNum = parseFloat(simPet?.weight);
  const baseWeight = petWeightNum > 0 ? Math.min(30, Math.max(1, Math.round(petWeightNum * 2) / 2)) : 5;
  const weightValue = weightOverride && weightOverride.base === baseWeight ? weightOverride.value : baseWeight;
  const simPetName = simPet?.name || '우리 아이';
  const featuredSpot = recommendedSpots.find((sp) => sp.matchStatus === '가능' && sp.imageUrl)
    || recommendedSpots.find((sp) => sp.imageUrl)
    || recommendedSpots[0];
  const openSpot = (spot) => {
    const petIdsQuery = selectedPetIds?.length > 0 ? `&petIds=${selectedPetIds.join(',')}` : '';
    navigate(`/detail/${spot.id}?source=${spot.source}${petIdsQuery}`);
  };

  const handleCountChange =(size, delta, e) => {
    e.stopPropagation();
    setPetCounts(prev => ({ ...prev, [size]: Math.max(0, prev[size] + delta) }));
  };

  const handlePetToggle = (petId, e) => {
    e.stopPropagation();
    const targetIdStr = String(petId);
    setSelectedPetIds(prev => {
      const prevStrs = prev.map(String);
      const exists = prevStrs.includes(targetIdStr);
      return exists 
        ? prevStrs.filter(id => id !== targetIdStr) 
        : [...prevStrs, targetIdStr];
    });
  };

  const getPetFilterLabel = () => {
    const parts = [];
    if (myPets.length > 0 && selectedPetIds.length > 0) {
      const selectedIdsStr = selectedPetIds.map(String);
      const selectedNames = myPets
        .filter(p => selectedIdsStr.includes(String(p.id)))
        .map(p => p.name);
      if (selectedNames.length > 0) parts.push(selectedNames.join(', '));
    }
    const extraParts = [];
    if (petCounts.small > 0) extraParts.push(`소형 ${petCounts.small}`);
    if (petCounts.medium > 0) extraParts.push(`중형 ${petCounts.medium}`);
    if (petCounts.large > 0) extraParts.push(`대형 ${petCounts.large}`);
    if (extraParts.length > 0) parts.push(extraParts.join('+'));

    return parts.length > 0 ? parts.join(' + ') : '반려동물 선택';
  };

  const scrollToSearchBar = useCallback(() => {
    if (dropdownRef.current) {
      const isMobile = typeof window !== 'undefined' && window.innerWidth <= 768;
      const rect = dropdownRef.current.getBoundingClientRect();
      const currentScroll = window.pageYOffset || document.documentElement.scrollTop;

      if (isMobile) {
        // 📱 모바일: 기존 모바일 스크롤 유지
        const targetY = Math.max(0, rect.top + currentScroll - 70);
        window.scrollTo({ top: targetY, behavior: 'smooth' });
      } else {
        // 🖥️ 웹/데스크톱: 검색창이 화면 세로 정중앙에 정확히 오도록 계산
        const elementTop = rect.top + currentScroll;
        const elementHeight = rect.height;
        const viewportHeight = window.innerHeight;
        const targetY = Math.max(0, elementTop - (viewportHeight / 2) + (elementHeight / 2));

        const startY = currentScroll;
        const diff = targetY - startY;
        if (Math.abs(diff) < 2) return;

        // 부드럽고 여유로운 속도 (680ms 감속 애니메이션)
        let startTime = null;
        const duration = 680;

        const easeInOutCubic = (t) => {
          return t < 0.5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1;
        };

        const step = (currentTime) => {
          if (!startTime) startTime = currentTime;
          const progress = Math.min((currentTime - startTime) / duration, 1);
          const ease = easeInOutCubic(progress);

          window.scrollTo(0, startY + diff * ease);

          if (progress < 1) {
            window.requestAnimationFrame(step);
          }
        };

        window.requestAnimationFrame(step);
      }
    }
  }, []);

  return (
    <>
      <style>{`
        @keyframes homeRise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
        .home-r1 { animation: homeRise .6s .05s both cubic-bezier(.2,.7,.2,1); }
        .home-r2 { animation: homeRise .6s .2s both cubic-bezier(.2,.7,.2,1); }
        .home-r3 { animation: homeRise .6s .3s both cubic-bezier(.2,.7,.2,1); }
        .home-tile {
          background: rgba(255,255,255,.82);
          border: 1.5px solid rgba(255,255,255,.95);
          border-radius: 28px;
          box-shadow: 0 1px 0 rgba(255,255,255,.8) inset, 0 10px 30px rgba(95,80,169,.07);
        }
        .home-bento { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 18px; }
        .home-b4 { grid-column: span 4; } .home-b5 { grid-column: span 5; } .home-b7 { grid-column: span 7; }
        .home-b8 { grid-column: span 8; } .home-b12 { grid-column: span 12; }
        .home-cat-grid { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 12px; }
        @media (max-width: 900px) {
          .home-b4, .home-b5, .home-b7, .home-b8 { grid-column: span 12; }
          .home-cat-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
        }
        .home-range { -webkit-appearance: none; appearance: none; width: 100%; height: 8px; border-radius: 99px; outline: 0; margin: 0;
          background: linear-gradient(90deg, #5F50A9 0%, #5F50A9 var(--p), #E3DAF1 var(--p), #E3DAF1 100%); }
        .home-range::-webkit-slider-thumb { -webkit-appearance: none; width: 28px; height: 28px; border-radius: 50%; background: #fff; border: 3px solid #5F50A9; box-shadow: 0 2px 8px rgba(95,80,169,.3); cursor: grab; }
        .home-range::-moz-range-thumb { width: 22px; height: 22px; border-radius: 50%; background: #fff; border: 3px solid #5F50A9; cursor: grab; }
        .home-spot-card { transition: box-shadow .25s ease; }
        .home-spot-card:hover { box-shadow: 0 16px 40px rgba(95,80,169,.14); }
        @media (prefers-reduced-motion: reduce) {
          .home-r1, .home-r2, .home-r3 { animation: none; }
          .home-cat-tile, .home-spot-card { transition: none !important; }
        }
      `}</style>
      <div style={{ paddingBottom: '24px', position: 'relative', zIndex: 1 }}>

      {/* 1. 히어로 섹션 & 떠 있는 검색창 */}
      <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto', position: 'relative', zIndex: activeDropdown ? 200 : 1 }}>
        <div 
          className="hero-banner-container home-r1"
          style={{ 
            width: '100%', 
            height: '380px', 
            borderRadius: '28px', 
            backgroundImage: 'linear-gradient(to bottom, rgba(30, 20, 60, 0.32) 0%, rgba(0, 0, 0, 0.1) 40%, rgba(15, 23, 42, 0.35) 100%), url(/hero-banner.jpg)', 
            backgroundSize: 'cover', 
            backgroundPosition: 'center 30%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            padding: '0 56px',
            boxSizing: 'border-box',
            color: '#ffffff',
            position: 'relative',
            overflow: 'visible'
          }}
        >
          <h1 style={{ 
            fontSize: '42px', 
            fontWeight: '800', 
            lineHeight: '1.3', 
            letterSpacing: '-0.7px', 
            margin: '0 0 10px 0', 
            textAlign: 'center', 
            wordBreak: 'keep-all', 
            color: '#ffffff', 
            textShadow: '0 3px 18px rgba(0, 0, 0, 0.6), 0 1px 4px rgba(0, 0, 0, 0.4)'
          }}>
            우리 아이와 함께 여행을 떠나볼까요?
          </h1>
          <p style={{ 
            fontSize: '17px', 
            fontWeight: '500', 
            lineHeight: '1.5', 
            letterSpacing: '-0.25px', 
            margin: 0, 
            textAlign: 'center', 
            color: 'rgba(255, 255, 255, 0.95)', 
            textShadow: '0 2px 12px rgba(0, 0, 0, 0.6)'
          }}>
            우리 아이와 딱 맞는 여행지를 찾아보세요
          </p>
        
          {/* 플로팅 검색창 */}
          <div 
            ref={dropdownRef}
            className="modern-search-pill"
            onClick={scrollToSearchBar}
            style={{ 
              position: 'absolute',
              bottom: '-44px',
              left: '50%',
              transform: 'translateX(-50%)',
              backgroundColor: 'rgba(255, 255, 255, 0.94)',
              borderRadius: '24px',
              padding: '10px 10px 10px 16px',
              display: 'flex',
              alignItems: 'center',
              boxShadow: '0 16px 44px rgba(95, 80, 169, 0.14)',
              width: '94%',
              maxWidth: '1000px',
              border: '1.5px solid #ffffff',
              color: '#2B2540',
              boxSizing: 'border-box',
              cursor: 'pointer',
              zIndex: activeDropdown ? 300 : 10
            }}
          >
            <style>{`
              .search-segment-btn {
                padding: 8px 18px;
                border-radius: 12px;
                transition: background-color 0.2s cubic-bezier(0.4, 0, 0.2, 1);
                cursor: pointer;
                text-align: left;
              }
              .search-segment-btn:hover {
                background-color: #F3EEFA;
              }
              .search-dropdown-option {
                padding: 8px 4px;
                font-size: 13px;
                border-radius: 10px;
                cursor: pointer;
                text-align: center;
                transition: all 0.15s ease;
                user-select: none;
                background-color: transparent;
                color: #334155;
                font-weight: 600;
                display: flex;
                align-items: center;
                justify-content: center;
                box-sizing: border-box;
                width: 100%;
              }
              .search-dropdown-option:hover {
                background-color: #F3EEFA !important;
                color: #5F50A9 !important;
                font-weight: 700 !important;
              }
              .search-dropdown-option.selected {
                background-color: #5F50A9 !important;
                color: #ffffff !important;
                font-weight: 700 !important;
              }
              .search-dropdown-option.selected:hover {
                background-color: #4f4291 !important;
                color: #ffffff !important;
              }
              .search-dropdown-all-btn {
                grid-column: 1 / -1;
                padding: 8px 10px;
                font-size: 13px;
                border-radius: 10px;
                cursor: pointer;
                text-align: center;
                transition: all 0.15s ease;
                user-select: none;
                background-color: #f8fafc;
                color: #334155;
                font-weight: 600;
                display: flex;
                align-items: center;
                justify-content: center;
                box-sizing: border-box;
                width: 100%;
              }
              .search-dropdown-all-btn:hover {
                background-color: #F3EEFA !important;
                color: #5F50A9 !important;
                font-weight: 700 !important;
              }
              .search-dropdown-all-btn.selected {
                background-color: #5F50A9 !important;
                color: #ffffff !important;
                font-weight: 700 !important;
              }
              .search-dropdown-all-btn.selected:hover {
                background-color: #4f4291 !important;
                color: #ffffff !important;
              }
            `}</style>

            {/* 1. 키워드 / 여행지 */}
            <div 
              className="search-segment-btn"
              onClick={(e) => { e.stopPropagation(); scrollToSearchBar(); }}
              style={{ flex: 1.4, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '6px 14px' }}
            >
              <span style={{ fontSize: '12px', fontWeight: '700', color: '#6A6480', marginBottom: '3px' }}>
                키워드
              </span>
              <input 
                type="text" 
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                onClick={(e) => { e.stopPropagation(); }}
                onKeyDown={(e) => { if (e.key === 'Enter') handleSearch(); }}
                placeholder={randomPlaceholder}
                style={{ 
                  fontSize: '15.5px', 
                  fontWeight: '600', 
                  border: 'none', 
                  background: 'transparent', 
                  width: '100%', 
                  padding: '3px 0', 
                  color: '#2B2540', 
                  outline: 'none', 
                  boxSizing: 'border-box' 
                }}
              />
            </div>

            <div style={{ width: '1px', height: '38px', backgroundColor: '#EEE8F7', margin: '0 6px' }}></div>

            {/* 2. 지역 */}
            <div 
              className="search-segment-btn" 
              style={{ flex: 1, position: 'relative', zIndex: activeDropdown === 'region' ? 100 : 1 }} 
              onClick={(e) => { e.stopPropagation(); scrollToSearchBar(); setActiveDropdown(activeDropdown === 'region' ? null : 'region'); }}
            >
              <span style={{ fontSize: '12px', fontWeight: '700', color: '#6A6480', marginBottom: '3px', display: 'block' }}>
                지역
              </span>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                <span style={{ fontSize: '15.5px', fontWeight: '600', color: selectedRegionCode ? '#1e293b' : '#94a3b8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {selectedRegionName || '전체 지역'}
                </span>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M6 9l6 6 6-6"/>
                </svg>
              </div>
              
              {activeDropdown === 'region' && (
                <div style={{ position: 'absolute', top: '64px', left: 0, width: '280px', background: '#fff', border: '1.5px solid #EEE8F7', borderRadius: '16px', boxShadow: '0 6px 20px rgba(95, 80, 169, 0.14)', zIndex: 1000, padding: '10px', boxSizing: 'border-box' }}>
                  {/* 📍 현재 내 위치 GPS 버튼 */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveDropdown(null);
                      setShowLocationModal(true);
                    }}
                    disabled={isLocating}
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      marginBottom: '8px',
                      backgroundColor: '#F3EEFA',
                      color: '#5F50A9',
                      border: '1.5px solid rgba(95, 80, 169, 0.25)',
                      borderRadius: '12px',
                      fontSize: '13px',
                      fontWeight: '800',
                      cursor: isLocating ? 'wait' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                      transition: 'all 0.2s ease',
                      opacity: isLocating ? 0.7 : 1
                    }}
                    onMouseOver={(e) => { if (!isLocating) { e.currentTarget.style.backgroundColor = '#EAE1F7'; } }}
                    onMouseOut={(e) => { if (!isLocating) { e.currentTarget.style.backgroundColor = '#F3EEFA'; } }}
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>
                    <span>{isLocating ? '현재 위치 확인 중...' : '현재 내 위치로 검색'}</span>
                  </button>

                  <div style={{ height: '1px', backgroundColor: '#f1f5f9', marginBottom: '8px' }} />

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '4px' }}>
                    {REGION_OPTIONS.map(r => {
                      const isSelected = (!selectedRegionCode && !r.code) || (selectedRegionCode === r.code);
                      return (
                        <div 
                          key={r.code || 'all'}
                          onClick={(e) => { e.stopPropagation(); setSelectedRegionCode(r.code); setSelectedRegionName(r.code ? r.label : ''); setActiveDropdown(null); }}
                          className={`search-dropdown-option ${isSelected ? 'selected' : ''}`}
                        >
                          {r.label}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div style={{ width: '1px', height: '38px', backgroundColor: '#EEE8F7', margin: '0 6px' }}></div>

            {/* 3. 테마 / 카테고리 */}
            <div 
              className="search-segment-btn" 
              style={{ flex: 1, position: 'relative', zIndex: activeDropdown === 'type' ? 100 : 1 }} 
              onClick={(e) => { e.stopPropagation(); scrollToSearchBar(); setActiveDropdown(activeDropdown === 'type' ? null : 'type'); }}
            >
              <span style={{ fontSize: '12px', fontWeight: '700', color: '#6A6480', marginBottom: '3px', display: 'block' }}>
                테마
              </span>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                <span style={{ fontSize: '15.5px', fontWeight: '600', color: selectedType ? '#1e293b' : '#94a3b8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {selectedTypeName || '모든 테마'}
                </span>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M6 9l6 6 6-6"/>
                </svg>
              </div>
              
              {activeDropdown === 'type' && (
                <div style={{ position: 'absolute', top: '64px', left: 0, width: '230px', background: '#fff', border: '1.5px solid #EEE8F7', borderRadius: '16px', boxShadow: '0 6px 20px rgba(95, 80, 169, 0.14)', zIndex: 1000, padding: '8px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}>
                  <div
                    onClick={(e) => { e.stopPropagation(); setSelectedType(''); setSelectedTypeName(''); setActiveDropdown(null); }}
                    className={`search-dropdown-all-btn ${selectedType === '' ? 'selected' : ''}`}
                  >
                    전체 테마
                  </div>
                  {CATEGORY_OPTIONS.map(c => {
                    const isSelected = selectedType === c.value;
                    return (
                      <div 
                        key={c.value}
                        onClick={(e) => { e.stopPropagation(); setSelectedType(c.value); setSelectedTypeName(c.label); setActiveDropdown(null); }}
                        className={`search-dropdown-option ${isSelected ? 'selected' : ''}`}
                      >
                        {c.label}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div style={{ width: '1px', height: '38px', backgroundColor: '#EEE8F7', margin: '0 6px' }}></div>

            {/* 4. 반려동물 */}
            <div 
              className="search-segment-btn" 
              style={{ flex: 1.25, position: 'relative', zIndex: activeDropdown === 'pet' ? 100 : 1 }} 
              onClick={(e) => { e.stopPropagation(); scrollToSearchBar(); setActiveDropdown(activeDropdown === 'pet' ? null : 'pet'); }}
            >
              <span style={{ fontSize: '12px', fontWeight: '700', color: '#6A6480', marginBottom: '3px', display: 'block' }}>
                반려동물
              </span>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                <span style={{ fontSize: '15.5px', fontWeight: '600', color: (selectedPetIds.length > 0 || petCounts.small > 0 || petCounts.medium > 0 || petCounts.large > 0) ? '#1e293b' : '#94a3b8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {getPetFilterLabel()}
                </span>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M6 9l6 6 6-6"/>
                </svg>
              </div>
              
              {activeDropdown === 'pet' && (
                <div style={{ position: 'absolute', top: '64px', right: 0, width: '270px', background: '#fff', border: '1.5px solid #EEE8F7', borderRadius: '16px', boxShadow: '0 6px 20px rgba(95, 80, 169, 0.14)', zIndex: 10, padding: '14px' }}>
                  <div onClick={() => navigate('/profile')} style={{ padding: '9px', cursor: 'pointer', borderRadius: '12px', color: '#fff', backgroundColor: '#5F50A9', fontWeight: '700', textAlign: 'center', marginBottom: '12px', fontSize: '13px', }}>
                    + 내 반려동물 프로필 등록
                  </div>

                  {myPets.length > 0 && (
                    <div style={{ marginBottom: '12px' }}>
                      <div style={{ fontSize: '11.5px', fontWeight: 'bold', color: '#64748b', marginBottom: '6px' }}>등록된 우리 아이</div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', maxHeight: '140px', overflowY: 'auto' }}>
                        {myPets.map((pet) => {
                          const petImg = pet.profile_image || pet.imageUrl || pet.image || pet.photo;
                          const isSelected = selectedPetIds.map(String).includes(String(pet.id));
                          return (
                            <div 
                              key={pet.id} 
                              onClick={(e) => handlePetToggle(pet.id, e)}
                              style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '7px 10px', borderRadius: '10px', cursor: 'pointer', backgroundColor: isSelected ? 'rgba(95, 80, 169, 0.1)' : '#f8fafc', border: isSelected ? '1px solid #5F50A9' : '1px solid #e2e8f0' }}
                            >
                              {petImg ? (
                                <img 
                                  src={petImg} 
                                  alt={pet.name} 
                                  onError={(e) => { e.currentTarget.style.display = 'none'; }}
                                  style={{ width: '28px', height: '28px', borderRadius: '50%', objectFit: 'cover', flexShrink: 0, border: '1px solid #e2e8f0' }} 
                                />
                              ) : (
                                <div style={{ width: '28px', height: '28px', borderRadius: '50%', backgroundColor: '#F3EEFA', color: '#5F50A9', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '13px', flexShrink: 0 }}>
                                  {(pet.name || '?').charAt(0)}
                                </div>
                              )}
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <p style={{ margin: 0, fontWeight: 'bold', fontSize: '12.5px', color: isSelected ? '#5F50A9' : '#333', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                  {pet.name}
                                  {pet.breed && <span style={{ fontSize: '10.5px', color: '#64748b', fontWeight: 'normal', marginLeft: '4px' }}>({pet.breed})</span>}
                                </p>
                              </div>
                              <span style={{ color: '#5F50A9', fontWeight: 'bold', fontSize: '12.5px' }}>{isSelected ? '✓' : ''}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '12.5px', color: '#333' }}>
                    <div style={{ fontSize: '11.5px', fontWeight: 'bold', color: '#64748b' }}>다른 반려동물 친구</div>
                    {[["소형 (10kg 미만)", 'small'], ["중형 (10~25kg)", 'medium'], ["대형 (25kg 이상)", 'large']].map(([title, key]) => (
                      <div key={key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span>{title}</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <button onClick={(e) => handleCountChange(key, -1, e)} style={{ width: '25px', height: '25px', border: '1px solid #cbd5e1', background: '#fff', borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '13px' }}>-</button>
                          <span style={{ minWidth: '20px', textAlign: 'center', fontWeight: 'bold' }}>{petCounts[key]}</span>
                          <button onClick={(e) => handleCountChange(key, 1, e)} style={{ width: '25px', height: '25px', border: 'none', background: '#5F50A9', color: '#fff', borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '13px' }}>+</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* 검색 버튼 */}
            <button 
              onClick={handleSearch} 
              className="home-search-submit-btn"
              style={{ 
                height: '52px', 
                padding: '0 24px',
                backgroundColor: '#5F50A9', 
                color: 'white', 
                border: 'none', 
                borderRadius: '14px', 
                cursor: 'pointer', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center',
                gap: '8px',
                marginLeft: '8px', 
                transition: 'box-shadow 0.2s ease',
                flexShrink: 0
              }}
              onMouseOver={(e) => { e.currentTarget.style.boxShadow = '0 6px 20px rgba(95, 80, 169, 0.14)'; }}
              onMouseOut={(e) => { e.currentTarget.style.boxShadow = 'none'; }}
            >
              <span style={{ fontSize: '15px', fontWeight: '700', letterSpacing: '-0.2px', whiteSpace: 'nowrap' }}>
                검색
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. 벤토 그리드 */}
      <div style={{ maxWidth: '1200px', margin: '80px auto 0 auto', padding: '0 20px' }}>
        <div className="home-bento home-r2">

          {/* 체중 시뮬레이터 */}
          <div className="home-tile home-b5" style={{ padding: '30px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div>
              <span style={{ fontSize: '13px', fontWeight: '700', color: '#5F50A9' }}>입장 가능 여부 미리보기</span>
              <h2 style={{ margin: '6px 0 0', fontSize: '26px', fontWeight: '800', letterSpacing: '-0.9px', lineHeight: 1.3, wordBreak: 'keep-all', color: '#2B2540' }}>
                체중을 움직이면<br />판정이 바로 바뀌어요
              </h2>
            </div>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '14px' }}>
                <label htmlFor="home-weight" style={{ fontSize: '14px', fontWeight: '700', color: '#5A5470' }}>{simPetName} 체중</label>
                <span style={{ fontSize: '34px', fontWeight: '800', letterSpacing: '-1.2px', color: '#2B2540' }}>
                  {weightValue.toFixed(1)}<span style={{ fontSize: '16px', fontWeight: '700', color: '#6A6480', marginLeft: '2px' }}>kg</span>
                </span>
              </div>
              <input
                id="home-weight"
                className="home-range"
                type="range"
                min="1"
                max="30"
                step="0.5"
                value={weightValue}
                onChange={(e) => setWeightOverride({ base: baseWeight, value: parseFloat(e.target.value) })}
                style={{ '--p': `${((weightValue - 1) / 29) * 100}%` }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px', fontSize: '12px', color: '#6A6480', fontWeight: '600' }}>
                <span>소형</span><span>중형</span><span>대형</span>
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {SAMPLE_SPOTS.map((s) => {
                const v = getWeightVerdict(weightValue, s.max);
                return (
                  <div key={s.name} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', background: '#fff', border: '1.5px solid #EEE8F7', borderRadius: '16px', padding: '12px 16px' }}>
                    <span style={{ fontSize: '15px', fontWeight: '700', minWidth: 0, color: '#2B2540' }}>
                      {s.name} <span style={{ fontSize: '12px', fontWeight: '600', color: '#6A6480' }}>(예시 · {s.max}kg 이하)</span>
                    </span>
                    <span style={{ fontSize: '13px', fontWeight: '800', padding: '7px 14px', borderRadius: '999px', whiteSpace: 'nowrap', backgroundColor: v.bg, color: v.fg }}>{v.label}</span>
                  </div>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => navigate('/search', { state: { selectedPetIds } })}
              style={{ minHeight: '48px', border: 'none', borderRadius: '14px', backgroundColor: '#5F50A9', color: '#fff', fontSize: '15px', fontWeight: '700', cursor: 'pointer' }}
            >
              내 아이 맞춤 여행지 보기
            </button>
          </div>

          {/* 추천 장소 */}
          <div className="home-tile home-b7" style={{ padding: '12px', display: 'flex', flexDirection: 'column' }}>
            <div style={{ position: 'relative', flex: 1, minHeight: '340px', borderRadius: '20px', backgroundColor: '#E4EEFB', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6A6480', fontSize: '13px', fontWeight: '700' }}>
              {featuredSpot ? (
                <LazyImage spot={featuredSpot} fallback="대표 이미지 준비중" />
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', padding: '0 24px', textAlign: 'center' }}>
                  <span style={{ fontSize: '17px', fontWeight: '800', color: '#2B2540' }}>
                    {isLoadingSpots ? '추천 장소를 불러오는 중이에요' : '아직 보여드릴 추천 장소가 없어요'}
                  </span>
                  {!isLoadingSpots && (
                    <span style={{ fontSize: '14px', fontWeight: '500', color: '#5A5470' }}>관광지 탐색에서 우리 아이와 갈 수 있는 곳을 찾아보세요</span>
                  )}
                </div>
              )}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '14px', padding: '18px 18px 10px' }}>
              <div style={{ minWidth: 0, flex: '1 1 200px' }}>
                <span style={{ fontSize: '13px', fontWeight: '700', color: '#5F50A9' }}>오늘의 추천 장소</span>
                <h3 style={{ margin: '4px 0 0', fontSize: '24px', fontWeight: '800', letterSpacing: '-0.7px', color: '#2B2540', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {featuredSpot ? featuredSpot.name : 'PawPass 추천'}
                </h3>
                {featuredSpot && (
                  <p style={{ margin: '6px 0 0', fontSize: '14px', fontWeight: '500', color: '#5A5470', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {featuredSpot.address}{featuredSpot.matchReason ? ` · ${featuredSpot.matchReason}` : ''}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => featuredSpot ? openSpot(featuredSpot) : navigate('/search', { state: { selectedPetIds } })}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', minHeight: '48px', padding: '0 22px', borderRadius: '14px', border: 'none', backgroundColor: '#2B2540', color: '#fff', fontSize: '15px', fontWeight: '700', cursor: 'pointer' }}
              >
                {featuredSpot ? '자세히 보기' : '관광지 탐색'}
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
              </button>
            </div>
          </div>

          {/* 테마로 찾기 */}
          <div className="home-tile home-b8" style={{ padding: '26px 30px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '16px', gap: '12px' }}>
              <h2 style={{ margin: 0, fontSize: '20px', fontWeight: '800', letterSpacing: '-0.5px', color: '#2B2540' }}>테마로 찾기</h2>
              <span style={{ fontSize: '13px', color: '#6A6480', fontWeight: '600' }}>원하는 테마를 골라보세요</span>
            </div>
            <style>{`
              .home-cat-tile { transition: border-color .2s, background-color .2s; }
              .home-cat-tile:hover { border-color: #5F50A9 !important; }
            `}</style>
            <div className="home-cat-grid">
              {HOME_CATEGORIES.map(cat => (
                <div
                  key={cat.name}
                  className="home-cat-tile"
                  onClick={() => {
                    navigate('/search', { state: { type: cat.val, category: cat.val, selectedPetIds } });
                  }}
                  style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', padding: '8px 8px 12px', borderRadius: '18px', border: '1.5px solid #EEE8F7', backgroundColor: '#fff', cursor: 'pointer' }}
                  title={`${cat.name} 카테고리로 바로 탐색`}
                >
                  <div style={{ width: '100%', aspectRatio: '1 / 1', borderRadius: '14px', backgroundColor: '#F3EEFA', backgroundImage: `url(${cat.img})`, backgroundSize: 'cover', backgroundPosition: 'center' }} />
                  <span style={{ fontSize: '13.5px', fontWeight: '700', color: '#2B2540', textAlign: 'center' }}>{cat.name}</span>
                </div>
              ))}
            </div>
          </div>

          {/* 여행 동선 CTA */}
          <div
            className="home-tile home-b4"
            role="link"
            tabIndex={0}
            onClick={() => navigate('/map')}
            onKeyDown={(e) => { if (e.key === 'Enter') navigate('/map'); }}
            style={{ padding: '26px 30px', backgroundColor: '#2B2540', borderColor: '#2B2540', color: '#fff', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '20px', minHeight: '150px', cursor: 'pointer' }}
          >
            <span style={{ fontSize: '20px', fontWeight: '800', letterSpacing: '-0.5px', lineHeight: 1.35, wordBreak: 'keep-all' }}>마음에 든 곳을 하루 코스로 묶어보세요</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '14px', fontWeight: '700', color: '#D9CCF5' }}>
              여행 동선 만들기
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#D9CCF5" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </span>
          </div>

          {/* 지역별 */}
          <div className="home-tile home-b12" style={{ padding: '22px 24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
            <span style={{ fontSize: '15px', fontWeight: '800', color: '#2B2540' }}>
              지역별 인기 여행지 둘러보기
            </span>
          </div>

          <div style={{ position: 'relative', width: '100%' }}>
            <div 
              className="region-scroll-container"
              style={{ 
                display: 'flex', 
                gap: '6px', 
                width: '100%',
                overflowX: 'auto',
                scrollbarWidth: 'none',
                msOverflowStyle: 'none',
                WebkitOverflowScrolling: 'touch'
              }}
            >
              {REGION_OPTIONS.map(r => {
                const displayLabel = r.code === '' ? '전체' : r.label;
                return (
                  <button
                    key={r.code || 'all'}
                    type="button"
                    onClick={() => {
                      navigate('/search', {
                        state: {
                          regionCode: r.code,
                          region: r.code ? r.label : '',
                          selectedPetIds
                        }
                      });
                    }}
                    style={{
                      flex: '1 1 0px',
                      minWidth: '52px',
                      padding: '9px 4px',
                      textAlign: 'center',
                      whiteSpace: 'nowrap',
                      borderRadius: '50px',
                      border: '1.5px solid #E3DAF1',
                      backgroundColor: '#fff',
                      color: '#5A5470',
                      fontSize: displayLabel.length > 3 ? '12px' : '13px',
                      fontWeight: '700',
                      cursor: 'pointer',
                      transition: 'background-color 0.2s, color 0.2s, border-color 0.2s'
                    }}
                    onMouseOver={(e) => {
                      e.currentTarget.style.backgroundColor = '#F3EEFA';
                      e.currentTarget.style.color = '#3F3480';
                      e.currentTarget.style.borderColor = '#5F50A9';
                    }}
                    onMouseOut={(e) => {
                      e.currentTarget.style.backgroundColor = '#fff';
                      e.currentTarget.style.color = '#5A5470';
                      e.currentTarget.style.borderColor = '#E3DAF1';
                    }}
                  >
                    {displayLabel}
                  </button>
                );
              })}
            </div>

            {/* 웹(PC)에서는 숨기고 모바일에서만 노출되는 넘김 인디케이터 */}
            <div 
              className="home-region-scroll-fade"
              style={{
                position: 'absolute',
                top: 0,
                right: 0,
                bottom: 0,
                width: '45px',
                background: 'linear-gradient(to right, rgba(255, 255, 255, 0) 0%, rgba(255, 255, 255, 0.85) 50%, rgba(255, 255, 255, 1) 100%)',
                pointerEvents: 'none',
                display: 'none',
                alignItems: 'center',
                justifyContent: 'flex-end',
                paddingRight: '6px',
                borderRadius: '0 20px 20px 0'
              }}
            >
              <span style={{ fontSize: '14px', color: '#5F50A9', fontWeight: '800', opacity: 0.75 }}>›</span>
            </div>
          </div>
        </div>
        </div>
      </div>

      {/* 4. 실시간 추천 관광지 카드 */}
      <div style={{ maxWidth: '1200px', margin: '40px auto 0 auto', padding: '0 20px' }}>
        <div className="home-recommend-header" style={{ marginBottom: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
            <div>
              <h2 style={{ fontSize: '24px', fontWeight: '800', color: '#2B2540', margin: '0 0 2px 0', lineHeight: 1.25, letterSpacing: '-0.5px' }}>
                <div>대한민국 관광지</div>
                <div style={{ fontSize: '20px', fontWeight: '800', color: '#5F50A9', marginTop: '2px' }}>
                  with PawPass
                </div>
              </h2>
            </div>
            
            <button 
              onClick={() => navigate('/search')} 
              className="home-more-spots-btn"
              style={{ 
                background: '#5F50A9', 
                border: 'none', 
                color: '#fff', 
                padding: '10px 18px', 
                borderRadius: '12px', 
                cursor: 'pointer', 
                fontWeight: '700', 
                fontSize: '13px', 
                transition: 'box-shadow 0.2s ease',
                whiteSpace: 'nowrap',
                flexShrink: 0,
                marginTop: '4px'
              }}
              onMouseOver={(e) => { e.currentTarget.style.boxShadow = '0 6px 20px rgba(95, 80, 169, 0.14)'; }}
              onMouseOut={(e) => { e.currentTarget.style.boxShadow = 'none'; }}
            >
              더 보기 →
            </button>
          </div>

          <p style={{ fontSize: '13.5px', color: '#6A6480', margin: '6px 0 0 0', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            PawPass에 등록된 대한민국 관광지를 소개합니다.
          </p>
        </div>

        {isLoadingSpots ? (
          <div style={{ textAlign: 'center', padding: '50px 0', color: '#6A6480' }}>추천 여행지를 불러오는 중입니다...</div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '24px' }}>
            {recommendedSpots.map((spot, idx) => {
              const liked = isFavorite(spot.id);
              const st = String(spot.matchStatus || '');
              const chip = st.includes('불가') || st.includes('금지') || st.includes('X')
                ? { bg: '#FDE3E3', fg: '#A32222' }
                : (st.includes('조건') || st.includes('확인') || st.includes('가능성'))
                  ? { bg: '#FFF1C9', fg: '#7A4E00' }
                  : { bg: '#DDF5E8', fg: '#17653F' };
              return (
                <div
                  key={`${spot.id}-${idx}`}
                  className="home-tile home-spot-card"
                  onClick={() => {
                    const petIdsQuery = selectedPetIds?.length > 0 ? `&petIds=${selectedPetIds.join(',')}` : '';
                    navigate(`/detail/${spot.id}?source=${spot.source}${petIdsQuery}`);
                  }}
                  style={{ borderRadius: '24px', cursor: 'pointer', padding: '10px' }}
                >
                  <div style={{ position: 'relative', width: '100%', height: '160px', backgroundColor: '#F3EEFA', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', borderRadius: '14px', marginBottom: '14px', overflow: 'hidden' }}>
                    <LazyImage 
                      spot={spot} 
                      fallback={
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                          <span style={{ fontSize: '11px', fontWeight: '700', color: '#6A6480' }}>
                            대표 이미지 준비중
                          </span>
                        </div>
                      }
                    />
                    <span style={{ position: 'absolute', left: '10px', bottom: '10px', fontSize: '12px', padding: '4px 10px', borderRadius: '999px', fontWeight: '700', backgroundColor: chip.bg, color: chip.fg }}>
                      {spot.matchStatus}
                    </span>
                    <button
                      onClick={(e) => { e.stopPropagation(); toggleFavorite(spot); }}
                      style={{ position: 'absolute', top: '10px', right: '10px', backgroundColor: '#fff', border: 'none', borderRadius: '50%', width: '44px', height: '44px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                    >
                      <svg width="20" height="20" viewBox="0 0 24 24" fill={liked ? '#F472B6' : 'none'} stroke={liked ? '#E0569A' : '#6A6480'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z" />
                      </svg>
                    </button>
                  </div>
                  <div style={{ padding: '0 6px 6px' }}>
                    <h4 style={{ margin: '0 0 6px 0', fontSize: '17px', fontWeight: '800', color: '#2B2540', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{spot.name}</h4>
                    <p style={{ margin: '0 0 12px 0', fontSize: '13.5px', color: '#6A6480', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{spot.address}</p>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center' }}>
                      <span style={{ color: '#5F50A9', fontSize: '14px', fontWeight: '700' }}>자세히 보기 →</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      </div>

      {/* 📍 위치 정보 제공 권한 동의 안내 모달 (중앙 팝업) */}
      {showLocationModal && (
        <div 
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(43, 37, 64, 0.55)',
            backdropFilter: 'blur(6px)',
            WebkitBackdropFilter: 'blur(6px)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
            animation: 'modalBackdropFade 0.2s ease-out'
          }}
          onClick={() => setShowLocationModal(false)}
        >
          <div 
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '24px',
              maxWidth: '380px',
              width: '100%',
              padding: '30px 24px 24px 24px',
              textAlign: 'center',
              boxShadow: '0 6px 20px rgba(95, 80, 169, 0.14)',
              position: 'relative',
              animation: 'modalCardPop 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
              boxSizing: 'border-box'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <style>{`
              @keyframes modalBackdropFade {
                from { opacity: 0; }
                to { opacity: 1; }
              }
              @keyframes modalCardPop {
                from { opacity: 0; transform: scale(0.92) translateY(12px); }
                to { opacity: 1; transform: scale(1) translateY(0); }
              }
            `}</style>

            {/* 상단 핀 아이콘 */}
            <div style={{
              width: '64px',
              height: '64px',
              borderRadius: '50%',
              backgroundColor: '#F3EEFA',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px auto',
              color: '#5F50A9'
            }}>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>
            </div>

            <h3 style={{ fontSize: '19px', fontWeight: '800', color: '#2B2540', margin: '0 0 10px 0', letterSpacing: '-0.3px' }}>
              현재 위치로 관광지 탐색
            </h3>

            <p style={{ fontSize: '13.5px', color: '#64748b', lineHeight: '1.65', margin: '0 0 24px 0', wordBreak: 'keep-all' }}>
              현재 계신 위치를 기반으로 <strong style={{ color: '#5F50A9' }}>가장 가까운 반려동물 동반 장소</strong>를 추천해 드립니다.<br/>
              위치 정보 제공을 허용하시겠습니까?
            </p>

            {/* 액션 버튼 그룹 */}
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setShowLocationModal(false)}
                disabled={isLocating}
                style={{
                  flex: 1,
                  padding: '12px 0',
                  backgroundColor: '#f1f5f9',
                  color: '#64748b',
                  border: 'none',
                  borderRadius: '14px',
                  fontSize: '14px',
                  fontWeight: '700',
                  cursor: isLocating ? 'not-allowed' : 'pointer',
                  transition: 'all 0.2s ease'
                }}
                onMouseOver={(e) => !isLocating && (e.currentTarget.style.backgroundColor = '#e2e8f0')}
                onMouseOut={(e) => !isLocating && (e.currentTarget.style.backgroundColor = '#f1f5f9')}
              >
                취소
              </button>
              <button
                type="button"
                onClick={handleCurrentLocationSearch}
                disabled={isLocating}
                style={{
                  flex: 1.5,
                  padding: '12px 0',
                  backgroundColor: '#5F50A9',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '14px',
                  fontSize: '14px',
                  fontWeight: '700',
                  cursor: isLocating ? 'wait' : 'pointer',
                  transition: 'box-shadow 0.2s ease',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px'
                }}
                onMouseOver={(e) => !isLocating && (e.currentTarget.style.boxShadow = '0 6px 20px rgba(95, 80, 169, 0.14)')}
                onMouseOut={(e) => !isLocating && (e.currentTarget.style.boxShadow = 'none')}
              >
                {isLocating ? (
                  <>
                    <span>위치 확인 중...</span>
                  </>
                ) : (
                  <>
                    <span>위치 공유 및 검색</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default HomePage;

