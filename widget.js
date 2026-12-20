(function () {
  const scriptEl = document.currentScript;
  const baseUrl = scriptEl ? scriptEl.src.replace(/\/widget\.js.*$/, '') : '.';
  const container = document.getElementById('t2c-gift-dept');
  if (!container) return;

  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  const style = document.createElement('style');
  style.textContent = `
    #t2c-gift-dept {
      font-family: -apple-system, BlinkMacSystemFont, "Pretendard", "Apple SD Gothic Neo", sans-serif;
      color: #111;
      max-width: 1100px;
      margin: 0 auto;
      box-sizing: border-box;
    }
    #t2c-gift-dept * { box-sizing: border-box; }
    .t2c-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      flex-wrap: wrap;
      gap: 16px;
      margin-bottom: 24px;
      padding-bottom: 16px;
      border-bottom: 1px solid #111;
    }
    .t2c-title {
      font-size: 20px;
      font-weight: 700;
      letter-spacing: -0.02em;
      margin: 0;
    }
    .t2c-meta {
      font-size: 12px;
      color: #666;
      margin-top: 4px;
    }
    .t2c-index-note {
      max-width: 680px;
      margin: -8px 0 24px;
      font-size: 12px;
      line-height: 1.5;
      color: #666;
      word-break: keep-all;
    }
    .t2c-index-label {
      display: inline-block;
      margin-right: 4px;
      font-weight: 700;
      color: #111;
      letter-spacing: 0.01em;
    }
    .t2c-tabs {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }
    .t2c-tab {
      background: transparent;
      border: 1px solid #ddd;
      padding: 7px 14px;
      font-size: 13px;
      cursor: pointer;
      color: #555;
      transition: all 0.2s ease;
    }
    .t2c-tab:hover { border-color: #111; color: #111; }
    .t2c-tab.active {
      background: #111;
      color: #fff;
      border-color: #111;
    }
    .t2c-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px;
    }
    @media (max-width: 768px) {
      .t2c-grid { grid-template-columns: repeat(2, 1fr); gap: 8px; }
    }
    /* 카드 슬롯: 회전하지 않는 바깥 프레임 (hover 판정은 여기서만 일어난다) */
    .t2c-card {
      position: relative;
      aspect-ratio: 1 / 1;
      perspective: 1100px;
      -webkit-perspective: 1100px;
      background: #f2f2f2;
      border-radius: 6px;
      color: inherit;
      -webkit-tap-highlight-color: transparent;
    }
    .t2c-card-inner {
      position: relative;
      width: 100%;
      height: 100%;
      transform-style: preserve-3d;
      -webkit-transform-style: preserve-3d;
      transition: transform 0.62s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .t2c-face {
      position: absolute;
      inset: 0;
      border-radius: 6px;
      overflow: hidden;
      backface-visibility: hidden;
      -webkit-backface-visibility: hidden;
      transition: box-shadow 0.3s ease;
    }
    .t2c-face--front {
      background: #fff;
      border: 1px solid #e6e6e6;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
      pointer-events: auto;
    }
    .t2c-card.t2c-has-photo .t2c-face--front { padding: 0; }
    .t2c-face--back {
      background: #161616;
      color: #f5f5f5;
      border: 1px solid #161616;
      transform: rotateY(180deg);
      display: flex;
      flex-direction: column;
      padding: 15px 16px 14px;
      pointer-events: none;
    }
    /* 회전 트리거: hover(마우스 기기) / focus-within / 터치 .is-open */
    @media (hover: hover) {
      .t2c-card:hover .t2c-card-inner { transform: rotateY(180deg); }
      .t2c-card:hover .t2c-face { box-shadow: 0 8px 18px rgba(17, 17, 17, 0.10); }
      .t2c-card:hover .t2c-face--front { pointer-events: none; }
      .t2c-card:hover .t2c-face--back { pointer-events: auto; }
    }
    .t2c-card:focus-within .t2c-card-inner,
    .t2c-card.is-open .t2c-card-inner { transform: rotateY(180deg); }
    .t2c-card:focus-within .t2c-face,
    .t2c-card.is-open .t2c-face { box-shadow: 0 8px 18px rgba(17, 17, 17, 0.10); }
    .t2c-card:focus-within .t2c-face--front,
    .t2c-card.is-open .t2c-face--front { pointer-events: none; }
    .t2c-card:focus-within .t2c-face--back,
    .t2c-card.is-open .t2c-face--back { pointer-events: auto; }
    @media (prefers-reduced-motion: reduce) {
      .t2c-card-inner { transition: none; }
      .t2c-face { transition: none; }
    }
    .t2c-rank {
      position: absolute;
      top: 14px;
      left: 16px;
      font-size: 13px;
      font-weight: 600;
      color: #111;
      z-index: 2;
    }
    .t2c-floor-badge {
      position: absolute;
      top: 14px;
      right: 16px;
      font-size: 11px;
      color: #999;
      z-index: 2;
    }
    .t2c-score {
      position: absolute;
      left: 16px;
      bottom: 12px;
      z-index: 2;
      font-size: 11px;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      letter-spacing: 0.02em;
      line-height: 1;
      color: #111;
      white-space: nowrap;
      pointer-events: none;
    }
    .t2c-score .t2c-score-label {
      margin-right: 2px;
      font-weight: 600;
      letter-spacing: 0.04em;
      color: #888;
    }
    @media (max-width: 768px) {
      .t2c-score { left: 12px; bottom: 8px; font-size: 10px; }
    }
    .t2c-img-wrap {
      width: 68%;
      height: 68%;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .t2c-card.t2c-has-photo .t2c-img-wrap {
      width: 100%;
      height: 100%;
    }
    .t2c-img-wrap img {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: contain;
      padding: 14%;
    }
    /* 누끼 WebP는 800x800 캔버스에 이미 사방 14% 여백이 있어 padding 0 */
    .t2c-card.t2c-has-photo .t2c-img-wrap img { padding: 0; }
    .t2c-placeholder {
      width: 100%;
      height: 100%;
      background: #f6f6f6;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 12px;
      text-align: center;
      line-height: 1.3;
      word-break: keep-all;
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 0.08em;
      color: #aaa;
    }
    /* 뒷면 (에디토리얼 정보) */
    .t2c-back-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 12px;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      letter-spacing: 0.02em;
      line-height: 1;
      color: #777;
    }
    .t2c-back-body { margin-top: auto; min-width: 0; }
    .t2c-brand {
      font-size: 11px;
      font-weight: 500;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      line-height: 1.3;
      color: #aaa;
      margin-bottom: 4px;
      overflow-wrap: anywhere;
    }
    .t2c-name {
      font-size: 16px;
      font-weight: 700;
      line-height: 1.32;
      letter-spacing: -0.01em;
      color: #fff;
      margin-bottom: 6px;
      word-break: keep-all;
      overflow-wrap: anywhere;
    }
    .t2c-price {
      font-size: 13px;
      font-weight: 500;
      font-variant-numeric: tabular-nums;
      line-height: 1.3;
      color: #eee;
    }
    .t2c-ov-score {
      margin-top: 6px;
      font-size: 11px;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      letter-spacing: 0.02em;
      line-height: 1;
      color: #f5f5f5;
    }
    .t2c-ov-score span { color: #888; margin-right: 2px; font-weight: 600; letter-spacing: 0.04em; }
    .t2c-more {
      display: inline-block;
      margin-top: 12px;
      padding-bottom: 2px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.45);
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 0.02em;
      line-height: 1.2;
      color: #fff;
      text-decoration: none;
      cursor: pointer;
    }
    .t2c-more:hover { border-bottom-color: #fff; }
    @media (max-width: 768px) {
      .t2c-face--back { padding: 12px 12px 11px; }
      .t2c-back-top { font-size: 11px; }
      .t2c-brand { font-size: 9px; letter-spacing: 0.06em; margin-bottom: 3px; }
      .t2c-name { font-size: 12.5px; line-height: 1.3; margin-bottom: 4px; }
      .t2c-price { font-size: 11px; }
      .t2c-ov-score { font-size: 10px; margin-top: 5px; }
      .t2c-more { font-size: 10.5px; margin-top: 8px; }
    }
  `;
  document.head.appendChild(style);

  const isTouch = !!(window.matchMedia && window.matchMedia('(hover: none)').matches);
  let allItems = [];
  let currentFloor = 'ALL';

  function imgUrl(image) {
    return /^https?:\/\//i.test(image) ? image : `${baseUrl}/${String(image).replace(/^\/+/, '')}`;
  }

  function scoreText(item) {
    if (item.score === null || item.score === undefined || item.score === '') return '';
    const n = Number(item.score);
    return Number.isFinite(n) ? n.toFixed(1) : '';
  }

  function cardInner(item, idx) {
    const rank = String(idx + 1).padStart(2, '0');
    const score = scoreText(item);
    const media = item.image
      ? `<img src="${esc(imgUrl(item.image))}" alt="${esc(item.brand)} ${esc(item.name)}" loading="lazy" decoding="async">`
      : `<div class="t2c-placeholder">${esc(item.brand)}</div>`;
    return `
      <div class="t2c-card-inner">
        <div class="t2c-face t2c-face--front">
          <span class="t2c-rank">${rank}</span>
          <span class="t2c-floor-badge">${esc(item.floor)}</span>
          <div class="t2c-img-wrap">${media}</div>
          ${score ? `<span class="t2c-score"><span class="t2c-score-label">T2C</span> ${score}</span>` : ''}
        </div>
        <div class="t2c-face t2c-face--back">
          <div class="t2c-back-top">
            <span class="t2c-back-rank">${rank}</span>
            <span class="t2c-back-floor">${esc(item.floor)}</span>
          </div>
          <div class="t2c-back-body">
            <div class="t2c-brand">${esc(item.brand)}</div>
            <div class="t2c-name">${esc(item.name)}</div>
            ${item.price ? `<div class="t2c-price">${esc(item.price)}</div>` : ''}
            ${score ? `<div class="t2c-ov-score"><span>T2C</span> ${score}</div>` : ''}
            ${item.url ? `<a class="t2c-more" href="${esc(item.url)}" target="_blank" rel="noopener noreferrer">자세히 보기 →</a>` : ''}
          </div>
        </div>
      </div>
    `;
  }

  function closeOpenCards() {
    container.querySelectorAll('.t2c-card.is-open').forEach(c => c.classList.remove('is-open'));
  }

  document.addEventListener('click', (e) => {
    const target = e.target;
    if (!(target instanceof Element) || !target.closest('#t2c-gift-dept .t2c-card')) {
      closeOpenCards();
    }
  });

  function render(updatedAt) {
    const filtered = currentFloor === 'ALL'
      ? allItems
      : allItems.filter(item => item.floor === currentFloor);

    container.innerHTML = `
      <div class="t2c-header">
        <div>
          <h2 class="t2c-title">T2C GIFT DEPARTMENT</h2>
          <div class="t2c-meta">${esc(updatedAt)} 기준 · 큐레이션 실시간 랭킹</div>
        </div>
        <div class="t2c-tabs">
          <button class="t2c-tab ${currentFloor === 'ALL' ? 'active' : ''}" data-floor="ALL">전체</button>
          <button class="t2c-tab ${currentFloor === '1F' ? 'active' : ''}" data-floor="1F">1F 일상</button>
          <button class="t2c-tab ${currentFloor === '2F' ? 'active' : ''}" data-floor="2F">2F 의미</button>
          <button class="t2c-tab ${currentFloor === '3F' ? 'active' : ''}" data-floor="3F">3F 특별</button>
        </div>
      </div>
      <div class="t2c-index-note"><span class="t2c-index-label">T2C 지수</span> 제품의 완성도와 사용자 반응을 기반으로 독자적인 기준에 따라 선물 지수를 표기합니다. 온라인의 다양한 반응과 후기, 함께 쓰이는 언어 등의 데이터 흐름에 따라 점수는 매시간 달라질 수 있습니다.</div>
      <div class="t2c-grid">
        ${filtered.map((item, idx) => `<div class="t2c-card${item.image ? ' t2c-has-photo' : ''}">${cardInner(item, idx)}</div>`).join('')}
      </div>
    `;

    container.querySelectorAll('.t2c-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        currentFloor = btn.dataset.floor;
        closeOpenCards();
        render(updatedAt);
      });
    });

    // 모바일 터치: 카드를 탭하면 .is-open 으로 3D 180° 회전, 열린 상태에서 '자세히 보기 →'를 누르면 새 탭으로 이동
    if (isTouch) {
      container.querySelectorAll('.t2c-card').forEach(card => {
        card.addEventListener('click', (e) => {
          if (e.target instanceof Element && e.target.closest('.t2c-more')) return;
          const wasOpen = card.classList.contains('is-open');
          closeOpenCards();
          if (!wasOpen) card.classList.add('is-open');
        });
      });
    }
  }

  fetch(`${baseUrl}/top100.json?t=${Date.now()}`)
    .then(res => res.json())
    .then(data => {
      allItems = data.items || [];
      render(data.updated_at || data.updatedAt || '');
    })
    .catch(() => {
      container.innerHTML = '<p style="padding:40px;text-align:center;color:#999;">데이터를 불러오는 중 문제가 발생했습니다.</p>';
    });
})();
