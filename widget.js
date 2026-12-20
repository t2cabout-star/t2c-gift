(function () {
  const scriptEl = document.currentScript;
  const baseUrl = scriptEl ? scriptEl.src.replace(/\/widget\.js.*$/, '') : '.';
  const container = document.getElementById('t2c-gift-dept');
  if (!container) return;

  const STYLE_ID = 't2c-gift-dept-style';
  const CAPACITY = 100;
  const CONCEPT_LINE = 'T2C 백화점은 100개의 선물만을 큐레이션합니다. 선물로서의 매력과 유저 데이터를 기반하여 제안합니다';
  const CONCEPT_WORDS = CONCEPT_LINE.split(' ');
  const CONCEPT_TAIL = CONCEPT_WORDS.pop();
  const CONCEPT_HEAD = CONCEPT_WORDS.join(' ');
  const INDEX_TOOLTIP_TEXT = 'T2C 지수는 제품 평가(60)와 시장 반응(40)을 결합해 산출하는 선물 지표입니다. 검색·후기·선물 언급·쇼핑 데이터를 매시간 반영해 갱신합니다.';

  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  if (!document.getElementById(STYLE_ID)) {
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      #t2c-gift-dept {
        --t2c-bg: transparent;
        --t2c-surface: #ffffff;
        --t2c-surface-subtle: #f7f7f7;
        --t2c-text: #111111;
        --t2c-text-faint: #8c8c8c;
        --t2c-hair: #e5e5e5;
        --t2c-meta: #8e8e8e;
        --t2c-surface-hover: #fafafa;
        --t2c-tab-fg: #8e8e8e;
        --t2c-clock-ink: #141414;
        --t2c-clock-face: rgba(255, 252, 244, 0.92);
        --t2c-dormer-hi: rgba(255, 198, 122, 0.42);
        --t2c-dormer-mid: rgba(255, 208, 146, 0.14);
        --t2c-arch-glow: rgba(255, 208, 146, 0.20);
        /* 뒷면(PC 플립 카드·모바일 상세 시트) — 라이트: 갤러리 화이트 */
        --t2c-back-bg: #fafafa;
        --t2c-back-bg-hover: #f4f4f4;
        --t2c-back-hair: #e5e5e5;
        --t2c-back-fg: #141414;
        --t2c-back-muted: #6b6b6b;
        --t2c-back-faint: #6b6b6b;
        --t2c-back-comment: #3a3a3a;
        --t2c-back-tip: #666666;
        --t2c-back-label: #6b6b6b;
        --t2c-back-strong: #141414;
        --t2c-back-price: #141414;
        --t2c-back-delta-up: #141414;
        --t2c-back-delta-down: #666666;
        --t2c-back-new-bg: #141414;
        --t2c-back-new-fg: #ffffff;
        --t2c-back-btn: #6b6b6b;
        --t2c-back-btn-hi: #141414;
        --t2c-back-btn-bg: rgba(0, 0, 0, 0.06);
        --t2c-back-ring: #141414;
        --t2c-back-more-line: #141414;
        --t2c-sheet-bg: #ffffff;
        --t2c-sheet-border: #e5e5e5;
        --t2c-sheet-rule: #ececec;
        --t2c-sheet-thumb-border: #e5e5e5;
        --t2c-sheet-close-border: #d4d4d4;
        --t2c-sheet-close-fg: #141414;
        --t2c-sheet-close-active-bg: rgba(0, 0, 0, 0.06);
        --t2c-sheet-meta: #666666;
        --t2c-tooltip-bg: #141414;
        --t2c-tooltip-fg: #f4f4f4;
        --t2c-tooltip-border: rgba(255, 255, 255, 0.14);
        --t2c-focus-ring: #111111;
        --t2c-delta-up: #111111;
        --t2c-delta-down: #767676;
        --t2c-delta-new-bg: #111111;
        --t2c-delta-new-fg: #ffffff;
        --t2c-facade-ink: rgba(20, 20, 20, 0.45);
        --t2c-facade-bg: #ffffff;

        font-family: -apple-system, BlinkMacSystemFont, "Pretendard", "Apple SD Gothic Neo", sans-serif;
        color: var(--t2c-text);
        background: var(--t2c-bg);
        max-width: 1160px;
        margin: 0 auto;
        box-sizing: border-box;
        -webkit-font-smoothing: antialiased;
      }
      @media (prefers-color-scheme: dark) {
        #t2c-gift-dept {
          --t2c-bg: #111111;
          --t2c-surface: #1a1a1a;
          --t2c-surface-subtle: #222222;
          --t2c-text: #ececec;
          --t2c-text-faint: #737373;
          --t2c-hair: #2c2c2c;
          --t2c-meta: #8a8a8a;
          --t2c-surface-hover: #202020;
          --t2c-tab-fg: #8e8e8e;
          --t2c-clock-ink: #ececec;
          --t2c-clock-face: rgba(24, 21, 16, 0.90);
          --t2c-dormer-hi: rgba(255, 216, 154, 0.50);
          --t2c-dormer-mid: rgba(255, 216, 154, 0.16);
          --t2c-arch-glow: rgba(255, 214, 150, 0.22);
          --t2c-tooltip-bg: #ececec;
          --t2c-tooltip-fg: #111111;
          --t2c-tooltip-border: rgba(0, 0, 0, 0.12);
          --t2c-focus-ring: #ececec;
          --t2c-delta-up: #ececec;
          --t2c-delta-down: #8a8a8a;
          --t2c-delta-new-bg: #ececec;
          --t2c-delta-new-fg: #111111;
          --t2c-facade-ink: rgba(236, 236, 236, 0.48);
          --t2c-facade-bg: #141414;
          --t2c-back-bg: #161616;
          --t2c-back-bg-hover: #1a1a1a;
          --t2c-back-hair: transparent;
          --t2c-back-fg: #f5f5f5;
          --t2c-back-muted: #aaaaaa;
          --t2c-back-faint: #7a7a7a;
          --t2c-back-comment: #cccccc;
          --t2c-back-tip: #999999;
          --t2c-back-label: #8a8a8a;
          --t2c-back-strong: #ffffff;
          --t2c-back-price: #eeeeee;
          --t2c-back-delta-up: #f3f3f3;
          --t2c-back-delta-down: #8a8a8a;
          --t2c-back-new-bg: #f3f3f3;
          --t2c-back-new-fg: #111111;
          --t2c-back-btn: #aaaaaa;
          --t2c-back-btn-hi: #ffffff;
          --t2c-back-btn-bg: rgba(255, 255, 255, 0.12);
          --t2c-back-ring: rgba(255, 255, 255, 0.55);
          --t2c-back-more-line: rgba(255, 255, 255, 0.45);
          --t2c-sheet-bg: #161616;
          --t2c-sheet-border: #2c2c2c;
          --t2c-sheet-rule: rgba(255, 255, 255, 0.14);
          --t2c-sheet-thumb-border: #2e2e2e;
          --t2c-sheet-close-border: rgba(255, 255, 255, 0.22);
          --t2c-sheet-close-fg: #dddddd;
          --t2c-sheet-close-active-bg: rgba(255, 255, 255, 0.08);
          --t2c-sheet-meta: #888888;
        }
      }
      html.t2c-dark #t2c-gift-dept {
        --t2c-bg: #111111;
        --t2c-surface: #1a1a1a;
        --t2c-surface-subtle: #222222;
        --t2c-text: #ececec;
        --t2c-text-faint: #737373;
        --t2c-hair: #2c2c2c;
        --t2c-meta: #8a8a8a;
        --t2c-surface-hover: #202020;
        --t2c-tab-fg: #8e8e8e;
        --t2c-clock-ink: #ececec;
        --t2c-clock-face: rgba(24, 21, 16, 0.90);
        --t2c-dormer-hi: rgba(255, 216, 154, 0.50);
        --t2c-dormer-mid: rgba(255, 216, 154, 0.16);
        --t2c-arch-glow: rgba(255, 214, 150, 0.22);
        --t2c-tooltip-bg: #ececec;
        --t2c-tooltip-fg: #111111;
        --t2c-tooltip-border: rgba(0, 0, 0, 0.12);
        --t2c-focus-ring: #ececec;
        --t2c-delta-up: #ececec;
        --t2c-delta-down: #8a8a8a;
        --t2c-delta-new-bg: #ececec;
        --t2c-delta-new-fg: #111111;
        --t2c-facade-ink: rgba(236, 236, 236, 0.48);
        --t2c-facade-bg: #141414;
        --t2c-back-bg: #161616;
        --t2c-back-bg-hover: #1a1a1a;
        --t2c-back-hair: transparent;
        --t2c-back-fg: #f5f5f5;
        --t2c-back-muted: #aaaaaa;
        --t2c-back-faint: #7a7a7a;
        --t2c-back-comment: #cccccc;
        --t2c-back-tip: #999999;
        --t2c-back-label: #8a8a8a;
        --t2c-back-strong: #ffffff;
        --t2c-back-price: #eeeeee;
        --t2c-back-delta-up: #f3f3f3;
        --t2c-back-delta-down: #8a8a8a;
        --t2c-back-new-bg: #f3f3f3;
        --t2c-back-new-fg: #111111;
        --t2c-back-btn: #aaaaaa;
        --t2c-back-btn-hi: #ffffff;
        --t2c-back-btn-bg: rgba(255, 255, 255, 0.12);
        --t2c-back-ring: rgba(255, 255, 255, 0.55);
        --t2c-back-more-line: rgba(255, 255, 255, 0.45);
        --t2c-sheet-bg: #161616;
        --t2c-sheet-border: #2c2c2c;
        --t2c-sheet-rule: rgba(255, 255, 255, 0.14);
        --t2c-sheet-thumb-border: #2e2e2e;
        --t2c-sheet-close-border: rgba(255, 255, 255, 0.22);
        --t2c-sheet-close-fg: #dddddd;
        --t2c-sheet-close-active-bg: rgba(255, 255, 255, 0.08);
        --t2c-sheet-meta: #888888;
      }

      #t2c-gift-dept *,
      #t2c-gift-dept *::before,
      #t2c-gift-dept *::after {
        box-sizing: border-box;
      }

      /* ── 터치 탭 하이라이트 제거 (iOS Safari 등) ── */
      #t2c-gift-dept button,
      #t2c-gift-dept a,
      #t2c-gift-dept .t2c-card,
      #t2c-gift-dept [tabindex],
      #t2c-gift-dept .t2c-tab,
      #t2c-gift-dept .t2c-info-btn,
      #t2c-gift-dept .t2c-more,
      #t2c-gift-dept .t2c-modal-close,
      #t2c-gift-dept .t2c-modal-backdrop,
      button.t2c-theme-toggle {
        -webkit-tap-highlight-color: transparent;
      }
      #t2c-gift-dept .t2c-more { text-decoration: none; }

      /* ── ① 백화점 파사드 (A안 파리 펜화 + 조용한 키네틱) ── */
      .t2c-root {
        width: 100%;
      }
      /* 지붕: 투명 WebP 펜 라인아트 (라이트=검정 잉크 / 다크=invert 흰 잉크) */
      .t2c-facade-roof-wrap {
        position: relative;
        width: 100%;
        line-height: 0;
        overflow: hidden;
        transform-origin: 50% 100%;
      }
      .t2c-facade-roof {
        display: block;
        width: 100%;
        height: auto;
        opacity: 0.85;
        user-select: none;
        -webkit-user-select: none;
        pointer-events: none;
        transition: filter 0.45s ease, opacity 0.45s ease;
      }
      @media (prefers-color-scheme: dark) {
        .t2c-facade-roof { filter: invert(1); opacity: 0.7; }
      }
      html.t2c-dark .t2c-facade-roof { filter: invert(1); opacity: 0.7; }

      /* 지붕 라이브 레이어: 중앙 아치 시계(단 하나의 키네틱 초점) + 도머 4개 은은한 호흡 */
      .t2c-roof-fx {
        position: absolute;
        inset: 0;
        pointer-events: none;
        transition: opacity 0.45s ease;
      }
      /* 라이트 ↔ 다크: 0.45s 건축적 페이드 (잠시 가라앉았다가 새 빛으로 정착) */
      .t2c-root.t2c-facade-switching .t2c-roof-fx {
        opacity: 0.55;
        transition: opacity 0.2s ease;
      }
      .t2c-root.t2c-facade-switching .t2c-facade-roof {
        opacity: 0.55;
        transition: opacity 0.2s ease;
      }
      /* 도머 창 4개: 실측 유리 타원 중심(facade-roof.webp 1269×398)
         w1 (14.46%, 56.1%) · w2 (27.97%, 56.1%) · w3 (71.99%, 56.1%) · w4 (85.42%, 56.1%) */
      .t2c-dormer-glow {
        position: absolute;
        transform: translate(-50%, -50%);
        border-radius: 50%;
        background: radial-gradient(ellipse at center, var(--t2c-dormer-hi) 0%, var(--t2c-dormer-mid) 46%, rgba(0, 0, 0, 0) 74%);
        opacity: 0.4;
        will-change: opacity;
        animation: t2cDormerBreath 7s ease-in-out infinite;
        transition: background 0.45s ease;
      }
      .t2c-dormer-glow--1 { left: 14.46%; top: 56.1%; width: 4.4%; height: 20%; animation-duration: 6.4s; animation-delay: -0.8s; }
      .t2c-dormer-glow--2 { left: 27.97%; top: 56.1%; width: 4.4%; height: 20%; animation-duration: 7.4s; animation-delay: -3.1s; }
      .t2c-dormer-glow--3 { left: 71.99%; top: 56.1%; width: 4.4%; height: 20%; animation-duration: 6.8s; animation-delay: -1.9s; }
      .t2c-dormer-glow--4 { left: 85.42%; top: 56.1%; width: 4.4%; height: 20%; animation-duration: 7.8s; animation-delay: -4.6s; }

      /* 중앙 아치 창: 실측 유리 중심 (49.92%, 53.64%), 지름 4.5%(=57px/1269px) */
      .t2c-arch-glow {
        position: absolute;
        left: 49.92%;
        top: 53.6%;
        width: 12.5%;
        height: 32%;
        transform: translate(-50%, -50%);
        border-radius: 50%;
        background: radial-gradient(ellipse at center, var(--t2c-arch-glow) 0%, rgba(0, 0, 0, 0) 70%);
        opacity: 0.5;
        will-change: opacity;
        animation: t2cArchBreath 8s ease-in-out infinite;
        transition: background 0.45s ease;
      }
      .t2c-clock {
        position: absolute;
        left: 49.92%;
        top: 53.64%;
        width: 4.5%;
        aspect-ratio: 1 / 1;
        transform: translate(-50%, -50%);
      }
      .t2c-clock-svg {
        display: block;
        width: 100%;
        height: 100%;
        overflow: visible;
      }
      .t2c-clock-face {
        fill: var(--t2c-clock-face);
        transition: fill 0.45s ease;
      }
      .t2c-clock-ring {
        fill: none;
        stroke: var(--t2c-clock-ink);
        stroke-width: 1;
        opacity: 0.86;
        transition: stroke 0.45s ease;
      }
      .t2c-clock-tick {
        stroke: var(--t2c-clock-ink);
        stroke-width: 0.8;
        opacity: 0.32;
        transition: stroke 0.45s ease;
      }
      .t2c-clock-tick--major { opacity: 0.76; }
      .t2c-clock-hand {
        stroke: var(--t2c-clock-ink);
        stroke-linecap: round;
        transform-box: view-box;
        transform-origin: 50% 50%;
        transition: stroke 0.45s ease, transform 0.25s cubic-bezier(0.4, 0, 0.2, 1);
      }
      .t2c-clock-hour { stroke-width: 1.4; }
      .t2c-clock-minute { stroke-width: 1.05; }
      .t2c-clock-second {
        stroke: var(--t2c-clock-ink);
        stroke-width: 0.85;
        stroke-linecap: round;
        opacity: 0.72;
        transform-box: view-box;
        transform-origin: 50% 50%;
        transition: stroke 0.45s ease, transform 0.18s cubic-bezier(0.3, 0, 0.2, 1);
      }
      .t2c-clock-pin {
        fill: var(--t2c-clock-ink);
        transition: fill 0.45s ease;
      }

      /* 유니파이드 파사드: 지붕 + T2C DEPARTMENT 간판이 하나의 건축 블록 (동일 펜 잉크) */
      .t2c-facade {
        position: relative;
        width: 100%;
        background: var(--t2c-facade-bg);
        transition: background-color 0.45s ease;
      }

      /* 건물 몸체: 지붕 베이스 기둥 라인(x=35.5 / 1232.5 of 1269)과 같은 x에서 시작하는
         단일 1px 헤어라인 외곽 (파사드 하단선 → 탭 바·그리드가 한 선으로 이어짐) */
      .t2c-building {
        position: relative;
        margin-left: calc(2.79748% - 0.5px);
        margin-right: calc(2.87628% - 0.5px);
        border-left: 1px solid var(--t2c-hair);
        border-right: 1px solid var(--t2c-hair);
        transition: border-color 0.45s ease;
      }

      /* 간판: 지붕과 같은 펜 잉크 라인으로 닫히는 파사드 하단부
         (좌·우 = 지붕 베이스 기둥 라인, 하단 = 간판/탭 바 경계선, 상단 = 지붕 그림의 베이스 라인) */
      .t2c-facade-sign {
        position: relative;
        display: flex;
        flex-direction: column;
        align-items: center;
        text-align: center;
        margin-left: calc(2.79748% - 0.5px);
        margin-right: calc(2.87628% - 0.5px);
        padding: 38px 24px 34px;
        background: var(--t2c-facade-bg);
        border-left: 1px solid var(--t2c-facade-ink);
        border-right: 1px solid var(--t2c-facade-ink);
        border-bottom: 1px solid var(--t2c-facade-ink);
        transition: border-color 0.45s ease, background-color 0.45s ease;
      }
      .t2c-title {
        font-size: 21px;
        font-weight: 600;
        letter-spacing: 0.18em;
        line-height: 1.2;
        margin: 0;
        color: var(--t2c-text);
      }
      .t2c-concept {
        margin: 13px 0 0;
        font-size: 12.5px;
        line-height: 1.65;
        color: var(--t2c-meta);
        word-break: keep-all;
        max-width: 780px;
      }
      .t2c-concept .t2c-nowrap {
        display: inline-block;
        white-space: nowrap;
      }

      /* 탭 바: 밑줄형 모노크롬 텍스트 탭 (비활성 #8e8e8e / 활성 잉크 + 1px 밑줄) */
      .t2c-header {
        position: relative;
        display: flex;
        justify-content: center;
        align-items: center;
        padding: 18px 16px 16px;
        border-bottom: 1px solid var(--t2c-hair);
        transition: border-color 0.45s ease;
      }
      .t2c-tabs {
        display: flex;
        justify-content: center;
        align-items: center;
        gap: 30px;
        flex-wrap: wrap;
      }
      .t2c-tab {
        position: relative;
        background: transparent;
        border: none;
        border-bottom: 1px solid transparent;
        border-radius: 0;
        box-shadow: none;
        -webkit-appearance: none;
        appearance: none;
        padding: 4px 1px 6px;
        margin: 0;
        font-family: inherit;
        font-size: 13px;
        font-weight: 500;
        letter-spacing: 0.03em;
        line-height: 1.2;
        cursor: pointer;
        color: var(--t2c-tab-fg);
        transition: color 0.2s ease, border-color 0.2s ease;
      }
      .t2c-tab:hover {
        color: var(--t2c-text);
        background: transparent;
        border-color: transparent;
        border-bottom-color: var(--t2c-meta);
        box-shadow: none;
      }
      /* 포인터 포커스 — 테마 전역 button:focus/hover의 파란 배경·테두리·아웃라인 차단 */
      .t2c-tab:focus:not(:focus-visible) {
        outline: none;
        box-shadow: none;
        background: transparent;
        border-color: transparent;
        color: var(--t2c-tab-fg);
      }
      .t2c-tab:focus-visible {
        outline: 1px solid currentColor;
        outline-offset: 2px;
        box-shadow: none;
      }
      .t2c-tab.active,
      .t2c-tab.active:focus,
      .t2c-tab.active:focus:not(:focus-visible) {
        color: var(--t2c-text);
        border-bottom-color: var(--t2c-text);
        background: transparent;
      }

      /* 그리드 하단 메타(기준 시각) */
      .t2c-foot {
        display: flex;
        justify-content: flex-end;
        align-items: center;
        padding: 11px 18px 13px;
        min-height: 0;
        border-top: 1px solid var(--t2c-hair);
        transition: border-color 0.45s ease;
      }
      .t2c-meta {
        font-size: 10.5px;
        letter-spacing: 0.02em;
        color: var(--t2c-meta);
        font-variant-numeric: tabular-nums;
      }

      /* ── 첫 진입 등장 애니메이션 (1회성, 총 1.1s 이내) ── */
      .t2c-root.t2c-intro .t2c-facade-roof-wrap {
        animation: t2cRoofReveal 0.75s cubic-bezier(0.22, 1, 0.36, 1) both;
      }
      .t2c-root.t2c-intro .t2c-facade-sign {
        animation: t2cFadeUp 0.5s cubic-bezier(0.22, 1, 0.36, 1) both;
        animation-delay: 0.22s;
      }
      .t2c-root.t2c-intro .t2c-header {
        animation: t2cFadeUp 0.45s cubic-bezier(0.22, 1, 0.36, 1) both;
        animation-delay: 0.42s;
      }
      @keyframes t2cRoofReveal {
        0% { opacity: 0; transform: scale(1.035); clip-path: inset(0 0 100% 0); }
        100% { opacity: 1; transform: scale(1); clip-path: inset(0 0 0 0); }
      }
      @keyframes t2cFadeUp {
        0% { opacity: 0; transform: translateY(10px); }
        100% { opacity: 1; transform: translateY(0); }
      }
      @keyframes t2cDormerBreath {
        0%, 100% { opacity: 0.36; }
        50% { opacity: 0.94; }
      }
      @keyframes t2cArchBreath {
        0%, 100% { opacity: 0.42; }
        50% { opacity: 0.86; }
      }

      /* ── T2C 지수 ⓘ 툴팁 버튼 & 포털 말풍선 ── */
      .t2c-info-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 16px;
        height: 16px;
        padding: 0;
        margin: 0;
        border: none;
        border-radius: 50%;
        box-shadow: none;
        -webkit-appearance: none;
        appearance: none;
        background: transparent;
        color: var(--t2c-text-faint);
        font-family: inherit;
        font-size: 12px;
        line-height: 1;
        cursor: pointer;
        vertical-align: middle;
        pointer-events: auto;
        transition: color 0.15s ease, background-color 0.15s ease;
      }
      .t2c-info-btn:hover,
      .t2c-info-btn:focus-visible,
      .t2c-info-btn[aria-expanded="true"] {
        color: var(--t2c-text);
        background: var(--t2c-surface-subtle);
      }
      /* 테마 전역 button:focus/hover(파란 배경·테두리) 차단 — 포커스 표시는 :focus-visible일 때만 */
      .t2c-info-btn:focus:not(:focus-visible) {
        outline: none;
        box-shadow: none;
        background: transparent;
        border-color: transparent;
        color: var(--t2c-text-faint);
      }
      .t2c-info-btn:focus-visible {
        outline: 1px solid currentColor;
        outline-offset: 2px;
        box-shadow: none;
        background: var(--t2c-surface-subtle);
        color: var(--t2c-text);
      }
      .t2c-face--back .t2c-info-btn,
      .t2c-modal-sheet .t2c-info-btn {
        color: var(--t2c-back-btn);
        background: transparent;
      }
      .t2c-face--back .t2c-info-btn:focus:not(:focus-visible),
      .t2c-modal-sheet .t2c-info-btn:focus:not(:focus-visible) {
        outline: none;
        box-shadow: none;
        background: transparent;
        border-color: transparent;
        color: var(--t2c-back-btn);
      }
      .t2c-face--back .t2c-info-btn:hover,
      .t2c-face--back .t2c-info-btn[aria-expanded="true"],
      .t2c-modal-sheet .t2c-info-btn:hover,
      .t2c-modal-sheet .t2c-info-btn[aria-expanded="true"] {
        color: var(--t2c-back-btn-hi);
        background: var(--t2c-back-btn-bg);
      }
      .t2c-face--back .t2c-info-btn:focus-visible,
      .t2c-modal-sheet .t2c-info-btn:focus-visible {
        color: var(--t2c-back-btn-hi);
        background: var(--t2c-back-btn-bg);
        outline: 1px solid var(--t2c-back-ring);
        outline-offset: 2px;
        box-shadow: none;
      }

      .t2c-tooltip {
        position: fixed;
        top: 0;
        left: 0;
        z-index: 2147483100;
        width: min(300px, calc(100vw - 24px));
        padding: 11px 13px;
        border-radius: 6px;
        background: var(--t2c-tooltip-bg);
        color: var(--t2c-tooltip-fg);
        border: 1px solid var(--t2c-tooltip-border);
        box-shadow: 0 10px 28px rgba(0, 0, 0, 0.24);
        font-size: 12px;
        line-height: 1.55;
        word-break: keep-all;
        opacity: 0;
        visibility: hidden;
        pointer-events: none;
        transform: translateY(4px);
        transition: opacity 0.16s ease, transform 0.16s ease, visibility 0.16s ease;
      }
      .t2c-tooltip.is-open {
        opacity: 1;
        visibility: visible;
        pointer-events: auto;
        transform: translateY(0);
      }

      /* ── 그리드 & ② 진열장: 단일 1px 헤어라인 그리드 (평면·저소음, 미술관 선반) ── */
      .t2c-grid {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 1px;
        padding: 0;
        background: var(--t2c-hair);
        transition: background-color 0.45s ease;
      }
      /* 카드 폭이 충분한 PC(>1119px): 4단(25행 꽉 참, 고아 칸 0)
         좁은 데스크톱·태블릿(≤1119px): 3단 · 모바일(≤768px, 390px 포함): 2단 */
      @media (max-width: 1119px) {
        .t2c-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
      }
      @media (max-width: 768px) {
        .t2c-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      }

      .t2c-card {
        position: relative;
        aspect-ratio: 1 / 1.18;
        perspective: 1100px;
        -webkit-perspective: 1100px;
        background: var(--t2c-surface);
        border-radius: 0;
        box-shadow: none;
        color: inherit;
        contain: layout style;
        -webkit-tap-highlight-color: transparent;
        opacity: 0;
        transform: translateY(6px);
        transition: opacity 0.3s ease, transform 0.3s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.2s ease;
      }
      .t2c-card.is-in {
        opacity: 1;
        transform: translateY(0);
      }
      .t2c-grid--fast .t2c-card {
        transition-duration: 0.2s;
      }
      .t2c-card:focus:not(:focus-visible),
      .t2c-card:active:not(:focus-visible) {
        outline: none;
        box-shadow: none;
      }
      .t2c-card:focus-visible {
        outline: 1px solid var(--t2c-focus-ring);
        outline-offset: -3px;
        box-shadow: none;
      }
      @media (max-width: 768px) {
        .t2c-card { aspect-ratio: 4 / 5; cursor: pointer; }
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
        border-radius: 0;
        overflow: hidden;
        backface-visibility: hidden;
        -webkit-backface-visibility: hidden;
        transition: background-color 0.25s ease;
      }
      .t2c-face--front {
        background: var(--t2c-surface);
        border: none;
        box-shadow: none;
        display: flex;
        flex-direction: column;
        align-items: stretch;
        padding: 0;
        pointer-events: auto;
      }
      .t2c-face--back {
        background: var(--t2c-back-bg);
        color: var(--t2c-back-fg);
        border: none;
        box-shadow: inset 0 0 0 1px var(--t2c-back-hair);
        transform: rotateY(180deg);
        display: flex;
        flex-direction: column;
        padding: 13px 14px 12px;
        pointer-events: none;
      }

      /* PC 전용 3D 플립 — 실제 포인터 호버(hover + fine)와 키보드 포커스(:focus-visible)에만 반응.
         :focus-within은 마우스로 카드·ⓘ·'자세히 보기'를 클릭한 뒤에도 남아 카드가 뒤집힌 채
         계속 유지되는 버그가 있어 사용하지 않는다. */
      @media (hover: hover) and (pointer: fine) and (min-width: 769px) {
        .t2c-card:hover .t2c-card-inner { transform: rotateY(180deg); }
        .t2c-card:hover { background: var(--t2c-surface-hover); }
        .t2c-card:hover .t2c-face--front,
        .t2c-card:hover .t2c-face--back { background: var(--t2c-surface-hover); }
        .t2c-card:hover .t2c-face--front { pointer-events: none; }
        .t2c-card:hover .t2c-face--back { pointer-events: auto; background: var(--t2c-back-bg-hover); }
        .t2c-card:hover .t2c-back-thumb { transform: translateY(0) scale(1); opacity: 1; }
      }
      @media (min-width: 769px) {
        .t2c-card:focus-visible .t2c-card-inner { transform: rotateY(180deg); }
        .t2c-card:focus-visible { background: var(--t2c-surface-hover); }
        .t2c-card:focus-visible .t2c-face--front,
        .t2c-card:focus-visible .t2c-face--back { background: var(--t2c-surface-hover); }
        .t2c-card:focus-visible .t2c-face--front { pointer-events: none; }
        .t2c-card:focus-visible .t2c-face--back { pointer-events: auto; background: var(--t2c-back-bg-hover); }
        .t2c-card:focus-visible .t2c-back-thumb { transform: translateY(0) scale(1); opacity: 1; }
      }
      @supports selector(:has(*)) {
        @media (min-width: 769px) {
          .t2c-card:has(:focus-visible) .t2c-card-inner { transform: rotateY(180deg); }
          .t2c-card:has(:focus-visible) { background: var(--t2c-surface-hover); }
          .t2c-card:has(:focus-visible) .t2c-face--front,
          .t2c-card:has(:focus-visible) .t2c-face--back { background: var(--t2c-surface-hover); }
          .t2c-card:has(:focus-visible) .t2c-face--front { pointer-events: none; }
          .t2c-card:has(:focus-visible) .t2c-face--back { pointer-events: auto; background: var(--t2c-back-bg-hover); }
          .t2c-card:has(:focus-visible) .t2c-back-thumb { transform: translateY(0) scale(1); opacity: 1; }
        }
      }

      /* 모션 최소화 대응: 3D 회전 대신 크로스페이드 */
      @media (prefers-reduced-motion: reduce) {
        .t2c-card-inner,
        .t2c-face,
        .t2c-tab,
        .t2c-tooltip,
        .t2c-modal-backdrop,
        .t2c-modal-sheet {
          transition: none !important;
        }
        .t2c-back-thumb {
          transform: none !important;
          opacity: 1 !important;
          transition: none !important;
        }
        @media (hover: hover) and (pointer: fine) and (min-width: 769px) {
          .t2c-card-inner { transform: none !important; }
          .t2c-face--back { transform: none !important; opacity: 0; }
          .t2c-card:hover .t2c-face--back { opacity: 1; }
          .t2c-card:hover .t2c-face--front { opacity: 0; }
        }
        @media (min-width: 769px) {
          .t2c-card:focus-visible .t2c-face--back { opacity: 1; }
          .t2c-card:focus-visible .t2c-face--front { opacity: 0; }
        }
        @supports selector(:has(*)) {
          @media (min-width: 769px) {
            .t2c-card:has(:focus-visible) .t2c-face--back { opacity: 1; }
            .t2c-card:has(:focus-visible) .t2c-face--front { opacity: 0; }
          }
        }
      }

      /* ── 앞면 메타: 01 · 2F Story · T2C 지수 (저음역 메타 / 선명한 숫자) ── */
      .t2c-rank-wrap {
        position: absolute;
        top: 14px;
        left: 14px;
        display: inline-flex;
        align-items: center;
        gap: 5px;
        z-index: 2;
      }
      .t2c-rank {
        font-size: 11px;
        font-weight: 500;
        font-variant-numeric: tabular-nums;
        letter-spacing: 0.04em;
        line-height: 1;
        color: var(--t2c-meta);
      }
      .t2c-delta {
        font-size: 10px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
        letter-spacing: 0.02em;
        line-height: 1;
      }
      .t2c-delta--up { color: var(--t2c-delta-up); }
      .t2c-delta--down { color: var(--t2c-delta-down); }
      .t2c-delta--new {
        padding: 2px 4px;
        border-radius: 2px;
        background: var(--t2c-delta-new-bg);
        color: var(--t2c-delta-new-fg);
        font-size: 9px;
        letter-spacing: 0.06em;
      }
      .t2c-face--back .t2c-delta--up,
      .t2c-modal-sheet .t2c-delta--up { color: var(--t2c-back-delta-up); }
      .t2c-face--back .t2c-delta--down,
      .t2c-modal-sheet .t2c-delta--down { color: var(--t2c-back-delta-down); }
      .t2c-face--back .t2c-delta--new,
      .t2c-modal-sheet .t2c-delta--new {
        background: var(--t2c-back-new-bg);
        color: var(--t2c-back-new-fg);
      }

      .t2c-top-right {
        position: absolute;
        top: 14px;
        right: 14px;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        z-index: 2;
        white-space: nowrap;
      }
      .t2c-floor-badge {
        font-size: 11px;
        line-height: 1;
        color: var(--t2c-meta);
        white-space: nowrap;
      }
      .t2c-front-info {
        position: relative;
        z-index: 2;
        flex: 0 0 auto;
        padding: 0 14px 13px;
        min-width: 0;
      }
      .t2c-front-name {
        font-size: 13px;
        font-weight: 500;
        line-height: 1.38;
        letter-spacing: -0.01em;
        color: var(--t2c-text);
        word-break: keep-all;
        overflow-wrap: anywhere;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
        margin-bottom: 4px;
      }
      .t2c-score {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        line-height: 1;
        white-space: nowrap;
      }
      .t2c-score .t2c-score-label {
        font-size: 10.5px;
        font-weight: 400;
        letter-spacing: 0.01em;
        color: var(--t2c-meta);
      }
      .t2c-score .t2c-score-num {
        font-size: 11.5px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
        letter-spacing: 0.02em;
        color: var(--t2c-text);
      }

      .t2c-img-wrap {
        position: relative;
        z-index: 2;
        flex: 1 1 auto;
        min-height: 0;
        width: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 40px 14px 8px;
        overflow: hidden;
      }
      .t2c-img-wrap img {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: contain;
        padding: 0;
        filter: none;
      }

      .t2c-placeholder {
        width: 100%;
        height: 100%;
        background: var(--t2c-surface-subtle);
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
        color: var(--t2c-text-faint);
      }

      /* ── 뒷면 (에디토리얼 정보) ── */
      .t2c-back-top {
        flex: 0 0 auto;
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-size: 11px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
        letter-spacing: 0.02em;
        line-height: 1;
        color: var(--t2c-back-faint);
      }
      .t2c-back-rank-wrap {
        display: inline-flex;
        align-items: center;
        gap: 5px;
      }
      /* 넘버 바로 아래 ~ 브랜드명 바로 위 사이의 남은 높이를 전부 채우는 상품 썸네일
         (좌측 하단 기준 정렬 — 브랜드명과 같은 좌측 엣지에 붙는 에디토리얼 배치) */
      .t2c-back-thumb {
        flex: 1 1 auto;
        min-height: 76px;
        width: 100%;
        display: flex;
        align-items: flex-end;
        justify-content: flex-start;
        padding: 8px 0 10px;
        overflow: hidden;
        transform: translateY(34px) scale(1.38);
        opacity: 0;
        transition: transform 0.5s cubic-bezier(0.22, 1, 0.36, 1) 0.12s, opacity 0.32s ease 0.12s;
        will-change: transform, opacity;
        pointer-events: none;
      }
      .t2c-back-thumb img {
        display: block;
        width: auto;
        height: auto;
        max-width: 100%;
        max-height: 100%;
        object-fit: contain;
        object-position: left bottom;
      }
      /* 좁은 3단(769~860px, 카드 폭 < 245px)에서는 썸네일 여유가 부족해 숨김 — 본문 겹침 방지 */
      @media (max-width: 860px) {
        .t2c-back-thumb { display: none; }
      }
      .t2c-back-body { flex: 0 0 auto; margin-top: auto; min-width: 0; }
      .t2c-brand {
        font-size: 10px;
        font-weight: 500;
        letter-spacing: 0.07em;
        text-transform: uppercase;
        line-height: 1.3;
        color: var(--t2c-back-muted);
        margin-bottom: 3px;
        overflow-wrap: anywhere;
      }
      .t2c-name {
        font-size: 14px;
        font-weight: 700;
        line-height: 1.3;
        letter-spacing: -0.01em;
        color: var(--t2c-back-strong);
        margin-bottom: 4px;
        word-break: keep-all;
        overflow-wrap: anywhere;
      }
      .t2c-price {
        display: inline-flex;
        align-items: baseline;
        gap: 4px;
        font-size: 12px;
        font-weight: 500;
        font-variant-numeric: tabular-nums;
        line-height: 1.3;
        color: var(--t2c-back-price);
      }
      .t2c-price .t2c-price-label {
        font-size: 10px;
        font-weight: 400;
        letter-spacing: 0.02em;
        color: var(--t2c-back-label);
      }
      .t2c-comment {
        margin-top: 5px;
        font-size: 11px;
        line-height: 1.45;
        color: var(--t2c-back-comment);
        word-break: keep-all;
        overflow-wrap: anywhere;
      }
      .t2c-tip {
        margin-top: 4px;
        font-size: 10px;
        line-height: 1.4;
        color: var(--t2c-back-tip);
        word-break: keep-all;
        overflow-wrap: anywhere;
      }
      .t2c-ov-score {
        margin-top: 5px;
        display: inline-flex;
        align-items: center;
        gap: 4px;
        line-height: 1;
        white-space: nowrap;
      }
      .t2c-ov-score .t2c-ov-label {
        font-size: 10.5px;
        font-weight: 500;
        letter-spacing: 0.02em;
        color: var(--t2c-back-muted);
      }
      .t2c-ov-score .t2c-ov-num {
        font-size: 12px;
        font-weight: 700;
        font-variant-numeric: tabular-nums;
        letter-spacing: 0.02em;
        color: var(--t2c-back-strong);
      }
      /* 뒷면 하단: T2C 지수(좌) · 자세히 보기 →(우측 하단 고정) */
      .t2c-back-foot {
        display: flex;
        justify-content: space-between;
        align-items: baseline;
        gap: 8px;
        margin-top: 5px;
        min-width: 0;
      }
      .t2c-back-foot .t2c-ov-score { margin-top: 0; min-width: 0; }
      .t2c-back-foot .t2c-more { margin-top: 0; margin-left: auto; flex: 0 0 auto; }
      .t2c-more {
        display: inline-block;
        margin-top: 8px;
        padding-bottom: 2px;
        border-bottom: 1px solid var(--t2c-back-more-line);
        font-size: 11px;
        font-weight: 600;
        letter-spacing: 0.02em;
        line-height: 1.2;
        color: var(--t2c-back-strong);
        text-decoration: none;
        white-space: nowrap;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
      }
      .t2c-more:hover,
      .t2c-more:active,
      .t2c-more:focus {
        color: var(--t2c-back-strong);
        background: transparent;
        border-bottom-color: var(--t2c-back-strong);
        box-shadow: none;
      }
      .t2c-more:focus:not(:focus-visible) {
        outline: none;
      }
      .t2c-more:focus-visible {
        outline: 1px solid currentColor;
        outline-offset: 2px;
        box-shadow: none;
      }

      /* ── 모바일 터치 상세 모달 (바텀시트) ── */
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
        background: rgba(0, 0, 0, 0.6);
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
        background: var(--t2c-sheet-bg);
        color: var(--t2c-back-fg);
        border: 1px solid var(--t2c-sheet-border);
        border-bottom: none;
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
        background: #ffffff;
        border: 1px solid var(--t2c-sheet-thumb-border);
        border-radius: 8px;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
        padding: 4px;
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
        border: 1px solid var(--t2c-sheet-close-border);
        border-radius: 50%;
        background: transparent;
        color: var(--t2c-sheet-close-fg);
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
      /* 모달 오픈 시 closeBtn.focus() → 테마 전역 button:focus/hover 파란 배경·테두리 차단 */
      .t2c-modal-close:hover,
      .t2c-modal-close:focus:not(:focus-visible) {
        outline: none;
        box-shadow: none;
        background: transparent;
        border-color: var(--t2c-sheet-close-border);
        color: var(--t2c-sheet-close-fg);
      }
      .t2c-modal-close:active,
      .t2c-modal-sheet .t2c-modal-close:active {
        background: var(--t2c-sheet-close-active-bg);
      }
      .t2c-modal-close:focus-visible {
        outline: 1px solid currentColor;
        outline-offset: 2px;
        box-shadow: none;
      }
      .t2c-modal-idx {
        margin-top: 14px;
        display: flex;
        align-items: center;
        gap: 6px;
        font-size: 12px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
        letter-spacing: 0.02em;
        color: var(--t2c-sheet-meta);
        line-height: 1;
      }
      .t2c-modal-brand {
        margin-top: 10px;
        font-size: 11px;
        font-weight: 500;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        color: var(--t2c-back-muted);
        line-height: 1.3;
        overflow-wrap: anywhere;
      }
      .t2c-modal-name {
        margin-top: 4px;
        font-size: 19px;
        font-weight: 700;
        line-height: 1.3;
        letter-spacing: -0.01em;
        color: var(--t2c-back-strong);
        word-break: keep-all;
        overflow-wrap: anywhere;
      }
      .t2c-modal-price {
        margin-top: 6px;
        display: flex;
        align-items: baseline;
        gap: 6px;
        font-size: 14px;
        font-weight: 500;
        font-variant-numeric: tabular-nums;
        color: var(--t2c-back-price);
        line-height: 1.3;
      }
      .t2c-modal-price .t2c-price-label {
        font-size: 12px;
        font-weight: 400;
        letter-spacing: 0.02em;
        color: var(--t2c-back-label);
      }
      .t2c-modal-score {
        margin-top: 8px;
        display: inline-flex;
        align-items: center;
        gap: 5px;
        line-height: 1;
      }
      .t2c-modal-score .t2c-ov-label { font-size: 12px; font-weight: 500; color: var(--t2c-back-muted); letter-spacing: 0.02em; }
      .t2c-modal-score .t2c-ov-num { font-size: 15px; font-weight: 700; font-variant-numeric: tabular-nums; color: var(--t2c-back-strong); letter-spacing: 0.02em; }
      .t2c-modal-comment {
        margin-top: 12px;
        padding-top: 12px;
        border-top: 1px solid var(--t2c-sheet-rule);
        font-size: 13px;
        line-height: 1.55;
        color: var(--t2c-back-comment);
        word-break: keep-all;
        overflow-wrap: anywhere;
      }
      .t2c-modal-tip {
        margin-top: 7px;
        font-size: 11.5px;
        line-height: 1.45;
        color: var(--t2c-back-tip);
        word-break: keep-all;
        overflow-wrap: anywhere;
      }
      .t2c-modal .t2c-more { margin-top: 16px; font-size: 13px; }

      .t2c-error {
        padding: 48px 16px;
        text-align: center;
        font-size: 13px;
        color: var(--t2c-text-faint);
      }

      @media (max-width: 768px) {
        .t2c-facade-sign { padding: 24px 14px 22px; }
        .t2c-title { font-size: 16px; letter-spacing: 0.14em; }
        .t2c-concept { font-size: 11.5px; margin-top: 9px; line-height: 1.6; }
        .t2c-header { padding: 12px 8px 10px; }
        .t2c-tabs { gap: 18px; }
        .t2c-tab { padding: 4px 0 5px; font-size: 12.5px; letter-spacing: 0.02em; }
        .t2c-foot { padding: 9px 12px 10px; }
        .t2c-rank-wrap { top: 12px; left: 12px; gap: 4px; }
        .t2c-rank { font-size: 10.5px; }
        .t2c-top-right { top: 12px; right: 12px; gap: 4px; }
        .t2c-floor-badge { font-size: 10px; letter-spacing: 0; }
        .t2c-front-info { padding: 0 12px 13px; }
        .t2c-front-name { font-size: 12.5px; line-height: 1.38; margin-bottom: 4px; }
        .t2c-score { gap: 3px; }
        .t2c-score .t2c-score-label { font-size: 10.5px; }
        .t2c-score .t2c-score-num { font-size: 11.5px; }
        .t2c-img-wrap { padding: 38px 8px 4px; }
        /* 모바일: 헤어라인 시계 획을 살짝 가늘게 */
        .t2c-clock-ring { stroke-width: 0.8; }
        .t2c-clock-tick { stroke-width: 0.55; }
        .t2c-clock-hour { stroke-width: 1.2; }
        .t2c-clock-minute { stroke-width: 0.95; }
        .t2c-clock-second { stroke-width: 0.75; }
      }
      /* 모션 최소화 대응: 진입/배경 모션 전부 정지, 정적 시계 표시, 카드 항상 표시 */
      @media (prefers-reduced-motion: reduce) {
        .t2c-root.t2c-intro .t2c-facade-roof-wrap,
        .t2c-root.t2c-intro .t2c-facade-sign,
        .t2c-root.t2c-intro .t2c-header {
          animation: none !important;
        }
        .t2c-dormer-glow,
        .t2c-arch-glow {
          animation: none !important;
        }
        .t2c-dormer-glow { opacity: 0.55; }
        .t2c-arch-glow { opacity: 0.55; }
        .t2c-clock-second { display: none; }
        .t2c-facade-roof,
        .t2c-roof-fx,
        .t2c-clock-hand,
        .t2c-clock-face,
        .t2c-clock-ring,
        .t2c-clock-tick,
        .t2c-clock-pin { transition: none !important; }
        .t2c-card {
          opacity: 1 !important;
          transform: none !important;
          transition: none !important;
        }
      }
    `;
    document.head.appendChild(style);
  }

  let allItems = [];
  let currentFloor = 'ALL';
  let currentUpdatedAt = '';
  let lastFocusedEl = null;

  function isMobileMode() {
    return !!(window.matchMedia && window.matchMedia('(hover: none), (max-width: 768px)').matches);
  }

  function imgUrl(image) {
    return /^https?:\/\//i.test(image) ? image : `${baseUrl}/${String(image).replace(/^\/+/, '')}`;
  }

  function scoreText(item) {
    if (item.score === null || item.score === undefined || item.score === '') return '';
    const n = Number(item.score);
    return Number.isFinite(n) ? n.toFixed(1) : '';
  }

  function priceHtml(item, cls) {
    if (!item || item.price === null || item.price === undefined) return '';
    const p = String(item.price).trim();
    if (!p || p === '-') return '';
    return `<div class="${cls}"><span class="t2c-price-label">정가</span><span class="t2c-price-val">${esc(p)}</span></div>`;
  }

  function sortByScore(list) {
    return list.slice().sort((a, b) => {
      const sa = Number(a.score), sb = Number(b.score);
      if (Number.isFinite(sa) && Number.isFinite(sb) && sb !== sa) return sb - sa;
      return Number(a.sheet_rank || 0) - Number(b.sheet_rank || 0);
    }).slice(0, CAPACITY); // 영구 규칙: 상위 100개만 노출 (클라이언트 이중 안전장치)
  }

  function rankDeltaHtml(item) {
    if (!item || !Object.prototype.hasOwnProperty.call(item, 'rank_delta')) return '';
    const d = item.rank_delta;
    if (d === null) {
      return '<span class="t2c-delta t2c-delta--new" aria-label="신규 입점">NEW</span>';
    }
    const n = Number(d);
    if (!Number.isFinite(n) || n === 0) return '';
    if (n > 0) {
      return `<span class="t2c-delta t2c-delta--up" aria-label="${n}계단 상승">▲${n}</span>`;
    }
    const abs = Math.abs(n);
    return `<span class="t2c-delta t2c-delta--down" aria-label="${abs}계단 하락">▼${abs}</span>`;
  }

  function infoBtnHtml(opts) {
    if (opts && opts.decorative) {
      return '<span class="t2c-info-btn" aria-hidden="true">ⓘ</span>';
    }
    return '<button type="button" class="t2c-info-btn" aria-label="T2C 지수 안내" aria-expanded="false" aria-describedby="t2c-index-tooltip">ⓘ</button>';
  }

  const FLOOR_LABEL = { '1F': '1F Daily', '2F': '2F Story', '3F': '3F Moment' };
  function floorLabel(floor) {
    return FLOOR_LABEL[floor] || floor || '';
  }

  /* ── 중앙 아치 시계: 실제 KST(Asia/Seoul) 시각, 1Hz ── */
  const kstClockFmt = (typeof Intl !== 'undefined' && Intl.DateTimeFormat)
    ? new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Seoul', hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })
    : null;

  function kstNow() {
    const d = new Date();
    if (!kstClockFmt) return { h: d.getHours(), m: d.getMinutes(), s: d.getSeconds() };
    const parts = kstClockFmt.formatToParts(d);
    const pick = (type) => {
      const p = parts.find(x => x.type === type);
      const n = p ? parseInt(p.value, 10) : 0;
      return Number.isFinite(n) ? n : 0;
    };
    return { h: pick('hour') % 24, m: pick('minute'), s: pick('second') };
  }

  let clockTimer = null;
  let lastClockMinute = -1;

  function setClockHand(selector, deg) {
    const el = container.querySelector(selector);
    if (el) el.style.transform = `rotate(${deg}deg)`;
  }

  function updateClock(force) {
    const root = container.querySelector('.t2c-root');
    if (!root || !root.querySelector('.t2c-clock')) return false;
    const reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const { h, m, s } = kstNow();
    if (reduce) {
      /* 모션 최소화: 정적 시계 — 분이 바뀔 때만 갱신(초침은 CSS로 숨김) */
      if (!force && m === lastClockMinute) return true;
      lastClockMinute = m;
    }
    setClockHand('.t2c-clock-hour', ((h % 12) + m / 60) * 30);
    setClockHand('.t2c-clock-minute', (m + s / 60) * 6);
    setClockHand('.t2c-clock-second', s * 6);
    return true;
  }

  function scheduleClockTick() {
    const delay = 1000 - (Date.now() % 1000) + 6;
    clockTimer = setTimeout(() => {
      if (updateClock(false)) {
        scheduleClockTick();
      } else {
        clockTimer = null;
      }
    }, delay);
  }

  function startClock() {
    if (clockTimer) return;
    scheduleClockTick();
  }

  /* ── 라이트 ↔ 다크 전환: 0.45s 건축적 페이드 (html.t2c-dark 감지) ── */
  let facadeSwitchTimer = null;
  let wasDarkMode = document.documentElement.classList.contains('t2c-dark');

  function playFacadeSwitch() {
    const root = container.querySelector('.t2c-root');
    if (!root) return;
    root.classList.remove('t2c-facade-switching');
    void root.offsetWidth;
    root.classList.add('t2c-facade-switching');
    if (facadeSwitchTimer) clearTimeout(facadeSwitchTimer);
    facadeSwitchTimer = setTimeout(() => {
      const r = container.querySelector('.t2c-root');
      if (r) r.classList.remove('t2c-facade-switching');
      facadeSwitchTimer = null;
    }, 220);
  }

  function watchTheme() {
    if (typeof MutationObserver !== 'undefined') {
      const mo = new MutationObserver(() => {
        const isDark = document.documentElement.classList.contains('t2c-dark');
        if (isDark !== wasDarkMode) {
          wasDarkMode = isDark;
          playFacadeSwitch();
        }
      });
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    }
    if (window.matchMedia) {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      const onScheme = () => {
        if (!document.documentElement.classList.contains('t2c-dark')) {
          wasDarkMode = mq.matches;
          playFacadeSwitch();
        }
      };
      if (mq.addEventListener) mq.addEventListener('change', onScheme);
      else if (mq.addListener) mq.addListener(onScheme);
    }
  }

  function facadeRoofHtml() {
    const roofSrc = `${baseUrl}/images/facade-roof.webp`;
    // 중앙 아치 창 유리 중심(실측 49.92%, 53.64%) 안에 들어가는 헤어라인 시계 눈금
    let ticks = '';
    for (let i = 0; i < 12; i++) {
      const a = (i * 30) * Math.PI / 180;
      const major = i % 3 === 0;
      const r1 = major ? 35.5 : 39.5;
      const r2 = 43.5;
      const x1 = (50 + r1 * Math.sin(a)).toFixed(2);
      const y1 = (50 - r1 * Math.cos(a)).toFixed(2);
      const x2 = (50 + r2 * Math.sin(a)).toFixed(2);
      const y2 = (50 - r2 * Math.cos(a)).toFixed(2);
      ticks += `<line class="t2c-clock-tick${major ? ' t2c-clock-tick--major' : ''}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" vector-effect="non-scaling-stroke"/>`;
    }
    return `
      <div class="t2c-facade-roof-wrap">
        <img class="t2c-facade-roof" src="${esc(roofSrc)}" alt="" aria-hidden="true" width="1269" height="398" decoding="async">
        <div class="t2c-roof-fx" aria-hidden="true">
          <span class="t2c-arch-glow"></span>
          <span class="t2c-dormer-glow t2c-dormer-glow--1"></span>
          <span class="t2c-dormer-glow t2c-dormer-glow--2"></span>
          <span class="t2c-dormer-glow t2c-dormer-glow--3"></span>
          <span class="t2c-dormer-glow t2c-dormer-glow--4"></span>
          <div class="t2c-clock">
            <svg class="t2c-clock-svg" viewBox="0 0 100 100" focusable="false" aria-hidden="true">
              <circle class="t2c-clock-face" cx="50" cy="50" r="48"/>
              <circle class="t2c-clock-ring" cx="50" cy="50" r="47" vector-effect="non-scaling-stroke"/>
              <g class="t2c-clock-ticks">${ticks}</g>
              <line class="t2c-clock-hand t2c-clock-hour" x1="50" y1="53" x2="50" y2="29" vector-effect="non-scaling-stroke"/>
              <line class="t2c-clock-hand t2c-clock-minute" x1="50" y1="55" x2="50" y2="17" vector-effect="non-scaling-stroke"/>
              <line class="t2c-clock-second" x1="50" y1="60" x2="50" y2="11" vector-effect="non-scaling-stroke"/>
              <circle class="t2c-clock-pin" cx="50" cy="50" r="2.4"/>
            </svg>
          </div>
        </div>
      </div>
    `;
  }

  function cardInner(item, rankNum, isPriority, mobile) {
    const rank = String(rankNum).padStart(2, '0');
    const score = scoreText(item);
    const delta = rankDeltaHtml(item);
    const loadingAttr = isPriority ? 'eager' : 'lazy';
    const media = item.image
      ? `<img src="${esc(imgUrl(item.image))}" alt="${esc(item.brand)} ${esc(item.name)}" loading="${loadingAttr}" decoding="async">`
      : `<div class="t2c-placeholder">${esc(item.brand)}</div>`;
    const backThumb = item.image
      ? `<div class="t2c-back-thumb" aria-hidden="true"><img src="${esc(imgUrl(item.image))}" alt="" loading="lazy" decoding="async"></div>`
      : '';
    return `
      <div class="t2c-card-inner">
        <div class="t2c-face t2c-face--front">
          <div class="t2c-rank-wrap">
            <span class="t2c-rank">${rank}</span>${delta}
          </div>
          <div class="t2c-top-right">
            <span class="t2c-floor-badge">${esc(floorLabel(item.floor))}</span>
          </div>
          <div class="t2c-img-wrap">${media}</div>
          <div class="t2c-front-info">
            <div class="t2c-front-name">${esc(item.name)}</div>
            ${score ? `<div class="t2c-score"><span class="t2c-score-label">T2C 지수</span>${infoBtnHtml({ decorative: !mobile })}<span class="t2c-score-num">${score}</span></div>` : ''}
          </div>
        </div>
        <div class="t2c-face t2c-face--back">
          <div class="t2c-back-top">
            <span class="t2c-back-rank-wrap"><span class="t2c-back-rank">${rank}</span>${delta}</span>
            <span class="t2c-back-floor">${esc(floorLabel(item.floor))}</span>
          </div>
          ${backThumb}
          <div class="t2c-back-body">
            <div class="t2c-brand">${esc(item.brand)}</div>
            <div class="t2c-name">${esc(item.name)}</div>
            ${priceHtml(item, 't2c-price')}
            ${item.comment ? `<div class="t2c-comment">${esc(item.comment)}</div>` : ''}
            ${item.tip ? `<div class="t2c-tip">Tip · ${esc(item.tip)}</div>` : ''}
            ${(score || item.url) ? `<div class="t2c-back-foot">
              ${score ? `<div class="t2c-ov-score"><span class="t2c-ov-label">T2C 지수</span>${infoBtnHtml()}<span class="t2c-ov-num">${score}</span></div>` : ''}
              ${item.url ? `<a class="t2c-more" href="${esc(item.url)}" target="_blank" rel="noopener noreferrer">자세히 보기 →</a>` : ''}
            </div>` : ''}
          </div>
        </div>
      </div>
    `;
  }

  /* ── 공용 포털 툴팁 (T2C 지수 ⓘ) ── */
  let tooltipEl = null;
  let activeTooltipBtn = null;
  let tooltipPinned = false;

  function ensureTooltip() {
    if (tooltipEl) return tooltipEl;
    tooltipEl = document.createElement('div');
    tooltipEl.id = 't2c-index-tooltip';
    tooltipEl.className = 't2c-tooltip';
    tooltipEl.setAttribute('role', 'tooltip');
    tooltipEl.setAttribute('aria-hidden', 'true');
    tooltipEl.textContent = INDEX_TOOLTIP_TEXT;
    container.appendChild(tooltipEl);
    return tooltipEl;
  }

  function positionTooltip(btn) {
    const tip = ensureTooltip();
    const rect = btn.getBoundingClientRect();
    const margin = 10;
    const tipW = tip.offsetWidth || 280;
    const tipH = tip.offsetHeight || 80;

    let left = rect.left + rect.width / 2 - tipW / 2;
    left = Math.max(margin, Math.min(left, window.innerWidth - tipW - margin));

    let top = rect.top - tipH - 8;
    if (top < margin) {
      top = rect.bottom + 8;
    }
    if (top + tipH > window.innerHeight - margin) {
      top = Math.max(margin, window.innerHeight - tipH - margin);
    }

    tip.style.left = `${Math.round(left)}px`;
    tip.style.top = `${Math.round(top)}px`;
  }

  function openTooltip(btn, pin) {
    const tip = ensureTooltip();
    if (activeTooltipBtn && activeTooltipBtn !== btn) {
      activeTooltipBtn.setAttribute('aria-expanded', 'false');
    }
    activeTooltipBtn = btn;
    tooltipPinned = !!pin;
    btn.setAttribute('aria-expanded', 'true');
    tip.setAttribute('aria-hidden', 'false');
    tip.classList.add('is-open');
    positionTooltip(btn);
  }

  function closeTooltip() {
    if (!tooltipEl) return;
    tooltipEl.classList.remove('is-open');
    tooltipEl.setAttribute('aria-hidden', 'true');
    if (activeTooltipBtn) {
      activeTooltipBtn.setAttribute('aria-expanded', 'false');
      activeTooltipBtn = null;
    }
    tooltipPinned = false;
  }

  /* ── 모바일 터치 상세 모달 (바텀시트) ── */
  let modalEl = null;
  let modalPrevOverflow = null;

  function ensureModal() {
    if (modalEl) return modalEl;
    modalEl = document.createElement('div');
    modalEl.className = 't2c-modal';
    modalEl.setAttribute('aria-hidden', 'true');
    modalEl.innerHTML = '<div class="t2c-modal-backdrop"></div><div class="t2c-modal-sheet" role="dialog" aria-modal="true" aria-labelledby="t2c-modal-title"></div>';
    container.appendChild(modalEl);
    modalEl.querySelector('.t2c-modal-backdrop').addEventListener('click', closeModal);
    modalEl.querySelector('.t2c-modal-sheet').addEventListener('click', (e) => {
      const t = e.target;
      if (!(t instanceof Element)) return;
      if (t.closest('.t2c-modal-close')) { closeModal(); return; }
      if (t.closest('.t2c-more')) { setTimeout(closeModal, 0); }
    });
    return modalEl;
  }

  function openModal(item, rankNum, triggerEl) {
    closeTooltip();
    const m = ensureModal();
    const sheet = m.querySelector('.t2c-modal-sheet');
    const rank = String(rankNum).padStart(2, '0');
    const score = scoreText(item);
    const delta = rankDeltaHtml(item);
    const thumb = item.image
      ? `<img src="${esc(imgUrl(item.image))}" alt="${esc(item.brand)} ${esc(item.name)}" loading="eager" decoding="async">`
      : `<div class="t2c-placeholder">${esc(item.brand)}</div>`;

    lastFocusedEl = triggerEl || document.activeElement;
    sheet.innerHTML = `
      <div class="t2c-modal-head">
        <div class="t2c-modal-thumb">${thumb}</div>
        <button class="t2c-modal-close" type="button" aria-label="닫기">×</button>
      </div>
      <div class="t2c-modal-idx"><span>${rank}</span>${delta}<span>·</span><span>${esc(floorLabel(item.floor))}</span></div>
      <div class="t2c-modal-brand">${esc(item.brand)}</div>
      <div class="t2c-modal-name" id="t2c-modal-title">${esc(item.name)}</div>
      ${priceHtml(item, 't2c-modal-price')}
      ${score ? `<div class="t2c-modal-score"><span class="t2c-ov-label">T2C 지수</span>${infoBtnHtml()}<span class="t2c-ov-num">${score}</span></div>` : ''}
      ${item.comment ? `<div class="t2c-modal-comment">${esc(item.comment)}</div>` : ''}
      ${item.tip ? `<div class="t2c-modal-tip">Tip · ${esc(item.tip)}</div>` : ''}
      ${item.url ? `<a class="t2c-more" href="${esc(item.url)}" target="_blank" rel="noopener noreferrer">자세히 보기 →</a>` : ''}
    `;
    if (modalPrevOverflow === null) modalPrevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    m.setAttribute('aria-hidden', 'false');
    void m.offsetWidth;
    m.classList.add('is-open');

    const closeBtn = sheet.querySelector('.t2c-modal-close');
    if (closeBtn) closeBtn.focus();
  }

  function closeModal() {
    if (!modalEl || !modalEl.classList.contains('is-open')) return;
    closeTooltip();
    modalEl.classList.remove('is-open');
    modalEl.setAttribute('aria-hidden', 'true');
    if (modalPrevOverflow !== null) {
      document.body.style.overflow = modalPrevOverflow;
      modalPrevOverflow = null;
    }
    if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
      lastFocusedEl.focus();
      lastFocusedEl = null;
    }
  }

  /* ── 전역 이벤트 위임 (툴팁·모달·Escape) ── */
  container.addEventListener('click', (e) => {
    const t = e.target;
    if (!(t instanceof Element)) return;
    /* 마우스 클릭으로 포커스가 남아 카드가 뒤집힌 채 고정되지 않도록 즉시 blur
       (키보드 조작은 e.detail === 0 이라 그대로 유지) */
    if (e.detail > 0) {
      const moreLink = t.closest('.t2c-more');
      if (moreLink && typeof moreLink.blur === 'function') moreLink.blur();
    }
    const infoBtn = t.closest('.t2c-info-btn');
    if (infoBtn) {
      e.stopPropagation();
      e.preventDefault();
      if (activeTooltipBtn === infoBtn && tooltipPinned) {
        closeTooltip();
      } else {
        openTooltip(infoBtn, true);
      }
      if (e.detail > 0 && typeof infoBtn.blur === 'function') infoBtn.blur();
      return;
    }
    if (tooltipEl && !t.closest('.t2c-tooltip')) {
      closeTooltip();
    }
  });

  container.addEventListener('mouseover', (e) => {
    if (isMobileMode()) return;
    const t = e.target;
    if (!(t instanceof Element)) return;
    const infoBtn = t.closest('.t2c-info-btn');
    if (infoBtn) openTooltip(infoBtn, false);
  });

  container.addEventListener('mouseout', (e) => {
    if (isMobileMode() || tooltipPinned) return;
    const t = e.target;
    if (!(t instanceof Element)) return;
    if (t.closest('.t2c-info-btn')) closeTooltip();
  });

  container.addEventListener('focusin', (e) => {
    const t = e.target;
    if (!(t instanceof Element)) return;
    const infoBtn = t.closest('.t2c-info-btn');
    if (infoBtn) openTooltip(infoBtn, false);
  });

  container.addEventListener('focusout', (e) => {
    const t = e.target;
    if (!(t instanceof Element)) return;
    if (t.closest('.t2c-info-btn') && !tooltipPinned) closeTooltip();
  });

  document.addEventListener('click', (e) => {
    if (!activeTooltipBtn) return;
    const t = e.target;
    if (t instanceof Element && (t.closest('.t2c-info-btn') || t.closest('.t2c-tooltip'))) return;
    closeTooltip();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (activeTooltipBtn) {
        const btn = activeTooltipBtn;
        closeTooltip();
        btn.focus();
      } else {
        closeModal();
      }
      return;
    }
    if (e.key === 'Tab' && modalEl && modalEl.classList.contains('is-open')) {
      const sheet = modalEl.querySelector('.t2c-modal-sheet');
      if (!sheet) return;
      const focusables = Array.from(sheet.querySelectorAll('button, a[href], [tabindex]:not([tabindex="-1"])'));
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  window.addEventListener('scroll', () => {
    if (activeTooltipBtn) closeTooltip();
  }, { passive: true });

  window.addEventListener('resize', () => {
    if (activeTooltipBtn) positionTooltip(activeTooltipBtn);
  }, { passive: true });

  /* ── 렌더링 ── */
  let revealObserver = null;
  let hasIntroduced = false;

  function setupCardReveal(root, intro) {
    const cards = Array.from(root.querySelectorAll('.t2c-card'));
    if (!cards.length) return;
    const maxStagger = intro ? 12 : 10;
    const step = intro ? 35 : 6;
    const cap = intro ? 420 : 60;
    cards.forEach((card, idx) => {
      if (idx < maxStagger) {
        const d = Math.min(idx * step, cap);
        if (d > 0) card.style.transitionDelay = `${d}ms`;
      }
    });
    if (typeof IntersectionObserver === 'undefined') {
      cards.forEach(c => c.classList.add('is-in'));
      return;
    }
    if (revealObserver) revealObserver.disconnect();
    revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add('is-in');
          revealObserver.unobserve(en.target);
        }
      });
    }, { rootMargin: '0px 0px -4% 0px', threshold: 0.01 });
    cards.forEach(c => revealObserver.observe(c));
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        cards.slice(0, maxStagger).forEach(c => c.classList.add('is-in'));
      });
    });
  }

  function render(updatedAt, opts) {
    const intro = !!(opts && opts.intro) && !hasIntroduced;
    if (intro) hasIntroduced = true;
    currentUpdatedAt = updatedAt;
    const ordered = sortByScore(allItems).map((item, i) => ({ item, rank: i + 1 }));
    const filtered = currentFloor === 'ALL'
      ? ordered
      : ordered.filter(o => o.item.floor === currentFloor);
    const mobile = isMobileMode();

    let root = container.querySelector('.t2c-root');
    if (!root) {
      root = document.createElement('div');
      root.className = 't2c-root';
      container.appendChild(root);
    }
    root.className = 't2c-root' + (intro ? ' t2c-intro' : '');

    root.innerHTML = `
      <div class="t2c-facade">
        ${facadeRoofHtml()}
        <header class="t2c-facade-sign">
          <h2 class="t2c-title">T2C DEPARTMENT</h2>
          <p class="t2c-concept">${esc(CONCEPT_HEAD)} <span class="t2c-nowrap">${esc(CONCEPT_TAIL)}</span></p>
        </header>
      </div>
      <div class="t2c-building">
        <div class="t2c-header">
          <div class="t2c-tabs" role="group" aria-label="층별 안내">
            <button type="button" aria-pressed="${currentFloor === 'ALL'}" class="t2c-tab ${currentFloor === 'ALL' ? 'active' : ''}" data-floor="ALL">전체</button>
            <button type="button" aria-pressed="${currentFloor === '1F'}" class="t2c-tab ${currentFloor === '1F' ? 'active' : ''}" data-floor="1F">1F Daily</button>
            <button type="button" aria-pressed="${currentFloor === '2F'}" class="t2c-tab ${currentFloor === '2F' ? 'active' : ''}" data-floor="2F">2F Story</button>
            <button type="button" aria-pressed="${currentFloor === '3F'}" class="t2c-tab ${currentFloor === '3F' ? 'active' : ''}" data-floor="3F">3F Moment</button>
          </div>
        </div>
        <div class="t2c-grid${intro ? '' : ' t2c-grid--fast'}">
          ${filtered.map((o, idx) => {
            const item = o.item;
            const cardA11y = mobile
              ? `tabindex="0" aria-haspopup="dialog" aria-label="${esc(item.brand)} ${esc(item.name)} 상세 보기"`
              : `tabindex="0" aria-label="${esc(item.brand)} ${esc(item.name)}"`;
            return `<div class="t2c-card${item.image ? ' t2c-has-photo' : ''}" data-idx="${idx}" data-rank="${o.rank}" ${cardA11y}>${cardInner(item, o.rank, idx < 6, mobile)}</div>`;
          }).join('')}
        </div>
        <div class="t2c-foot">${updatedAt ? `<span class="t2c-meta">Updated ${esc(updatedAt)} KST</span>` : ''}</div>
      </div>
    `;

    root.querySelectorAll('.t2c-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        currentFloor = btn.dataset.floor;
        closeTooltip();
        closeModal();
        render(currentUpdatedAt, { intro: false });
      });
    });

    root.querySelectorAll('.t2c-card').forEach(card => {
      const openFromCard = () => {
        const idx = Number(card.dataset.idx);
        const entry = filtered[idx];
        if (entry) openModal(entry.item, Number(card.dataset.rank) || entry.rank, card);
      };

      card.addEventListener('click', (e) => {
        if (!isMobileMode()) {
          /* PC: 마우스 클릭으로 카드에 포커스가 남아 :focus-visible까지 유지되는 일 방지 */
          if (e.detail > 0) card.blur();
          return;
        }
        const t = e.target;
        if (t instanceof Element && (t.closest('.t2c-more') || t.closest('.t2c-info-btn'))) return;
        openFromCard();
      });

      card.addEventListener('keydown', (e) => {
        if (!isMobileMode()) return;
        if (e.key === 'Enter' || e.key === ' ') {
          const t = e.target;
          if (t instanceof Element && (t.closest('.t2c-more') || t.closest('.t2c-info-btn'))) return;
          e.preventDefault();
          openFromCard();
        }
      });
    });

    setupCardReveal(root, intro);
    updateClock(true);
    startClock();
  }

  watchTheme();

  fetch(`${baseUrl}/top100.json?t=${Date.now()}`)
    .then(res => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    })
    .then(data => {
      allItems = Array.isArray(data.items) ? data.items : [];
      render(data.updated_at || data.updatedAt || '', { intro: true });
    })
    .catch(() => {
      container.innerHTML = '<p class="t2c-error">데이터를 불러오는 중 문제가 발생했습니다.</p>';
    });
})();
