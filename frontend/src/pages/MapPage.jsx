// src/pages/MapPage.jsx
import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchUserRoutes, updateUserRoutes, fetchSuggestedRoute, fetchExploreSpots } from '../services/api';
import { loadKakaoMapSdk } from '../utils/kakaoMapLoader';
import { toast } from '../utils/toast';

// Haversine 거리 계산 함수 (km 단위)
const calculateDistanceKm = (lat1, lon1, lat2, lon2) => {
  const p1Lat = Number(lat1);
  const p1Lng = Number(lon1);
  const p2Lat = Number(lat2);
  const p2Lng = Number(lon2);
  if (isNaN(p1Lat) || isNaN(p1Lng) || isNaN(p2Lat) || isNaN(p2Lng) || p1Lat === 0 || p1Lng === 0 || p2Lat === 0 || p2Lng === 0) {
    return null;
  }
  const R = 6371; // 지구 반경 (km)
  const dLat = (p2Lat - p1Lat) * (Math.PI / 180);
  const dLon = (p2Lng - p1Lng) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(p1Lat * (Math.PI / 180)) * Math.cos(p2Lat * (Math.PI / 180)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

// 💡 현재 로그인된 유저의 이메일(또는 식별자)을 가져오는 헬퍼 함수
const getCurrentUserEmail = () => {
  try {
    const saved = localStorage.getItem('paw_pass_user');
    const user = saved ? JSON.parse(saved) : null;
    return user?.email || user?.id || null;
  } catch {
    return null;
  }
};

function MapPage() {
  const navigate = useNavigate();
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersRef = useRef([]);
  const polylineRef = useRef(null);

  // 💡 유저별 고유 동선 스토리지 키 생성 (비로그인 상태면 guest 키 사용)
  const userEmail = getCurrentUserEmail();
  const storageKey = userEmail ? `paw_pass_routes_${userEmail}` : 'paw_pass_routes_guest';

  // 💡 전용 키로 로컬 스토리지에서 1차 동선 데이터 로드
  const [selectedSpots, setSelectedSpots] = useState(() => {
    if (!storageKey) return [];

    try {
      const savedRoutes = JSON.parse(localStorage.getItem(storageKey) || '[]');
      return savedRoutes.filter(spot => {
        const lat = Number(spot.lat || spot.latitude);
        const lng = Number(spot.lng || spot.longitude);
        return !isNaN(lat) && !isNaN(lng) && lat !== 0 && lng !== 0;
      }).map(spot => ({
        ...spot,
        lat: Number(spot.lat || spot.latitude),
        lng: Number(spot.lng || spot.longitude)
      })).slice(0, 8);
    } catch {
      return [];
    }
  });

  // 💡 서버에서 로그인 유저의 최신 동선 목록 불러오기 (GET /routes)
  useEffect(() => {
    const token = localStorage.getItem('paw_pass_access_token');
    if (!token) return;

    let isMounted = true;
    fetchUserRoutes()
      .then(serverRoutes => {
        if (!isMounted || !Array.isArray(serverRoutes)) return;

        let localSaved = [];
        try {
          localSaved = JSON.parse(localStorage.getItem(storageKey) || '[]');
        } catch {
          localSaved = [];
        }

        const mapped = serverRoutes.map(item => {
          // 백엔드 명세: { id: route_places.id(내부 PK), source, content_id: 실제 TourAPI/KCISA ID, title, lat, lng }
          const tourContentId = String(item.content_id || '').trim();
          const rawId = String(item.id || '').trim();
          const actualContentId = tourContentId || rawId;
          const cleanContentId = actualContentId.replace(/^kakao_/, '');
          const isKakao = item.source === 'kakao' || actualContentId.startsWith('kakao_');
          const id = isKakao ? (actualContentId.startsWith('kakao_') ? actualContentId : `kakao_${actualContentId}`) : cleanContentId;
          
          const matchedLocal = localSaved.find(s => 
            String(s.content_id || s.contentId || s.id) === String(cleanContentId) ||
            String(s.name || s.title) === String(item.title || item.name)
          );
          
          const resolvedAddress = matchedLocal?.address || matchedLocal?.addr || matchedLocal?.addr1 || item.addr1 || item.address || item.addr || '';

          return {
            ...matchedLocal,
            id,
            contentId: cleanContentId,
            content_id: cleanContentId,
            route_place_id: item.id,
            source: item.source || matchedLocal?.source || (isKakao ? 'kakao' : 'tourapi'),
            name: item.title || item.name || matchedLocal?.name || matchedLocal?.title || '장소명 없음',
            title: item.title || item.name || matchedLocal?.title || matchedLocal?.name || '장소명 없음',
            address: resolvedAddress,
            lat: Number(item.lat ?? matchedLocal?.lat),
            lng: Number(item.lng ?? matchedLocal?.lng),
            imageUrl: matchedLocal?.imageUrl || matchedLocal?.image || item.image || item.first_image || ''
          };
        }).filter(s => !isNaN(s.lat) && !isNaN(s.lng) && s.lat !== 0 && s.lng !== 0).slice(0, 8);

        setSelectedSpots(mapped);
        if (storageKey) {
          localStorage.setItem(storageKey, JSON.stringify(mapped));
        }
      })
      .catch(err => {
        console.warn('서버 동선 목록 로드 실패 (로컬 데이터 유지):', err);
      });

    return () => {
      isMounted = false;
    };
  }, [storageKey]);

  // 💡 주소가 비어있는 장소가 있다면 좌표(lat, lng)를 기반으로 카카오 Geocoder 도로명/지번 주소 자동 보강
  useEffect(() => {
    const hasMissingAddress = selectedSpots.some(s => (!s.address || s.address.trim() === '') && s.lat && s.lng);
    if (!hasMissingAddress) return;

    let isMounted = true;
    loadKakaoMapSdk().then(() => {
      if (!isMounted || !window.kakao?.maps?.services) return;
      const geocoder = new window.kakao.maps.services.Geocoder();

      selectedSpots.forEach((spot, idx) => {
        if ((!spot.address || spot.address.trim() === '') && spot.lat && spot.lng) {
          geocoder.coord2Address(Number(spot.lng), Number(spot.lat), (result, status) => {
            if (status === window.kakao.maps.services.Status.OK && result[0]) {
              const roadAddr = result[0].road_address?.address_name;
              const jibunAddr = result[0].address?.address_name;
              const addrToSet = roadAddr || jibunAddr || '';
              if (addrToSet && isMounted) {
                setSelectedSpots(prev => {
                  if (!prev[idx] || prev[idx].address === addrToSet) return prev;
                  const next = [...prev];
                  next[idx] = { ...next[idx], address: addrToSet };
                  if (storageKey) {
                    localStorage.setItem(storageKey, JSON.stringify(next));
                  }
                  return next;
                });
              }
            }
          });
        }
      });
    }).catch((err) => {
      console.warn('카카오 SDK 로드 실패(주소 보강):', err);
    });

    return () => {
      isMounted = false;
    };
  }, [selectedSpots, storageKey]);

  const [routeResult, setRouteResult] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [mapLoaded, setMapLoaded] = useState(false);

  // 실시간 총 이동 거리 계산 (서버 최적 경로 응답 또는 Haversine 직선 합산)
  const totalDistanceKm = useMemo(() => {
    if (routeResult && (routeResult.total_distance_km != null || routeResult.total_distance != null)) {
      return Number(routeResult.total_distance_km ?? routeResult.total_distance);
    }
    if (selectedSpots.length < 2) return 0;
    let total = 0;
    for (let i = 1; i < selectedSpots.length; i++) {
      const p1 = selectedSpots[i - 1];
      const p2 = selectedSpots[i];
      const d = calculateDistanceKm(p1.lat, p1.lng, p2.lat, p2.lng);
      if (d) total += d;
    }
    return total;
  }, [selectedSpots, routeResult]);

  // 직접 검색 관련 State 및 Ref
  const [searchKeyword, setSearchKeyword] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const searchSectionRef = useRef(null);

  // 💡 화면 바깥(다른 영역) 터치/클릭 시 검색 결과 리스트 닫기 (모바일 & 웹)
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        searchResults.length > 0 &&
        searchSectionRef.current &&
        !searchSectionRef.current.contains(e.target)
      ) {
        setSearchResults([]);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside, { passive: true });

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [searchResults.length]);

  // 드래그 앤 드롭 중인 항목 인덱스 추적
  const [draggedItemIndex, setDraggedItemIndex] = useState(null);
  const [dragOverIndex, setDragOverIndex] = useState(null);

  // 1. 카카오맵 SDK 안전 로드
  useEffect(() => {
    let isMounted = true;
    loadKakaoMapSdk()
      .then(() => {
        if (isMounted) {
          setMapLoaded(true);
        }
      })
      .catch((err) => {
        console.error('❌ 카카오맵 SDK 로드 실패:', err);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // 2. 카카오 지도 초기화
  useEffect(() => {
    if (!mapLoaded || !window.kakao || !window.kakao.maps) return;

    const container = mapContainerRef.current;
    if (!container) return;

    const initialLat = selectedSpots.length > 0 ? selectedSpots[0].lat : 37.566826;
    const initialLng = selectedSpots.length > 0 ? selectedSpots[0].lng : 126.978656;

    const options = {
      center: new window.kakao.maps.LatLng(initialLat, initialLng),
      level: 6
    };

    const map = new window.kakao.maps.Map(container, options);
    mapInstanceRef.current = map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapLoaded]);

  // 3. 지도 위에 번호 마커 및 단일 말풍선 카드 렌더링 함수
  const renderMapElements = useCallback((spotsToRender, orderedIndices = []) => {
    const map = mapInstanceRef.current;
    if (!map || !window.kakao || !window.kakao.maps) return;

    markersRef.current.forEach(marker => marker.setMap(null));
    markersRef.current = [];
    if (polylineRef.current) {
      polylineRef.current.setMap(null);
      polylineRef.current = null;
    }

    if (spotsToRender.length === 0) return;

    const bounds = new window.kakao.maps.LatLngBounds();
    const pathCoordinates = [];

    const displayList = orderedIndices.length > 0 
      ? orderedIndices.map(idx => spotsToRender[idx]).filter(Boolean)
      : spotsToRender;

    displayList.forEach((spot, index) => {
      const lat = Number(spot.lat);
      const lng = Number(spot.lng);
      if (isNaN(lat) || isNaN(lng)) return;

      const position = new window.kakao.maps.LatLng(lat, lng);
      bounds.extend(position);
      pathCoordinates.push(position);

      const isMobile = typeof window !== 'undefined' && window.innerWidth <= 768;

      // 📍 1) 모바일: 완벽한 정원형(30px x 30px, xAnchor: 0.5, yAnchor: 0.5) / PC: 핀 형태 마커 (xAnchor: 0.5, yAnchor: 1.0)
      const markerContainer = document.createElement('div');
      markerContainer.className = 'pawpass-map-pin';
      markerContainer.style.cssText = `
        width: 30px;
        height: ${isMobile ? '30px' : '36px'};
        min-width: 30px;
        min-height: ${isMobile ? '30px' : '36px'};
        max-width: 30px;
        max-height: ${isMobile ? '30px' : '36px'};
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: ${isMobile ? 'center' : 'flex-start'};
        cursor: pointer;
        z-index: ${10 + index};
        position: relative;
        box-sizing: border-box;
        overflow: visible;
      `;

      // 🏷️ 핀 옆에 표시될 [장소명 & 주소] 라벨
      const sideLabel = document.createElement('div');
      sideLabel.className = 'pawpass-map-pin-side-label';
      sideLabel.style.cssText = `
        position: absolute;
        left: calc(100% + 8px);
        top: ${isMobile ? '50%' : '14px'};
        transform: translateY(-50%);
        background: #ffffff;
        border: 1.5px solid #EEE8F7;
        border-radius: 12px;
        padding: 4px 10px;
        box-shadow: none;
        white-space: nowrap;
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: 1.5px;
        pointer-events: none;
        z-index: 20;
        transition: box-shadow 0.2s ease, border-color 0.2s ease;
      `;

      const titleEl = document.createElement('span');
      titleEl.className = 'pawpass-pin-side-title';
      titleEl.style.cssText = `
        font-size: ${isMobile ? '11px' : '12px'};
        font-weight: 800;
        color: #2B2540;
        max-width: ${isMobile ? '130px' : '180px'};
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        line-height: 1.25;
      `;
      titleEl.innerText = spot.name || spot.title || '장소명 없음';
      sideLabel.appendChild(titleEl);

      const addressEl = document.createElement('span');
      addressEl.className = 'pawpass-pin-side-address';
      addressEl.style.cssText = `
        font-size: ${isMobile ? '9.5px' : '10.5px'};
        font-weight: 600;
        color: #6A6480;
        max-width: ${isMobile ? '130px' : '180px'};
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        line-height: 1.2;
      `;
      addressEl.innerText = spot.address ? `${spot.address}` : '주소 확인 중...';
      sideLabel.appendChild(addressEl);

      // 만약 주소가 비어있다면 카카오 Geocoder로 실시간 보정
      if ((!spot.address || spot.address.trim() === '') && window.kakao && window.kakao.maps && window.kakao.maps.services) {
        try {
          const geocoder = new window.kakao.maps.services.Geocoder();
          geocoder.coord2Address(lng, lat, (result, status) => {
            if (status === window.kakao.maps.services.Status.OK && result[0]) {
              const roadAddr = result[0].road_address?.address_name;
              const jibunAddr = result[0].address?.address_name;
              const addrToUse = roadAddr || jibunAddr || '';
              if (addrToUse) {
                addressEl.innerText = `${addrToUse}`;
                spot.address = addrToUse;
              }
            }
          });
        } catch (geoErr) {
          console.warn('주소 보정 실패:', geoErr);
        }
      }

      markerContainer.appendChild(sideLabel);

      const markerBadge = document.createElement('div');
      markerBadge.className = 'pawpass-map-pin-badge';
      markerBadge.style.cssText = `
        background: #5F50A9;
        color: #ffffff;
        width: 30px;
        height: 30px;
        min-width: 30px;
        min-height: 30px;
        max-width: 30px;
        max-height: 30px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: 800;
        font-size: 13.5px;
        border: 2.5px solid #ffffff;
        box-shadow: 0 2px 8px rgba(95, 80, 169, 0.25);
        box-sizing: border-box;
        aspect-ratio: 1 / 1;
        flex-shrink: 0;
      `;
      markerBadge.innerText = index + 1;

      markerContainer.appendChild(markerBadge);

      if (!isMobile) {
        const markerPointer = document.createElement('div');
        markerPointer.className = 'pawpass-map-pin-pointer';
        markerPointer.style.cssText = `
          width: 0;
          height: 0;
          border-left: 5px solid transparent;
          border-right: 5px solid transparent;
          border-top: 6px solid #5F50A9;
          margin-top: -1.5px;
        `;
        markerContainer.appendChild(markerPointer);
      }

      markerContainer.onmouseenter = () => {
        sideLabel.style.borderColor = '#E3DAF1';
        sideLabel.style.boxShadow = '0 6px 20px rgba(95, 80, 169, 0.14)';
        markerContainer.style.zIndex = '999';
      };
      markerContainer.onmouseleave = () => {
        sideLabel.style.borderColor = '#EEE8F7';
        sideLabel.style.boxShadow = 'none';
        markerContainer.style.zIndex = String(10 + index);
      };

      const customOverlay = new window.kakao.maps.CustomOverlay({
        position: position,
        content: markerContainer,
        xAnchor: 0.5,
        yAnchor: isMobile ? 0.5 : 1.0
      });

      const infoCardContent = document.createElement('div');
      infoCardContent.className = 'map-info-card';
      infoCardContent.style.cssText = `
        background: #ffffff; border-radius: 20px; padding: 14px; box-shadow: 0 6px 20px rgba(95,80,169,.14);
        width: 210px; position: relative; border: 1.5px solid #EEE8F7;
        display: none; z-index: 100; box-sizing: border-box;
      `;
      infoCardContent.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 6px;">
          <strong style="font-size: 13.5px; font-weight: 800; color: #2B2540; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 160px;">${spot.name}</strong>
          <button type="button" class="close-card" style="background:none; border:none; color:#6A6480; cursor:pointer; font-size:14px; font-weight:700; padding: 0 4px;">✕</button>
        </div>
        ${spot.imageUrl ? `<img src="${spot.imageUrl}" style="width:100%; height:88px; object-fit:cover; border-radius:12px; margin-bottom:6px; display:block;" />` : ''}
        <p style="font-size: 11px; color: #6A6480; margin: 0 0 8px 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${spot.address}</p>
        <button type="button" class="go-detail" style="width: 100%; padding: 9px 0; background: #5F50A9; color: white; border: none; border-radius: 12px; font-size: 12px; font-weight: 700; cursor: pointer;">상세보기 →</button>
      `;

      const infoOverlay = new window.kakao.maps.CustomOverlay({
        position: position,
        content: infoCardContent,
        xAnchor: 0.5,
        yAnchor: 1.35
      });

      infoOverlay.setMap(map);

      markerContainer.addEventListener('click', (e) => {
        e.stopPropagation();
        const isCurrentlyOpen = infoCardContent.style.display === 'block';

        document.querySelectorAll('.map-info-card').forEach(el => {
          el.style.display = 'none';
        });

        if (!isCurrentlyOpen) {
          infoCardContent.style.display = 'block';
        }
      });

      infoCardContent.querySelector('.close-card').addEventListener('click', (e) => {
        e.stopPropagation();
        infoCardContent.style.display = 'none';
      });

      infoCardContent.querySelector('.go-detail').addEventListener('click', (e) => {
        e.stopPropagation();
        const source = spot.source || 'tourapi';
        const targetId = spot.content_id || spot.contentId || spot.id;
        navigate(`/detail/${targetId}?source=${source}`);
      });

      customOverlay.setMap(map);
      markersRef.current.push(customOverlay);
      markersRef.current.push(infoOverlay);
    });

    if (pathCoordinates.length > 1) {
      // 💡 동선 경로 선 (두께 및 화살표 방향 개선)
      const polyline = new window.kakao.maps.Polyline({
        path: pathCoordinates,
        strokeWeight: 5,
        strokeColor: '#5F50A9',
        strokeOpacity: 0.9,
        strokeStyle: 'solid',
        endArrow: true
      });
      polyline.setMap(map);
      polylineRef.current = polyline;
    }

    map.setBounds(bounds, 40, 40, 40, 40);
    setTimeout(() => {
      if (map) map.relayout();
    }, 80);
  }, [navigate]);

  useEffect(() => {
    if (mapLoaded && !routeResult && selectedSpots.length > 0) {
      renderMapElements(selectedSpots);
    }
  }, [mapLoaded, selectedSpots, routeResult, renderMapElements]);

  // 💡 동선 목록을 로컬 & 백엔드 서버(PUT /routes)에 동시 저장하는 함수
  const updateAndSyncSpots = async (newSpots, preserveResult = false) => {
    setSelectedSpots(newSpots);
    if (storageKey) {
      localStorage.setItem(storageKey, JSON.stringify(newSpots));
    }
    if (!preserveResult) {
      setRouteResult(null);
    }

    if (newSpots.length > 0) {
      renderMapElements(newSpots);
    } else {
      if (mapInstanceRef.current && window.kakao) {
        markersRef.current.forEach(m => m.setMap(null));
        markersRef.current = [];
        if (polylineRef.current) {
          polylineRef.current.setMap(null);
          polylineRef.current = null;
        }
      }
    }

    const token = localStorage.getItem('paw_pass_access_token');
    if (token) {
      try {
        await updateUserRoutes(newSpots);
      } catch (err) {
        console.error('서버 동선 저장(PUT /routes) 실패:', err);
      }
    }
  };

  // 드래그 앤 드롭 순서 변경 핸들러
  const handleDragStart = (e, index) => {
    setDraggedItemIndex(index);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(index));
  };

  const handleDragOver = (e, index) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverIndex !== index) {
      setDragOverIndex(index);
    }
  };

  const handleDragEnd = () => {
    setDraggedItemIndex(null);
    setDragOverIndex(null);
  };

  const handleDrop = (e, targetIndex) => {
    e.preventDefault();
    setDragOverIndex(null);
    if (draggedItemIndex === null || draggedItemIndex === targetIndex) {
      setDraggedItemIndex(null);
      return;
    }

    const updated = [...selectedSpots];
    const [movedItem] = updated.splice(draggedItemIndex, 1);
    updated.splice(targetIndex, 0, movedItem);

    setDraggedItemIndex(null);
    updateAndSyncSpots(updated);
  };

  // 💡 4-3 터치 기기(모바일)를 위한 순서 변경 버튼 핸들러
  const handleMoveSpot = (index, direction) => {
    if (direction === -1 && index === 0) return;
    if (direction === 1 && index === selectedSpots.length - 1) return;

    const updated = [...selectedSpots];
    const temp = updated[index];
    updated[index] = updated[index + direction];
    updated[index + direction] = temp;

    updateAndSyncSpots(updated);
  };

  // 직접 검색 핸들러 (API + 카카오맵 로컬 검색 병합)
  const handleDirectSearch = async (e) => {
    e.preventDefault();
    if (!searchKeyword.trim()) return;

    setIsSearching(true);
    try {
      // 1. 우리 API(통합 검색) 조회
      const apiPromise = fetchExploreSpots({ keyword: searchKeyword.trim(), page: 1 })
        .then(data => {
          const rawList = Array.isArray(data) ? data : (data?.data || []);
          return rawList.map(spot => ({
            id: String(spot.id || spot.content_id),
            name: spot.title || spot.name || '장소명 없음',
            address: spot.addr1 || spot.addr || spot.address || '주소 정보 없음',
            lat: Number(spot.lat),
            lng: Number(spot.lng),
            imageUrl: spot.image || spot.first_image || '',
            source: spot.source || 'tourapi'
          })).filter(s => !isNaN(s.lat) && !isNaN(s.lng));
        }).catch(err => {
          console.error('API 장소 직접 검색 실패:', err);
          return [];
        });

      // 2. 카카오맵 장소 검색 조회
      const kakaoPromise = new Promise((resolve) => {
        if (!window.kakao || !window.kakao.maps || !window.kakao.maps.services) {
          resolve([]);
          return;
        }
        const ps = new window.kakao.maps.services.Places();
        ps.keywordSearch(searchKeyword.trim(), (data, status) => {
          if (status === window.kakao.maps.services.Status.OK) {
            const mapped = data.map(place => ({
              id: `kakao_${place.id}`,
              name: place.place_name,
              address: place.road_address_name || place.address_name,
              lat: Number(place.y),
              lng: Number(place.x),
              imageUrl: '', // 카카오맵은 이미지 기본 미제공
              source: 'kakao'
            })).filter(s => !isNaN(s.lat) && !isNaN(s.lng));
            resolve(mapped);
          } else {
            resolve([]);
          }
        });
      });

      const [apiSpots, kakaoSpots] = await Promise.all([apiPromise, kakaoPromise]);

      // 중복 제거 (이름 기반 또는 좌표 기반 간이 처리)
      const merged = [...apiSpots];
      kakaoSpots.forEach(kSpot => {
        // 이미 API에 동일한 이름이 있으면 제외
        if (!merged.some(aSpot => aSpot.name.includes(kSpot.name) || kSpot.name.includes(aSpot.name))) {
          merged.push(kSpot);
        }
      });

      setSearchResults(merged);
    } catch (err) {
      console.error('장소 검색 중 오류 발생:', err);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const handleAddSpotToRoute = (spot) => {
    if (!storageKey) {
      toast.warning('로그인 후 동선을 추가할 수 있습니다.');
      return;
    }

    if (selectedSpots.length >= 8) {
      toast.warning('동선은 최대 8개까지 추가할 수 있습니다.');
      return;
    }

    const spotId = String(spot.id ?? spot.contentId ?? spot.content_id);
    const exists = selectedSpots.some(item => String(item.id ?? item.contentId ?? item.content_id) === spotId);
    if (exists) {
      toast.info('이미 동선에 포함된 장소입니다.');
      return;
    }

    const updated = [...selectedSpots, spot];
    updateAndSyncSpots(updated);
    toast.success(`"${spot.name || spot.title}"이(가) 동선에 추가되었습니다!`);
  };

  const handleSuggestRoute = async () => {
    if (selectedSpots.length < 2) {
      toast.warning('최적 동선을 계산하려면 최소 2개 이상의 장소가 필요합니다. (최대 8개)');
      return;
    }

    setIsLoading(true);
    try {
      // 💡 백엔드 명세: { points: [ { id, lat, lng }, ... ] } (2~8개)
      const points = selectedSpots.map(spot => ({
        id: String(spot.id ?? spot.contentId ?? spot.content_id),
        lat: Number(spot.lat),
        lng: Number(spot.lng)
      }));

      const result = await fetchSuggestedRoute(points);
      setRouteResult(result);

      if (result && Array.isArray(result.order)) {
        // 💡 백엔드 응답 명세: { order: [...], total_distance_km, legs: [...] }
        let reorderedSpots = result.order
          .map(spotId => selectedSpots.find(s => String(s.id ?? s.contentId ?? s.content_id) === String(spotId)))
          .filter(Boolean);

        // 만약 ID 대신 인덱스 번호 배열로 응답했을 경우에 대한 유연한 방어
        if (reorderedSpots.length === 0 && result.order.length > 0 && typeof result.order[0] === 'number') {
          reorderedSpots = result.order
            .map(idx => selectedSpots[idx])
            .filter(Boolean);
        }

        // 혹시 백엔드 응답에서 누락된 장소가 있다면 끝에 보존
        const missingSpots = selectedSpots.filter(
          s => !reorderedSpots.some(r => String(r.id ?? r.contentId ?? r.content_id) === String(s.id ?? s.contentId ?? s.content_id))
        );
        const finalSpots = [...reorderedSpots, ...missingSpots];

        if (finalSpots.length > 0) {
          updateAndSyncSpots(finalSpots, true);
          toast.success('최적 동선이 계산되어 장소 순서가 자동 정렬되었습니다!');
        }
      } else {
        toast.success('최적 동선 계산이 완료되었습니다!');
      }
    } catch (err) {
      console.error('동선 계산 실패:', err);
      toast.error(err.message || '최적 동선을 계산하는 중 오류가 발생했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemoveSpot = (spotId) => {
    try {
      const targetId = String(spotId);
      const updated = selectedSpots.filter(item => String(item.id ?? item.contentId ?? item.content_id) !== targetId);
      updateAndSyncSpots(updated);
    } catch (err) {
      console.error('동선 삭제 실패:', err);
    }
  };

  return (
    <>
      <div className="pawpass-map-container" style={{ padding: '40px 28px 80px', maxWidth: '1240px', boxSizing: 'border-box', margin: '0 auto', position: 'relative', zIndex: 1 }}>
      <style>{`
        .route-spot-card {
          transition: box-shadow 0.2s ease, border-color 0.2s ease, background-color 0.2s ease;
          border: 1.5px solid #EEE8F7 !important;
          border-radius: 18px !important;
          box-shadow: none !important;
          background-color: #fff !important;
          cursor: grab !important;
        }
        .route-spot-card:hover:not(.dragging) {
          box-shadow: 0 6px 20px rgba(95, 80, 169, 0.14) !important;
          border-color: #E3DAF1 !important;
        }
        .route-spot-card:active {
          cursor: grabbing !important;
        }
        .route-spot-card.dragging {
          opacity: 0.85;
          box-shadow: 0 6px 20px rgba(95, 80, 169, 0.14) !important;
          border: 1.5px solid #5F50A9 !important;
          background-color: #F3EEFA !important;
          z-index: 50;
          cursor: grabbing !important;
        }
        .route-spot-card.drag-over {
          border-top: 3px solid #5F50A9 !important;
          background-color: #F3EEFA !important;
        }

        @media (max-width:860px){.route-main-grid{grid-template-columns:minmax(0,1fr) !important}}
        .summary-card {
          border-radius: 28px !important;
          background-color: #2B2540 !important;
          box-shadow: 0 10px 30px rgba(95,80,169,.07) !important;
        }
        @keyframes route-rise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
        .route-r1{animation:route-rise .6s .05s both cubic-bezier(.2,.7,.2,1)}
        .route-r2{animation:route-rise .6s .15s both cubic-bezier(.2,.7,.2,1)}
        .route-r3{animation:route-rise .6s .25s both cubic-bezier(.2,.7,.2,1)}
        .pawpass-map-container button:focus-visible,.pawpass-map-container input:focus-visible{outline:3px solid #F79DC4;outline-offset:2px}
        @media (prefers-reduced-motion:reduce){.route-r1,.route-r2,.route-r3{animation:none}.route-spot-card,.map-brand-btn{transition:none !important}}
        .map-brand-btn { border-radius: 12px !important; transition: box-shadow 0.2s ease; }
        .map-brand-btn:hover { box-shadow: 0 6px 20px rgba(95, 80, 169, 0.14) !important; }
      `}</style>
      
      {/* 상단 모던 히어로 카드 배너 */}
      <div 
        className="map-header-banner route-r1"
        style={{ 
          textAlign: 'left',
          padding: '8px 0 0 0',
          marginBottom: '24px',
          position: 'relative',
          boxSizing: 'border-box'
        }}
      >
        <h1
          className="map-header-title"
          style={{ fontSize: '32px', fontWeight: '800', color: '#2B2540', margin: '0 0 8px 0', letterSpacing: '-1px', wordBreak: 'keep-all', lineHeight: '1.3' }}
        >
          여행 동선
        </h1>
        <p
          className="map-header-desc"
          style={{ fontSize: '15px', color: '#5A5470', margin: '0', wordBreak: 'keep-all', lineHeight: '1.55' }}
        >
          장소를 검색해 추가하고, 순서를 바꿔서 하루 코스를 만들어보세요.
        </p>
      </div>

      {/* 장소 검색 바 */}
      <div 
        ref={searchSectionRef}
        className="map-search-bar-container route-r2"
        style={{ 
          backgroundColor: 'rgba(255,255,255,.82)', 
          borderRadius: '28px',
          padding: '8px 8px 8px 22px',
          border: '1.5px solid rgba(255,255,255,.95)',
          boxShadow: '0 10px 30px rgba(95,80,169,.07)',
          marginBottom: '20px',
          position: 'relative',
          zIndex: 50,
          boxSizing: 'border-box'
        }}
      >
        <form onSubmit={handleDirectSearch} style={{ display: 'flex', alignItems: 'center', gap: '8px', width: '100%' }}>
          <input 
            type="text"
            className="map-search-input"
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
            placeholder="가고 싶은 관광지나 장소 검색 (예: 강릉, 카페)"
            style={{ 
              flex: 1, 
              padding: '8px 0', 
              backgroundColor: 'transparent', 
              border: 'none', 
              fontSize: '14.5px', 
              fontWeight: '600',
              outline: 'none',
              color: '#2B2540',
              minWidth: '100px'
            }}
          />
          <button 
            type="submit" 
            className="map-search-submit-btn"
            disabled={isSearching} 
            title="장소 검색"
            style={{ 
              width: '44px',
              height: '44px',
              minWidth: '44px',
              minHeight: '44px',
              maxWidth: '44px',
              maxHeight: '44px',
              padding: 0,
              borderRadius: '12px',
              backgroundColor: '#5F50A9',
              color: '#fff',
              border: 'none',
              cursor: isSearching ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: 'none',
              transition: 'box-shadow 0.2s ease',
              flexShrink: 0
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.boxShadow = '0 6px 20px rgba(95, 80, 169, 0.14)';
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.boxShadow = 'none';
            }}
          >
            {isSearching ? (
              <span style={{ fontSize: '13px', fontWeight: 700 }}>...</span>
            ) : (
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8"></circle>
                <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
              </svg>
            )}
          </button>
        </form>

        {searchResults.length > 0 && (
          <div style={{ 
            position: 'absolute',
            top: 'calc(100% + 8px)',
            left: 0,
            right: 0,
            zIndex: 100,
            backgroundColor: '#ffffff', 
            border: '1.5px solid #EEE8F7',
            borderRadius: '20px',
            boxShadow: '0 6px 20px rgba(95, 80, 169, 0.14)',
            overflow: 'hidden',
            boxSizing: 'border-box'
          }}>
            <div style={{ 
              padding: '10px 14px', 
              fontSize: '12px', 
              fontWeight: '800', 
              color: '#6A6480',
              borderBottom: '1px solid #EEE8F7',
              backgroundColor: '#F3EEFA',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <span>검색 결과 ({searchResults.length}개)</span>
              <button 
                type="button" 
                onClick={() => setSearchResults([])}
                style={{ 
                  background: 'none', 
                  border: 'none', 
                  color: '#6A6480',
                  fontSize: '11px',
                  cursor: 'pointer',
                  padding: '2px 4px',
                  fontWeight: '700'
                }}
                onMouseOver={(e) => { e.currentTarget.style.color = '#5F50A9'; }}
                onMouseOut={(e) => { e.currentTarget.style.color = '#6A6480'; }}
              >
                닫기 ✕
              </button>
            </div>
            <div style={{ 
              maxHeight: '230px', 
              overflowY: 'auto', 
              padding: '6px',
              boxSizing: 'border-box'
            }}>
              {searchResults.map(spot => (
                <div 
                  key={spot.id}
                  style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'center', 
                    padding: '8px 10px', 
                    borderRadius: '12px',
                    borderBottom: '1px solid #F3EEFA',
                    fontSize: '13px', 
                    gap: '10px',
                    boxSizing: 'border-box',
                    transition: 'background-color 0.15s ease'
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#F3EEFA'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                >
                  <div style={{ flex: 1, minWidth: 0, overflow: 'hidden' }}>
                    <strong style={{ color: '#2B2540', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: '13px' }}>
                      {spot.name}
                    </strong>
                    <span style={{ color: '#6A6480', fontSize: '11.5px', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginTop: '2px' }}>
                      {spot.address}
                    </span>
                  </div>
                  <button 
                    type="button" 
                    className="map-brand-btn" 
                    onClick={() => handleAddSpotToRoute(spot)} 
                    style={{ 
                      padding: "8px 14px",
                      backgroundColor: "#5F50A9",
                      color: "#fff",
                      border: "none",
                      fontSize: "12px",
                      fontWeight: "700",
                      cursor: "pointer",
                      borderRadius: "12px",
                      flexShrink: 0, 
                      whiteSpace: 'nowrap' 
                    }}
                  >
                    + 추가
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {selectedSpots.length >= 2 && (
        <div className="summary-card" style={{ 
          backgroundColor: "#2B2540", 
          borderRadius: "28px", 
          border: "1.5px solid #2B2540",
          padding: "22px 28px",
          flexWrap: "wrap",
          gap: "12px",
          marginBottom: "20px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          boxShadow: "none"
        }}>
          <div>
            <h4 style={{ margin: '0 0 4px 0', color: '#fff', fontSize: '17px', fontWeight: '800' }}>
              {routeResult ? '최적 동선 계산 및 정렬 완료' : '여행 동선 총 이동 거리'}
            </h4>
            <p style={{ margin: 0, fontSize: '14px', color: '#E3DAF1' }}>
              총 이동 거리: <strong style={{ color: '#fff', fontSize: '18px', fontWeight: '800' }}>{totalDistanceKm.toFixed(1)} km</strong>
              <span style={{ marginLeft: '10px', fontSize: '13px', color: '#E3DAF1', fontWeight: '600' }}>({selectedSpots.length}개 장소 경유)</span>
            </p>
          </div>
          {routeResult ? (
            <span style={{ backgroundColor: '#DDF5E8', color: '#17653F', padding: '6px 14px', borderRadius: '50px', fontSize: '12.5px', fontWeight: '800' }}>
              최적 경로 적용됨
            </span>
          ) : (
            <span style={{ backgroundColor: '#F3EEFA', color: '#3F3480', padding: '6px 14px', borderRadius: '50px', fontSize: '12.5px', fontWeight: '800' }}>
              직선 추정 거리
            </span>
          )}
        </div>
      )}

      {/* 지도 영역 + 장소 리스트 레이아웃 */}
      <div className="route-r3 route-main-grid" style={{ display: 'grid', gridTemplateColumns: 'minmax(340px, 480px) 1fr', gap: '18px', alignItems: 'stretch' }}>
        
        {/* 카카오 지도 컨테이너 */}
        <div 
          ref={mapContainerRef} 
          style={{ order: 2, width: '100%', height: '100%', minHeight: '520px', borderRadius: '28px', border: '1.5px solid rgba(255,255,255,.95)', backgroundColor: '#E4EEFB', boxShadow: '0 10px 30px rgba(95,80,169,.07)', overflow: 'hidden' }}
        />

        {/* 장소 목록 사이드바 */}
        <div style={{ order: 1, backgroundColor: 'rgba(255,255,255,.82)', border: '1.5px solid rgba(255,255,255,.95)', borderRadius: '28px', padding: '22px', maxHeight: '620px', display: 'flex', flexDirection: 'column', gap: '12px', overflowY: 'auto', boxShadow: '0 10px 30px rgba(95,80,169,.07)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap', padding: '0 4px 4px' }}>
            <div>
              <b style={{ fontSize: '17px', color: '#2B2540' }}>{selectedSpots.length}곳 <span style={{ fontSize: '12px', color: '#6A6480', fontWeight: 600 }}>(2~8개 가능)</span></b>
              <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#6A6480' }}>카드를 드래그하거나 화살표로 순서를 바꿔보세요</p>
            </div>
            <button
              type="button"
              className="map-brand-btn map-optimize-btn"
              onClick={handleSuggestRoute}
              disabled={isLoading || selectedSpots.length < 2}
              style={{
                minHeight: '44px', padding: '0 16px', border: 'none', borderRadius: '12px',
                backgroundColor: selectedSpots.length >= 2 ? '#5F50A9' : '#EEE8F7',
                color: selectedSpots.length >= 2 ? '#fff' : '#6A6480',
                cursor: selectedSpots.length >= 2 ? 'pointer' : 'not-allowed',
                fontWeight: '700', fontSize: '14px', whiteSpace: 'nowrap', boxShadow: 'none', transition: 'box-shadow 0.2s ease'
              }}
            >
              {isLoading ? '동선 계산 중...' : '가까운 순서로 정렬'}
            </button>
          </div>
          {selectedSpots.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {selectedSpots.map((spot, index) => {
                const spotId = String(spot.id ?? spot.contentId ?? spot.content_id);
                let legDistance = null;
                if (index > 0) {
                  const prevSpot = selectedSpots[index - 1];
                  const curSpot = spot;
                  const prevId = String(prevSpot.id ?? prevSpot.contentId ?? prevSpot.content_id);
                  if (routeResult && Array.isArray(routeResult.legs)) {
                    const leg = routeResult.legs.find(l => 
                      (String(l.from_id ?? l.from ?? '') === prevId && String(l.to_id ?? l.to ?? '') === spotId) ||
                      (String(l.from_id ?? l.from ?? '') === spotId && String(l.to_id ?? l.to ?? '') === prevId)
                    );
                    if (leg && (leg.distance_km != null || leg.distance != null)) {
                      legDistance = Number(leg.distance_km ?? leg.distance);
                    }
                  }
                  if (legDistance == null && prevSpot.lat && prevSpot.lng && curSpot.lat && curSpot.lng) {
                    legDistance = calculateDistanceKm(prevSpot.lat, prevSpot.lng, curSpot.lat, curSpot.lng);
                  }
                }

                return (
                  <React.Fragment key={spotId || index}>
                    {legDistance != null && (
                      <div style={{ 
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                        color: '#3F3480',
                        fontSize: '12px',
                        margin: '-2px 0',
                        padding: '5px 0',
                        fontWeight: '800',
                        backgroundColor: '#F3EEFA',
                        borderRadius: '12px'
                      }}>
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><polyline points="19 12 12 19 5 12"></polyline></svg>
                        <span>약 {legDistance < 1 ? `${Math.round(legDistance * 1000)} m` : `${legDistance.toFixed(1)} km`} 이동</span>
                      </div>
                    )}
                    <div 
                      className={`route-spot-card ${draggedItemIndex === index ? 'dragging' : ''} ${dragOverIndex === index && draggedItemIndex !== index ? 'drag-over' : ''}`}
                      draggable
                      onDragStart={(e) => handleDragStart(e, index)}
                      onDragOver={(e) => handleDragOver(e, index)}
                      onDragEnd={handleDragEnd}
                      onDrop={(e) => handleDrop(e, index)}
                      style={{ 
                        padding: '16px', display: 'flex', justifyContent: 'space-between', 
                        alignItems: 'center', userSelect: 'none',
                        position: 'relative'
                      }}
                      title="꾹 누르고 드래그하여 순서를 변경하세요"
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1, minWidth: '0' }}>

                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px', backgroundColor: '#fff', padding: '3px 2px', borderRadius: '12px', border: 'none', boxShadow: 'none' }}>
                          <button 
                            onClick={(e) => { e.stopPropagation(); handleMoveSpot(index, -1); }} 
                            disabled={index === 0}
                            style={{ background: 'none', border: 'none', cursor: index === 0 ? 'not-allowed' : 'pointer', color: index === 0 ? '#E3DAF1' : '#5F50A9', fontSize: '10px', padding: '0 4px', lineHeight: 1 }}
                            title="위로 순서 이동"
                          >▲</button>
                          <button 
                            onClick={(e) => { e.stopPropagation(); handleMoveSpot(index, 1); }} 
                            disabled={index === selectedSpots.length - 1}
                            style={{ background: 'none', border: 'none', cursor: index === selectedSpots.length - 1 ? 'not-allowed' : 'pointer', color: index === selectedSpots.length - 1 ? '#E3DAF1' : '#5F50A9', fontSize: '10px', padding: '0 4px', lineHeight: 1 }}
                            title="아래로 순서 이동"
                          >▼</button>
                        </div>
                        <div style={{ flex: 1, minWidth: '0' }}>
                          <div style={{ fontSize: '14px', fontWeight: 700, color: '#2B2540', marginBottom: '2px' }}>
                            <span style={{ color: '#5F50A9', marginRight: '4px' }}>{index + 1}.</span> {spot.name || spot.title}
                          </div>
                          <div style={{ fontSize: '11px', color: '#6A6480', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {spot.address || spot.addr || spot.addr1 || '주소 확인 중...'}
                          </div>
                        </div>
                      </div>
                                            <button 
                        type="button"
                        onClick={() => handleRemoveSpot(spot.id || spot.contentId)}
                        style={{ 
                          backgroundColor: '#fff', 
                          border: '1.5px solid #E3DAF1',
                          cursor: 'pointer',
                          padding: '6px',
                          marginLeft: '6px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          borderRadius: '12px',
                          color: '#A32222',
                          boxShadow: 'none',
                          transition: 'background-color 0.2s ease, border-color 0.2s ease'
                        }}
                        onMouseOver={(e) => {
                          e.currentTarget.style.backgroundColor = '#FDE3E3';
                          e.currentTarget.style.borderColor = '#FDE3E3';
                        }}
                        onMouseOut={(e) => {
                          e.currentTarget.style.backgroundColor = '#fff';
                          e.currentTarget.style.borderColor = '#E3DAF1';
                        }}
                        title="동선에서 제거"
                      >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#A32222" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="3 6 5 6 21 6"></polyline>
                          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                          <line x1="10" y1="11" x2="10" y2="17"></line>
                          <line x1="14" y1="11" x2="14" y2="17"></line>
                        </svg>
                      </button>
                    </div>
                  </React.Fragment>
                );
              })}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '60px 10px', color: '#6A6480' }}>
              <p style={{ fontSize: '15px', margin: '0 0 6px 0' }}>추가된 동선이 없습니다.</p>
              <p style={{ fontSize: '13px', margin: 0 }}>상단 검색창에서 장소를 찾아 추가해보세요!</p>
            </div>
          )}
        </div>

      </div>
    </div>
    </>
  );
}

export default MapPage;