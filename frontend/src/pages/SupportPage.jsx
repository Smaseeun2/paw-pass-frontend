// src/pages/SupportPage.jsx
import { useState } from 'react';

const notices = [
  {
    id: 1,
    title: 'PawPass 서비스 그랜드 오픈 안내',
    date: '2026-09-19',
    category: 'NOTICE',
    content: '반려견과 함께하는 가장 완벽한 여행 파트너, PawPass(포패스)가 정식 오픈했습니다! 🐾 우리 아이 몸무게와 체급에 맞춘 실시간 동반 가능 여부 판정, 전국 동반 명소를 한눈에 보는 인터랙티브 지도 & 길찾기, 헛걸음 없는 공식 출입 규정 안내, 그리고 나만의 맞춤 여행을 완성하는 여행 동선 플래너까지! 이제 PawPass와 함께 반려견과의 소중한 여행을 안심하고 시작해보세요.'
  },
  {
    id: 2,
    title: '지도형 관광지 탐색 & 인터랙티브 핀 기능 오픈',
    date: '2026-09-18',
    category: 'UPDATE',
    content: '탐색 페이지에서 지도형 뷰(Map View)가 새롭게 추가되었습니다! 🗺️ 지도 위에서 전국의 반려동물 동반 가능 장소를 한눈에 탐색하고, 출입 가능 상태별 맞춤 핀 색상(🟢가능/🟡조건부/🔴불가), 내 현재 위치 기반 검색, 장소 클릭 시 실시간 지도 중심 이동 및 좌측 리스트 무한 스크롤 연동까지 편리하게 이용해보세요.'
  }
];

const faqs = [
  {
    id: 0,
    category: 'service',
    categoryLabel: '서비스 이용',
    question: 'PawPass 이용방법을 알고싶어요.',
    answer: `반려동물과 함께하는 완벽한 여행 파트너, PawPass(포패스) 구석구석 이용 가이드입니다! 🐾✨

1. 🏠 홈 (Home)
• 스마트 검색: 메인 상단의 둥근 플로팅 검색창에 가고 싶은 장소나 키워드를 입력하고 검색하면 탐색 페이지로 바로 이동합니다.
• 빠른 탐색 캡슐: '전국 추천', '카페', '숙소', '공원/산책로' 등 인기 테마 캡슐을 눌러 원하는 테마로 바로 이동할 수 있습니다.
• 맞춤 추천 피드: 우리 아이(반려견) 조건에 딱 맞는 인기 명소와 시즌별 추천 여행지를 한눈에 확인하세요.

2. 🔍 관광지 탐색 (Explore)
• 실시간 동반 판정 필터: 강아지 몸무게(소/중/대형견), 견종, 실내/야외 동반 가능 여부, 목줄/입마개/케이지 필수 규정을 필터로 설정하여 맞춤 장소만 쏙쏙 골라보세요.
• 인터랙티브 지도 & 퀵 드로어: 화면을 이동하며 주변 동반 가능 장소를 핀으로 확인하고, 장소 카드를 클릭해 빠른 요약 드로어를 열어보세요. 길찾기도 바로 연동됩니다.

3. 📖 장소 상세 정보 (Place Detail)
• 공식 동반 규정 및 헛걸음 방지 체크리스트: 시설 공식 규정, 출입 가능 몸무게 제한, 부대시설(리드줄 착용 구역, 펜스 유무 등)을 사전에 철저히 확인하세요.
• 즐겨찾기 & 동선 담기: 마음에 드는 장소는 하트(❤️) 버튼으로 찜하고, '여행 동선에 추가' 버튼을 눌러 나만의 코스에 담을 수 있습니다.

4. 🗺️ 여행 동선 플래너 (Trip Planner)
• 지도 위 동선 시각화: 내가 담은 장소들이 지도 위에 번호와 선으로 연결되어 한눈에 이동 경로를 파악할 수 있습니다.
• 드래그 & 순서 편집: 일정 순서를 자유롭게 끌어서 변경하고, 최적 이동 동선을 손쉽게 계획할 수 있습니다.

5. 🐾 마이 프로필 & 반려동물 등록 (Profile)
• 다둥이 프로필 관리: 함께 사는 반려견들의 사진, 이름, 견종, 몸무게, 특이사항 등을 등록하세요.
• 대표 반려동물 설정: 대표 아이를 설정해두면 탐색 및 상세 페이지에서 해당 아이 기준으로 출입 가능 여부(Pass/Caution/Restricted)를 자동으로 판정해 드립니다.

6. ❤️ 즐겨찾기 (Bookmarks)
• 내가 찜한 명소 모아보기: 찜해둔 장소를 한곳에서 모아보고 언제든 빠르게 다시 찾아볼 수 있습니다.`
  },
  {
    id: 1,
    category: 'profile',
    categoryLabel: '반려동물 프로필',
    question: '반려동물 프로필은 여러 마리 등록할 수 있나요?',
    answer: '네, 가능합니다! [프로필] 페이지에서 다둥이 프로필을 제한 없이 등록할 수 있으며, 그중 주 여행 메이트인 아이를 [대표 반려동물]로 지정하면 탐색 및 상세 페이지에서 해당 아이 기준으로 맞춤 판정이 자동 적용됩니다.'
  },
  {
    id: 2,
    category: 'profile',
    categoryLabel: '반려동물 프로필',
    question: '대표로 설정되는 프로필은 무엇인가요?',
    answer: `[대표 반려동물] 프로필은 등록하신 여러 반려견 중 여행 탐색 및 출입 판정의 기본 기준이 되는 프로필입니다. 🐕👑

• 실시간 맞춤 동반 판정: 관광지 탐색, 홈 맞춤 추천, 장소 상세 페이지에서 별도의 필터 조작 없이도 대표 아이의 몸무게(소/중/대형견) 및 견종 특성에 맞춰 출입 가능 여부(Pass / Caution / Restricted)를 자동으로 계산하여 알려드립니다.
• 맞춤 추천 피드: 대표 아이의 체급과 조건에 최적화된 여행지와 테마가 우선적으로 추천됩니다.
• 대표 펫 간편 변경: [프로필] 페이지에서 등록된 반려견 카드 중 원하는 아이의 '대표 반려동물 설정'을 클릭하시면 언제든지 자유롭게 기준 아이를 바꾸실 수 있습니다.`
  },
  {
    id: 3,
    category: 'service',
    categoryLabel: '서비스 이용',
    question: '동반 가능 여부(Pass / Caution / Restricted) 판정 기준이 궁금해요.',
    answer: 'PawPass는 지자체 및 각 시설의 공식 반려동물 동반 가이드라인을 바탕으로 판정합니다.\n• 🟢 Pass: 체급 제한 없이 목줄 착용 후 자유롭게 동반 가능\n• 🟡 Caution: 특정 무게 이하(예: 10kg 미만), 케이지/유모차 필수, 야외 테라스만 허용 등 조건부 동반\n• 🔴 Restricted: 맹견 출입 제한 또는 특정 구역 동반 불가'
  },
  {
    id: 4,
    category: 'service',
    categoryLabel: '서비스 이용',
    question: '장소 정보가 실제와 다른 경우 어떻게 제보하나요?',
    answer: '이메일(pawpaw@pawpass.com)을 통해 변경된 영업시간, 동반 규정 변경 사항을 남겨주시면 관리자 검토 후 신속하게 반영됩니다.'
  },
  {
    id: 5,
    category: 'account',
    categoryLabel: '계정 관리',
    question: '회원 탈퇴 및 개인정보 삭제는 어떻게 하나요?',
    answer: '[프로필] 페이지 하단의 계정 관리 메뉴에서 탈퇴 신청이 가능하며, 등록된 반려동물 프로필 및 여행 동선 데이터는 즉시 안전하게 파기됩니다.'
  }
];

const categoryOptions = [
  { label: '전체', value: 'all' },
  { label: '서비스 이용', value: 'service' },
  { label: '반려동물 프로필', value: 'profile' },
  { label: '계정 관리', value: 'account' }
];

function SupportPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [openFaqId, setOpenFaqId] = useState(null);

  const toggleFaq = (id) => {
    setOpenFaqId(openFaqId === id ? null : id);
  };

  const filteredFaqs = faqs.filter((faq) => {
    const matchesCategory = selectedCategory === 'all' || faq.category === selectedCategory;
    const query = searchQuery.trim().toLowerCase();
    if (!query) return matchesCategory;
    const matchesQuery = faq.question.toLowerCase().includes(query) ||
                         faq.answer.toLowerCase().includes(query);
    return matchesCategory && matchesQuery;
  });

  return (
    <>
      <div className="pawpass-support-container" style={{ padding: '40px 28px 80px 28px', maxWidth: '1240px', margin: '0 auto', position: 'relative', zIndex: 1, boxSizing: 'border-box' }}>
        <style>{`
          .support-tile {
            background: rgba(255,255,255,.82);
            border: 1.5px solid rgba(255,255,255,.95);
            border-radius: 28px;
            box-shadow: 0 1px 0 rgba(255,255,255,.8) inset, 0 10px 30px rgba(95,80,169,.07);
          }
          .support-pill-btn { transition: background-color .2s ease, border-color .2s ease; }
          .support-pill-btn:hover { border-color: #5F50A9 !important; }
          .support-contact-btn { transition: box-shadow .2s ease; }
          .support-contact-btn:hover { box-shadow: 0 8px 20px rgba(95,80,169,.25); }
          .support-page-rise button:focus-visible,
          .support-page-rise a:focus-visible,
          .support-page-rise input:focus-visible { outline: 3px solid #F79DC4; outline-offset: 2px; }
          @keyframes supportRise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
          .support-rise-1 { animation: supportRise .6s .05s both cubic-bezier(.2,.7,.2,1); }
          .support-rise-2 { animation: supportRise .6s .15s both cubic-bezier(.2,.7,.2,1); }
          @media (prefers-reduced-motion: reduce) {
            .support-rise-1, .support-rise-2 { animation: none; }
            .support-pill-btn, .support-contact-btn { transition: none; }
          }
        `}</style>

        <div className="support-page-rise">
          {/* 상단 헤더 */}
          <div
            className="support-header-banner support-rise-1"
            style={{ textAlign: 'left', marginBottom: '24px', position: 'relative', boxSizing: 'border-box' }}
          >
            <h1
              className="support-header-title"
              style={{ fontSize: '32px', fontWeight: '800', color: '#2B2540', margin: '0 0 6px 0', letterSpacing: '-1px', wordBreak: 'keep-all', lineHeight: '1.3' }}
            >
              고객센터 & 공지사항
            </h1>
            <p
              className="support-header-desc"
              style={{ fontSize: '15px', color: '#5A5470', fontWeight: '500', margin: '0', wordBreak: 'keep-all', lineHeight: '1.6' }}
            >
              서비스 소식과 자주 묻는 질문을 한곳에서 편리하게 확인해보세요
            </p>
          </div>

          <div className="support-rise-2" style={{ display: 'flex', flexWrap: 'wrap', gap: '18px', alignItems: 'flex-start' }}>
            {/* --- FAQ 영역 --- */}
            <section style={{ flex: '2 1 560px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {/* 검색바 */}
              <div
                className="support-search-wrapper support-tile"
                style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', gap: '12px' }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6F6694" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true" style={{ flexShrink: 0 }}><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
                <input
                  type="text"
                  aria-label="FAQ 검색"
                  placeholder="궁금한 내용을 검색해보세요"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{
                    flex: 1,
                    border: 'none',
                    outline: 'none',
                    fontSize: '15px',
                    fontWeight: '600',
                    color: '#2B2540',
                    minHeight: '44px',
                    padding: 0,
                    backgroundColor: 'transparent',
                    minWidth: 0
                  }}
                />
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="검색어 지우기"
                    onClick={() => setSearchQuery('')}
                    style={{
                      border: 'none',
                      background: 'none',
                      color: '#6A6480',
                      cursor: 'pointer',
                      fontSize: '14px',
                      minWidth: '44px',
                      minHeight: '44px',
                      borderRadius: '50%'
                    }}
                  >
                    ✕
                  </button>
                )}
              </div>

              {/* 카테고리 칩 필터 */}
              <div
                className="support-category-scroll"
                style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}
              >
                {categoryOptions.map(cat => {
                  const isSelected = selectedCategory === cat.value;
                  return (
                    <button
                      key={cat.value}
                      type="button"
                      className="support-pill-btn"
                      aria-pressed={isSelected}
                      onClick={() => setSelectedCategory(cat.value)}
                      style={{
                        minHeight: '44px',
                        padding: '0 18px',
                        borderRadius: '999px',
                        fontSize: '14px',
                        fontWeight: '700',
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                        backgroundColor: isSelected ? '#5F50A9' : '#ffffff',
                        color: isSelected ? '#ffffff' : '#5A5470',
                        border: isSelected ? '1.5px solid #5F50A9' : '1.5px solid #E3DAF1'
                      }}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>

              {/* FAQ 아코디언 */}
              <div className="support-tile" style={{ padding: '8px 24px' }}>
                {filteredFaqs.length > 0 ? (
                  filteredFaqs.map((faq, idx) => {
                    const isOpen = openFaqId === faq.id;
                    const isLast = idx === filteredFaqs.length - 1;
                    return (
                      <div
                        key={faq.id}
                        className="faq-accordion-item"
                        style={{ borderBottom: isLast ? 'none' : '1px solid #EEE8F7' }}
                      >
                        <button
                          type="button"
                          onClick={() => toggleFaq(faq.id)}
                          aria-expanded={isOpen}
                          style={{
                            width: '100%',
                            minHeight: '60px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '16px',
                            border: 'none',
                            background: 'transparent',
                            cursor: 'pointer',
                            textAlign: 'left',
                            padding: 0,
                            fontFamily: 'inherit'
                          }}
                        >
                          <span style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1 }}>
                            <span style={{ color: '#5F50A9', fontWeight: '800', fontSize: '16px', flexShrink: 0 }}>Q.</span>
                            <span style={{ fontSize: '16px', fontWeight: '700', color: '#2B2540', lineHeight: '1.4', wordBreak: 'keep-all' }}>
                              {faq.question}
                            </span>
                          </span>
                          <span aria-hidden="true" style={{ flex: '0 0 auto', fontSize: '20px', color: '#5F50A9', fontWeight: '700' }}>
                            {isOpen ? '−' : '+'}
                          </span>
                        </button>

                        {isOpen && (
                          <div style={{
                            margin: '0 0 18px 0',
                            padding: '16px 18px',
                            backgroundColor: '#F3EEFA',
                            borderRadius: '16px',
                            fontSize: '14px',
                            color: '#5A5470',
                            lineHeight: '1.7',
                            whiteSpace: 'pre-wrap',
                            wordBreak: 'keep-all',
                            textAlign: 'left'
                          }}>
                            <div style={{ display: 'flex', gap: '8px' }}>
                              <span style={{ color: '#5F50A9', fontWeight: '800', fontSize: '15px', flexShrink: 0 }}>A.</span>
                              <div style={{ flex: 1 }}>{faq.answer}</div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })
                ) : (
                  <div style={{ textAlign: 'center', padding: '40px 20px' }}>
                    <p style={{ fontSize: '15px', fontWeight: '700', color: '#2B2540', margin: '0 0 6px 0' }}>검색 결과가 없습니다.</p>
                    <p style={{ fontSize: '14px', color: '#5A5470', margin: '0 0 16px 0' }}>다른 검색어를 입력하시거나 카테고리를 변경해 보세요.</p>
                    <button
                      type="button"
                      onClick={() => { setSearchQuery(''); setSelectedCategory('all'); }}
                      style={{
                        padding: '8px 20px',
                        minHeight: '44px',
                        backgroundColor: '#5F50A9',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '12px',
                        fontSize: '14px',
                        fontWeight: '700',
                        cursor: 'pointer'
                      }}
                    >
                      검색 초기화
                    </button>
                  </div>
                )}
              </div>
            </section>

            {/* --- 사이드: 공지사항 + 문의 --- */}
            <aside style={{ flex: '1 1 300px', minWidth: '260px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div className="support-tile" style={{ padding: '24px', textAlign: 'left' }}>
                <h2 style={{ margin: '0 0 14px 0', fontSize: '18px', fontWeight: '800', letterSpacing: '-0.4px', color: '#2B2540' }}>공지사항</h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                  {notices.map((notice) => (
                    <div key={notice.id} className="support-card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                        <span style={{
                          fontSize: '11px',
                          fontWeight: '700',
                          padding: '3px 10px',
                          borderRadius: '999px',
                          backgroundColor: notice.category === 'UPDATE' ? '#DDF5E8' : '#F3EEFA',
                          color: notice.category === 'UPDATE' ? '#17653F' : '#3F3480'
                        }}>
                          {notice.category}
                        </span>
                        <span style={{ fontSize: '12px', color: '#6A6480', fontWeight: '600' }}>{notice.date}</span>
                      </div>
                      <h3 style={{ margin: '0 0 6px 0', color: '#2B2540', fontSize: '15px', fontWeight: '800', lineHeight: '1.45', wordBreak: 'keep-all' }}>
                        {notice.title}
                      </h3>
                      <p style={{ margin: 0, fontSize: '13.5px', color: '#5A5470', lineHeight: '1.65', wordBreak: 'keep-all' }}>
                        {notice.content}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="support-tile" style={{ padding: '24px', background: '#2B2540', borderColor: '#2B2540', color: '#ffffff', textAlign: 'left' }}>
                <b style={{ fontSize: '17px', display: 'block', marginBottom: '6px' }}>장소 정보가 달라요</b>
                <p style={{ margin: '0 0 14px 0', fontSize: '14px', lineHeight: '1.6', color: '#D9CCF5' }}>
                  바뀐 영업시간이나 동반 규정을 알려주세요.
                </p>
                <a
                  href="mailto:pawpaw@pawpass.com"
                  className="support-contact-btn"
                  style={{ display: 'inline-flex', alignItems: 'center', minHeight: '44px', padding: '0 18px', borderRadius: '12px', background: '#ffffff', color: '#2B2540', fontSize: '14px', fontWeight: '700', textDecoration: 'none' }}
                >
                  pawpaw@pawpass.com
                </a>
              </div>
            </aside>
          </div>
        </div>
      </div>
    </>
  );
}

export default SupportPage;
