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
      aspect-ratio: 1 / 1.08;
      perspective: 1100px;
      -webkit-perspective: 1100px;
      background: #f2f2f2;
      border-radius: 6px;
      color: inherit;
      -webkit-tap-highlight-color: transparent;
    }
    @media (max-width: 768px) {
      .t2c-card { aspect-ratio: 4 / 5; }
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
      flex-direction: column;
      align-items: stretch;
      padding: 0;
      pointer-events: auto;
    }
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
    .t2c-card:focus-within .t2c-card-inner { transform: rotateY(180deg); }
    .t2c-card:focus-within .t2c-face { box-shadow: 0 8px 18px rgba(17, 17, 17, 0.10); }
    .t2c-card:focus-within .t2c-face--front { pointer-events: none; }
    .t2c-card:focus-within .t2c-face--back { pointer-events: auto; }
    @media (prefers-reduced-motion: reduce) {
      .t2c-card-inner { transition: none; }
      .t2c-face { transition: none; }
      .t2c-modal-backdrop, .t2c-modal-sheet { transition: none; }
    }
    .t2c-rank {
      position: absolute;
      top: 14px;
      left: 16px;
      font-size: 13px;
      font-weight: 600;
      line-height: 1;
      color: #111;
      z-index: 2;
    }
    .t2c-floor-badge {
      position: absolute;
      top: 14px;
      right: 16px;
      font-size: 11px;
      line-height: 1;
      color: #999;
      z-index: 2;
    }
    /* 앞면 하단 정보: 상품명 + T2C 지수 (이미지와 겹치지 않게 플렉스 하단 고정) */
    .t2c-front-info {
      flex: 0 0 auto;
      padding: 0 16px 12px;
      min-width: 0;
    }
    .t2c-front-name {
      font-size: 14px;
      font-weight: 700;
      line-height: 1.3;
      letter-spacing: -0.01em;
      color: #111;
      word-break: keep-all;
      overflow-wrap: anywhere;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
      margin-bottom: 4px;
    }
    .t2c-score {
      display: flex;
      align-items: baseline;
      gap: 4px;
      line-height: 1;
      white-space: nowrap;
      pointer-events: none;
    }
    .t2c-score .t2c-score-label {
      font-size: 11.5px;
      font-weight: 500;
      letter-spacing: 0.01em;
      color: #555;
    }
    .t2c-score .t2c-score-num {
      font-size: 13px;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      letter-spacing: 0.02em;
      color: #111;
    }
    .t2c-img-wrap {
      flex: 1 1 auto;
      min-height: 0;
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 36px 10px 2px;
      overflow: hidden;
    }
    .t2c-img-wrap img {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: contain;
      padding: 0;
    }
    @media (max-width: 768px) {
      .t2c-rank { top: 11px; left: 12px; font-size: 12px; }
      .t2c-floor-badge { top: 11px; right: 12px; font-size: 10px; }
      .t2c-front-info { padding: 0 12px 9px; }
      .t2c-front-name { font-size: 12px; margin-bottom: 3px; }
      .t2c-score { gap: 3px; }
      .t2c-score .t2c-score-label { font-size: 10.5px; }
      .t2c-score .t2c-score-num { font-size: 12px; }
      .t2c-img-wrap { padding: 30px 6px 2px; }
    }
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
    .t2c-comment {
      margin-top: 7px;
      font-size: 12px;
      line-height: 1.45;
      color: #ccc;
      word-break: keep-all;
      overflow-wrap: anywhere;
    }
    .t2c-ov-score {
      margin-top: 7px;
      display: flex;
      align-items: baseline;
      gap: 4px;
      line-height: 1;
      white-space: nowrap;
    }
    .t2c-ov-score .t2c-ov-label {
      font-size: 11px;
      font-weight: 500;
      letter-spacing: 0.02em;
      color: #aaa;
    }
    .t2c-ov-score .t2c-ov-num {
      font-size: 13px;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      letter-spacing: 0.02em;
      color: #fff;
    }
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
    /* 모바일 터치 상세 모달 (바텀시트) */
    .t2c-modal {
      position: fixed;
      inset: 0;
      z-index: 2147483000;
      display: flex;
      align-items: flex-end;
      justify-content: center;
      pointer-events: none;
    }
    .t2c-modal-backdrop {
      position: absolute;
      inset: 0;
      background: rgba(0, 0, 0, 0.55);
      opacity: 0;
      transition: opacity 0.25s ease;
    }
    .t2c-modal-sheet {
      position: relative;
      width: 100%;
      max-width: 480px;
      max-height: 88vh;
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
      background: #161616;
      color: #f5f5f5;
      border: 1px solid #161616;
      border-radius: 18px 18px 0 0;
      padding: 18px 20px calc(22px + env(safe-area-inset-bottom, 0px));
      transform: translateY(28px);
      opacity: 0;
      transition: transform 0.3s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.22s ease;
    }
    .t2c-modal.is-open { pointer-events: auto; }
    .t2c-modal.is-open .t2c-modal-backdrop { opacity: 1; }
    .t2c-modal.is-open .t2c-modal-sheet { transform: translateY(0); opacity: 1; }
    .t2c-modal-head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
    }
    .t2c-modal-thumb {
      width: 76px;
      height: 76px;
      flex: 0 0 auto;
      background: #fff;
      border: 1px solid #e6e6e6;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
    }
    .t2c-modal-thumb img {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: contain;
    }
    .t2c-modal-thumb .t2c-placeholder {
      width: 100%;
      height: 100%;
      border-radius: 0;
    }
    .t2c-modal-close {
      flex: 0 0 auto;
      width: 34px;
      height: 34px;
      border: 1px solid rgba(255, 255, 255, 0.22);
      border-radius: 50%;
      background: transparent;
      color: #ddd;
      font-family: inherit;
      font-size: 20px;
      line-height: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      padding: 0;
      box-shadow: none;
      -webkit-appearance: none;
      appearance: none;
    }
    .t2c-modal-close:active { background: rgba(255, 255, 255, 0.08); }
    .t2c-modal-idx {
      margin-top: 14px;
      display: flex;
      align-items: center;
      gap: 5px;
      font-size: 12px;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      letter-spacing: 0.02em;
      color: #777;
      line-height: 1;
    }
    .t2c-modal-brand {
      margin-top: 10px;
      font-size: 11px;
      font-weight: 500;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #aaa;
      line-height: 1.3;
      overflow-wrap: anywhere;
    }
    .t2c-modal-name {
      margin-top: 4px;
      font-size: 19px;
      font-weight: 700;
      line-height: 1.3;
      letter-spacing: -0.01em;
      color: #fff;
      word-break: keep-all;
      overflow-wrap: anywhere;
    }
    .t2c-modal-price {
      margin-top: 6px;
      font-size: 14px;
      font-weight: 500;
      font-variant-numeric: tabular-nums;
      color: #eee;
      line-height: 1.3;
    }
    .t2c-modal-score {
      margin-top: 8px;
      display: flex;
      align-items: baseline;
      gap: 5px;
      line-height: 1;
    }
    .t2c-modal-score .t2c-ov-label { font-size: 12px; font-weight: 500; color: #aaa; letter-spacing: 0.02em; }
    .t2c-modal-score .t2c-ov-num { font-size: 15px; font-weight: 700; font-variant-numeric: tabular-nums; color: #fff; letter-spacing: 0.02em; }
    .t2c-modal-comment {
      margin-top: 12px;
      padding-top: 12px;
      border-top: 1px solid rgba(255, 255, 255, 0.14);
      font-size: 13px;
      line-height: 1.55;
      color: #ccc;
      word-break: keep-all;
      overflow-wrap: anywhere;
    }
    .t2c-modal .t2c-more { margin-top: 16px; font-size: 13px; }
    @media (max-width: 768px) {
      .t2c-face--back { padding: 12px 12px 11px; }
      .t2c-back-top { font-size: 11px; }
      .t2c-brand { font-size: 9px; letter-spacing: 0.06em; margin-bottom: 3px; }
      .t2c-name { font-size: 12.5px; line-height: 1.3; margin-bottom: 4px; }
      .t2c-price { font-size: 11px; }
      .t2c-comment { font-size: 10.5px; margin-top: 5px; }
      .t2c-ov-score { margin-top: 5px; gap: 3px; }
      .t2c-ov-score .t2c-ov-label { font-size: 10px; }
      .t2c-ov-score .t2c-ov-num { font-size: 11.5px; }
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

  function sortByScore(list) {
    return list.slice().sort((a, b) => {
      const sa = Number(a.score), sb = Number(b.score);
      if (Number.isFinite(sa) && Number.isFinite(sb) && sb !== sa) return sb - sa;
      return Number(a.sheet_rank || 0) - Number(b.sheet_rank || 0);
    });
  }

  function cardInner(item, rankNum) {
    const rank = String(rankNum).padStart(2, '0');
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
          <div class="t2c-front-info">
            <div class="t2c-front-name">${esc(item.name)}</div>
            ${score ? `<div class="t2c-score"><span class="t2c-score-label">T2C 지수</span> <span class="t2c-score-num">${score}</span></div>` : ''}
          </div>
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
            ${item.comment ? `<div class="t2c-comment">${esc(item.comment)}</div>` : ''}
            ${score ? `<div class="t2c-ov-score"><span class="t2c-ov-label">T2C 지수</span> <span class="t2c-ov-num">${score}</span></div>` : ''}
            ${item.url ? `<a class="t2c-more" href="${esc(item.url)}" target="_blank" rel="noopener noreferrer">자세히 보기 →</a>` : ''}
          </div>
        </div>
      </div>
    `;
  }

  // 모바일 터치 상세 모달 (바텀시트)
  let modalEl = null;
  let modalPrevOverflow = null;

  function ensureModal() {
    if (modalEl) return modalEl;
    modalEl = document.createElement('div');
    modalEl.className = 't2c-modal';
    modalEl.setAttribute('aria-hidden', 'true');
    modalEl.innerHTML = '<div class="t2c-modal-backdrop"></div><div class="t2c-modal-sheet" role="dialog" aria-modal="true"></div>';
    container.appendChild(modalEl);
    modalEl.querySelector('.t2c-modal-backdrop').addEventListener('click', closeModal);
    modalEl.querySelector('.t2c-modal-sheet').addEventListener('click', (e) => {
      const t = e.target;
      if (t instanceof Element && t.closest('.t2c-modal-close')) { closeModal(); return; }
      if (t instanceof Element && t.closest('.t2c-more')) { setTimeout(closeModal, 0); }
    });
    return modalEl;
  }

  function openModal(item, rankNum) {
    const m = ensureModal();
    const sheet = m.querySelector('.t2c-modal-sheet');
    const rank = String(rankNum).padStart(2, '0');
    const score = scoreText(item);
    const thumb = item.image
      ? `<img src="${esc(imgUrl(item.image))}" alt="${esc(item.brand)} ${esc(item.name)}" loading="lazy" decoding="async">`
      : `<div class="t2c-placeholder">${esc(item.brand)}</div>`;
    sheet.innerHTML = `
      <div class="t2c-modal-head">
        <div class="t2c-modal-thumb">${thumb}</div>
        <button class="t2c-modal-close" type="button" aria-label="닫기">×</button>
      </div>
      <div class="t2c-modal-idx"><span>${rank}</span><span>·</span><span>${esc(item.floor)}</span></div>
      <div class="t2c-modal-brand">${esc(item.brand)}</div>
      <div class="t2c-modal-name">${esc(item.name)}</div>
      ${item.price ? `<div class="t2c-modal-price">${esc(item.price)}</div>` : ''}
      ${score ? `<div class="t2c-modal-score"><span class="t2c-ov-label">T2C 지수</span> <span class="t2c-ov-num">${score}</span></div>` : ''}
      ${item.comment ? `<div class="t2c-modal-comment">${esc(item.comment)}</div>` : ''}
      ${item.url ? `<a class="t2c-more" href="${esc(item.url)}" target="_blank" rel="noopener noreferrer">자세히 보기 →</a>` : ''}
    `;
    if (modalPrevOverflow === null) modalPrevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    m.setAttribute('aria-hidden', 'false');
    void m.offsetWidth;
    m.classList.add('is-open');
  }

  function closeModal() {
    if (!modalEl) return;
    modalEl.classList.remove('is-open');
    modalEl.setAttribute('aria-hidden', 'true');
    if (modalPrevOverflow !== null) {
      document.body.style.overflow = modalPrevOverflow;
      modalPrevOverflow = null;
    }
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });

  function render(updatedAt) {
    // 항상 score 내림차순(동점 시 sheet_rank 오름차순)으로 정렬해 순위(01~79)를 매기고, 탭은 그 순서를 유지한 채 거른다
    const ordered = sortByScore(allItems).map((item, i) => ({ item, rank: i + 1 }));
    const filtered = currentFloor === 'ALL'
      ? ordered
      : ordered.filter(o => o.item.floor === currentFloor);

    let root = container.querySelector('.t2c-root');
    if (!root) {
      root = document.createElement('div');
      root.className = 't2c-root';
      container.appendChild(root);
    }

    root.innerHTML = `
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
        ${filtered.map((o, idx) => { const item = o.item; return `<div class="t2c-card${item.image ? ' t2c-has-photo' : ''}" data-idx="${idx}" data-rank="${o.rank}">${cardInner(item, o.rank)}</div>`; }).join('')}
      </div>
    `;

    root.querySelectorAll('.t2c-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        currentFloor = btn.dataset.floor;
        closeModal();
        render(updatedAt);
      });
    });

    // 모바일 터치: 카드를 탭하면 상세 모달(바텀시트)을 연다. '자세히 보기 →'는 모달 안에서만
    if (isTouch) {
      root.querySelectorAll('.t2c-card').forEach(card => {
        card.addEventListener('click', (e) => {
          if (e.target instanceof Element && e.target.closest('.t2c-more')) return;
          const idx = Number(card.dataset.idx);
          const entry = filtered[idx];
          if (entry) openModal(entry.item, Number(card.dataset.rank) || entry.rank);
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
