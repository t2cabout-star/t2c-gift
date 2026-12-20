(function () {
  const scriptEl = document.currentScript;
  const baseUrl = scriptEl ? scriptEl.src.replace(/\/widget\.js.*$/, '') : '.';
  const container = document.getElementById('t2c-gift-dept');
  if (!container) return;

  const STYLE_ID = 't2c-gift-dept-style';
  const CAPACITY = 100;
  const CONCEPT_LINE = '100개의 선물만을 큐레이션하는 백화점입니다. 선물로서의 매력과 실제 데이터를 기반으로 제안합니다.';
  const CONCEPT_WORDS = CONCEPT_LINE.split(' ');
  const CONCEPT_TAIL = CONCEPT_WORDS.pop();
  const CONCEPT_HEAD = CONCEPT_WORDS.join(' ');
  const INDEX_TOOLTIP_TEXT = '물건의 완성도와 선물로서의 설득력, 실제 검색·방문 데이터를 합산한 T2C의 독자 지표입니다. 데이터 흐름에 따라 매시간 달라질 수 있습니다.';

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
        --t2c-niche-cavity: #dedede;
        --t2c-niche-inset-1: rgba(0, 0, 0, 0.08);
        --t2c-niche-inset-2: rgba(0, 0, 0, 0.035);
        --t2c-spotlight: rgba(0, 0, 0, 0.045);
        --t2c-drop-shadow: rgba(0, 0, 0, 0.16);
        --t2c-text: #111111;
        --t2c-text-muted: #5e5e5e;
        --t2c-text-faint: #8c8c8c;
        --t2c-border: #e4e4e4;
        --t2c-border-strong: #111111;
        --t2c-facade-stroke: #111111;
        --t2c-facade-subtle: rgba(17, 17, 17, 0.22);
        --t2c-tab-active-bg: #111111;
        --t2c-tab-active-fg: #ffffff;
        --t2c-back-bg: #161616;
        --t2c-back-border: #161616;
        --t2c-back-fg: #f5f5f5;
        --t2c-back-muted: #aaaaaa;
        --t2c-back-faint: #7a7a7a;
        --t2c-back-comment: #cccccc;
        --t2c-tooltip-bg: #141414;
        --t2c-tooltip-fg: #f4f4f4;
        --t2c-tooltip-border: rgba(255, 255, 255, 0.14);
        --t2c-focus-ring: #111111;
        --t2c-delta-up: #111111;
        --t2c-delta-down: #767676;
        --t2c-delta-new-bg: #111111;
        --t2c-delta-new-fg: #ffffff;
        --t2c-card-hover-shadow: rgba(17, 17, 17, 0.12);

        font-family: -apple-system, BlinkMacSystemFont, "Pretendard", "Apple SD Gothic Neo", sans-serif;
        color: var(--t2c-text);
        background: var(--t2c-bg);
        max-width: 1100px;
        margin: 0 auto;
        box-sizing: border-box;
        -webkit-font-smoothing: antialiased;
      }
      @media (prefers-color-scheme: dark) {
        #t2c-gift-dept {
          --t2c-bg: #111111;
          --t2c-surface: #1a1a1a;
          --t2c-surface-subtle: #222222;
          --t2c-niche-cavity: #0a0a0a;
          --t2c-niche-inset-1: rgba(0, 0, 0, 0.65);
          --t2c-niche-inset-2: rgba(255, 255, 255, 0.035);
          --t2c-spotlight: rgba(255, 255, 255, 0.065);
          --t2c-drop-shadow: rgba(0, 0, 0, 0.62);
          --t2c-text: #ececec;
          --t2c-text-muted: #a3a3a3;
          --t2c-text-faint: #737373;
          --t2c-border: #333333;
          --t2c-border-strong: #ececec;
          --t2c-facade-stroke: #ececec;
          --t2c-facade-subtle: rgba(232, 232, 232, 0.24);
          --t2c-tab-active-bg: #f3f3f3;
          --t2c-tab-active-fg: #111111;
          --t2c-back-bg: #161616;
          --t2c-back-border: #363636;
          --t2c-tooltip-bg: #ececec;
          --t2c-tooltip-fg: #111111;
          --t2c-tooltip-border: rgba(0, 0, 0, 0.12);
          --t2c-focus-ring: #ececec;
          --t2c-delta-up: #ececec;
          --t2c-delta-down: #8a8a8a;
          --t2c-delta-new-bg: #ececec;
          --t2c-delta-new-fg: #111111;
          --t2c-card-hover-shadow: rgba(0, 0, 0, 0.55);
        }
      }
      html.t2c-dark #t2c-gift-dept {
        --t2c-bg: #111111;
        --t2c-surface: #1a1a1a;
        --t2c-surface-subtle: #222222;
        --t2c-niche-cavity: #0a0a0a;
        --t2c-niche-inset-1: rgba(0, 0, 0, 0.65);
        --t2c-niche-inset-2: rgba(255, 255, 255, 0.035);
        --t2c-spotlight: rgba(255, 255, 255, 0.065);
        --t2c-drop-shadow: rgba(0, 0, 0, 0.62);
        --t2c-text: #ececec;
        --t2c-text-muted: #a3a3a3;
        --t2c-text-faint: #737373;
        --t2c-border: #333333;
        --t2c-border-strong: #ececec;
        --t2c-facade-stroke: #ececec;
        --t2c-facade-subtle: rgba(232, 232, 232, 0.24);
        --t2c-tab-active-bg: #f3f3f3;
        --t2c-tab-active-fg: #111111;
        --t2c-back-bg: #161616;
        --t2c-back-border: #363636;
        --t2c-tooltip-bg: #ececec;
        --t2c-tooltip-fg: #111111;
        --t2c-tooltip-border: rgba(0, 0, 0, 0.12);
        --t2c-focus-ring: #ececec;
        --t2c-delta-up: #ececec;
        --t2c-delta-down: #8a8a8a;
        --t2c-delta-new-bg: #ececec;
        --t2c-delta-new-fg: #111111;
        --t2c-card-hover-shadow: rgba(0, 0, 0, 0.55);
      }

      #t2c-gift-dept *,
      #t2c-gift-dept *::before,
      #t2c-gift-dept *::after {
        box-sizing: border-box;
      }

      /* ── ① 백화점 파사드 (Architectural Facade) ── */
      .t2c-facade {
        margin-bottom: 18px;
      }
      .t2c-facade-roof {
        display: block;
        width: 100%;
        height: 58px;
        color: var(--t2c-facade-stroke);
        overflow: visible;
      }
      .t2c-facade-roof .t2c-line-subtle {
        stroke: var(--t2c-facade-subtle);
      }
      .t2c-facade-sign {
        display: flex;
        flex-direction: column;
        align-items: center;
        text-align: center;
        padding: 18px 16px 20px;
        border-left: 1px solid var(--t2c-border);
        border-right: 1px solid var(--t2c-border);
        border-bottom: 1px solid var(--t2c-border-strong);
      }
      .t2c-title {
        font-size: 22px;
        font-weight: 700;
        letter-spacing: 0.14em;
        line-height: 1.2;
        margin: 0;
        color: var(--t2c-text);
      }
      .t2c-facade-stats {
        margin-top: 9px;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-wrap: wrap;
        gap: 6px 10px;
        font-size: 12px;
        color: var(--t2c-text-muted);
        font-variant-numeric: tabular-nums;
      }
      .t2c-occupancy {
        color: var(--t2c-text);
        font-weight: 600;
        letter-spacing: 0.02em;
      }
      .t2c-sep {
        color: var(--t2c-text-faint);
      }
      .t2c-meta {
        font-size: 12px;
        color: var(--t2c-text-muted);
      }
      .t2c-floor-guide {
        margin-top: 8px;
        font-size: 11px;
        letter-spacing: 0.08em;
        color: var(--t2c-text-faint);
      }
      .t2c-floor-guide strong {
        font-weight: 600;
        color: var(--t2c-text-muted);
      }

      /* ── 상단 컨트롤 바: 콘셉트 1줄 + 층별 탭 ── */
      .t2c-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        flex-wrap: wrap;
        gap: 12px 16px;
        margin-bottom: 18px;
        padding-bottom: 14px;
        border-bottom: 1px solid var(--t2c-border);
      }
      .t2c-concept {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 4px 6px;
        margin: 0;
        font-size: 12.5px;
        line-height: 1.5;
        color: var(--t2c-text-muted);
        word-break: keep-all;
      }
      /* 문장 마지막 단어 + ⓘ 아이콘을 한 덩어리로 묶어 줄바꿈 시 아이콘만 떨어지지 않게 */
      .t2c-concept .t2c-nowrap {
        display: inline-flex;
        align-items: center;
        white-space: nowrap;
      }
      .t2c-tabs {
        display: flex;
        gap: 6px;
        flex-wrap: wrap;
      }
      .t2c-tab {
        background: transparent;
        border: 1px solid var(--t2c-border);
        padding: 7px 14px;
        font-family: inherit;
        font-size: 12.5px;
        font-weight: 500;
        letter-spacing: 0.01em;
        cursor: pointer;
        color: var(--t2c-text-muted);
        transition: border-color 0.2s ease, color 0.2s ease, background-color 0.2s ease;
      }
      .t2c-tab:hover {
        border-color: var(--t2c-border-strong);
        color: var(--t2c-text);
      }
      /* 테마 전역 button:focus(파란 배경) 차단 */
      .t2c-tab:focus {
        background: transparent;
        outline: none;
        border-color: var(--t2c-border);
      }
      .t2c-tab.active:focus {
        background: var(--t2c-tab-active-bg);
        border-color: var(--t2c-tab-active-bg);
      }
      .t2c-tab:focus-visible {
        outline: 2px solid var(--t2c-focus-ring);
        outline-offset: 2px;
      }
      .t2c-tab.active {
        background: var(--t2c-tab-active-bg);
        color: var(--t2c-tab-active-fg);
        border-color: var(--t2c-tab-active-bg);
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
      /* 테마 전역 button:focus(파란 배경) 차단 — 포커스 표시는 :focus-visible일 때만 */
      .t2c-info-btn:focus {
        outline: none;
        background: transparent;
      }
      .t2c-info-btn:focus-visible {
        outline: 1.5px solid var(--t2c-focus-ring);
        outline-offset: 1px;
        background: var(--t2c-surface-subtle);
        color: var(--t2c-text);
      }
      .t2c-face--back .t2c-info-btn,
      .t2c-modal-sheet .t2c-info-btn {
        color: var(--t2c-back-muted);
        background: transparent;
      }
      .t2c-face--back .t2c-info-btn:focus,
      .t2c-modal-sheet .t2c-info-btn:focus {
        outline: none;
        background: transparent;
        color: var(--t2c-back-muted);
      }
      .t2c-face--back .t2c-info-btn:hover,
      .t2c-face--back .t2c-info-btn[aria-expanded="true"],
      .t2c-modal-sheet .t2c-info-btn:hover,
      .t2c-modal-sheet .t2c-info-btn[aria-expanded="true"] {
        color: #ffffff;
        background: rgba(255, 255, 255, 0.12);
      }
      .t2c-face--back .t2c-info-btn:focus-visible,
      .t2c-modal-sheet .t2c-info-btn:focus-visible {
        color: #ffffff;
        background: rgba(255, 255, 255, 0.12);
        outline: 1.5px solid rgba(255, 255, 255, 0.55);
        outline-offset: 1px;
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

      /* ── 그리드 & ② 진열장 니치(Display Niche) ── */
      .t2c-grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 10px;
      }
      @media (max-width: 768px) {
        .t2c-grid { grid-template-columns: repeat(2, 1fr); gap: 8px; }
      }

      .t2c-card {
        position: relative;
        aspect-ratio: 1 / 1.08;
        perspective: 1100px;
        -webkit-perspective: 1100px;
        background: var(--t2c-niche-cavity);
        border-radius: 6px;
        box-shadow: inset 0 6px 18px rgba(0, 0, 0, 0.18);
        color: inherit;
        contain: layout style;
        -webkit-tap-highlight-color: transparent;
      }
      .t2c-card:focus-visible {
        outline: 2px solid var(--t2c-focus-ring);
        outline-offset: 2px;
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
        border-radius: 6px;
        overflow: hidden;
        backface-visibility: hidden;
        -webkit-backface-visibility: hidden;
        transition: box-shadow 0.3s ease;
      }
      .t2c-face--front {
        background: var(--t2c-surface);
        border: 1px solid var(--t2c-border);
        box-shadow:
          inset 0 1px 0 rgba(255, 255, 255, 0.06),
          inset 0 10px 22px -12px var(--t2c-niche-inset-1),
          inset 0 -8px 18px -12px var(--t2c-niche-inset-2);
        display: flex;
        flex-direction: column;
        align-items: stretch;
        padding: 0;
        pointer-events: auto;
      }
      /* 상단 은은한 스포트라이트 */
      .t2c-face--front::before {
        content: "";
        position: absolute;
        inset: 0;
        background: radial-gradient(68% 48% at 50% 0%, var(--t2c-spotlight) 0%, transparent 72%);
        pointer-events: none;
        z-index: 1;
      }
      .t2c-face--back {
        background: var(--t2c-back-bg);
        color: var(--t2c-back-fg);
        border: 1px solid var(--t2c-back-border);
        transform: rotateY(180deg);
        display: flex;
        flex-direction: column;
        padding: 15px 16px 14px;
        pointer-events: none;
      }

      /* PC 전용 3D 플립 (모바일/터치 focus-within 충돌 방지) */
      @media (hover: hover) and (min-width: 769px) {
        .t2c-card:hover .t2c-card-inner,
        .t2c-card:focus-within .t2c-card-inner {
          transform: rotateY(180deg);
        }
        .t2c-card:hover .t2c-face,
        .t2c-card:focus-within .t2c-face {
          box-shadow: 0 10px 22px var(--t2c-card-hover-shadow);
        }
        .t2c-card:hover .t2c-face--front,
        .t2c-card:focus-within .t2c-face--front {
          pointer-events: none;
        }
        .t2c-card:hover .t2c-face--back,
        .t2c-card:focus-within .t2c-face--back {
          pointer-events: auto;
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
        @media (hover: hover) and (min-width: 769px) {
          .t2c-card-inner { transform: none !important; }
          .t2c-face--back { transform: none !important; opacity: 0; }
          .t2c-card:hover .t2c-face--back,
          .t2c-card:focus-within .t2c-face--back { opacity: 1; }
          .t2c-card:hover .t2c-face--front,
          .t2c-card:focus-within .t2c-face--front { opacity: 0; }
        }
      }

      /* ── 앞면 메타 & 순위 변동 뱃지 ── */
      .t2c-rank-wrap {
        position: absolute;
        top: 14px;
        left: 16px;
        display: inline-flex;
        align-items: center;
        gap: 5px;
        z-index: 2;
      }
      .t2c-rank {
        font-size: 13px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
        line-height: 1;
        color: var(--t2c-text);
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
      .t2c-modal-sheet .t2c-delta--up { color: #f3f3f3; }
      .t2c-face--back .t2c-delta--down,
      .t2c-modal-sheet .t2c-delta--down { color: #8a8a8a; }
      .t2c-face--back .t2c-delta--new,
      .t2c-modal-sheet .t2c-delta--new {
        background: #f3f3f3;
        color: #111111;
      }

      .t2c-top-right {
        position: absolute;
        top: 14px;
        right: 16px;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        z-index: 2;
      }
      .t2c-floor-badge {
        font-size: 11px;
        line-height: 1;
        color: var(--t2c-text-faint);
      }
      .t2c-soldout-badge {
        display: inline-flex;
        align-items: center;
        padding: 2px 5px;
        border: 1px solid currentColor;
        border-radius: 2px;
        font-size: 10px;
        font-weight: 600;
        line-height: 1.2;
        letter-spacing: 0.03em;
        color: var(--t2c-text-muted);
        background: var(--t2c-surface-subtle);
        white-space: nowrap;
        vertical-align: middle;
      }
      .t2c-face--back .t2c-soldout-badge,
      .t2c-modal-sheet .t2c-soldout-badge {
        color: #d6d6d6;
        background: rgba(255, 255, 255, 0.06);
        border-color: rgba(255, 255, 255, 0.32);
      }
      .t2c-back-soldout { margin-top: 7px; }
      .t2c-modal-soldout { margin-top: 6px; }

      .t2c-front-info {
        position: relative;
        z-index: 2;
        flex: 0 0 auto;
        padding: 0 16px 12px;
        min-width: 0;
      }
      .t2c-front-name {
        font-size: 14px;
        font-weight: 700;
        line-height: 1.3;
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
        font-size: 11.5px;
        font-weight: 500;
        letter-spacing: 0.01em;
        color: var(--t2c-text-muted);
      }
      .t2c-score .t2c-score-num {
        font-size: 13px;
        font-weight: 700;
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
        padding: 36px 10px 4px;
        overflow: hidden;
      }
      .t2c-img-wrap img {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: contain;
        padding: 0;
        filter: drop-shadow(0 10px 14px var(--t2c-drop-shadow));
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
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-size: 12px;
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
      .t2c-back-body { margin-top: auto; min-width: 0; }
      .t2c-brand {
        font-size: 11px;
        font-weight: 500;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        line-height: 1.3;
        color: var(--t2c-back-muted);
        margin-bottom: 4px;
        overflow-wrap: anywhere;
      }
      .t2c-name {
        font-size: 16px;
        font-weight: 700;
        line-height: 1.32;
        letter-spacing: -0.01em;
        color: #ffffff;
        margin-bottom: 6px;
        word-break: keep-all;
        overflow-wrap: anywhere;
      }
      .t2c-price {
        font-size: 13px;
        font-weight: 500;
        font-variant-numeric: tabular-nums;
        line-height: 1.3;
        color: #eeeeee;
      }
      .t2c-comment {
        margin-top: 7px;
        font-size: 12px;
        line-height: 1.45;
        color: var(--t2c-back-comment);
        word-break: keep-all;
        overflow-wrap: anywhere;
      }
      .t2c-tip {
        margin-top: 5px;
        font-size: 10.5px;
        line-height: 1.4;
        color: #999999;
        word-break: keep-all;
        overflow-wrap: anywhere;
      }
      .t2c-ov-score {
        margin-top: 7px;
        display: inline-flex;
        align-items: center;
        gap: 4px;
        line-height: 1;
        white-space: nowrap;
      }
      .t2c-ov-score .t2c-ov-label {
        font-size: 11px;
        font-weight: 500;
        letter-spacing: 0.02em;
        color: var(--t2c-back-muted);
      }
      .t2c-ov-score .t2c-ov-num {
        font-size: 13px;
        font-weight: 700;
        font-variant-numeric: tabular-nums;
        letter-spacing: 0.02em;
        color: #ffffff;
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
        color: #ffffff;
        text-decoration: none;
        cursor: pointer;
      }
      .t2c-more:hover { border-bottom-color: #ffffff; }
      .t2c-more:focus { color: #ffffff; }
      .t2c-more:focus-visible {
        outline: 1.5px solid #ffffff;
        outline-offset: 3px;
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
        background: #161616;
        color: #f5f5f5;
        border: 1px solid #2c2c2c;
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
        border: 1px solid #2e2e2e;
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
        border: 1px solid rgba(255, 255, 255, 0.22);
        border-radius: 50%;
        background: transparent;
        color: #dddddd;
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
      /* 모달 오픈 시 closeBtn.focus() → 테마 전역 button:focus 파란 배경 차단 */
      .t2c-modal-close:focus {
        outline: none;
        background: transparent;
        border-color: rgba(255, 255, 255, 0.22);
        color: #dddddd;
      }
      .t2c-modal-close:focus-visible {
        outline: 2px solid #ffffff;
        outline-offset: 2px;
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
        color: #888888;
        line-height: 1;
      }
      .t2c-modal-brand {
        margin-top: 10px;
        font-size: 11px;
        font-weight: 500;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        color: #aaaaaa;
        line-height: 1.3;
        overflow-wrap: anywhere;
      }
      .t2c-modal-name {
        margin-top: 4px;
        font-size: 19px;
        font-weight: 700;
        line-height: 1.3;
        letter-spacing: -0.01em;
        color: #ffffff;
        word-break: keep-all;
        overflow-wrap: anywhere;
      }
      .t2c-modal-price {
        margin-top: 6px;
        font-size: 14px;
        font-weight: 500;
        font-variant-numeric: tabular-nums;
        color: #eeeeee;
        line-height: 1.3;
      }
      .t2c-modal-score {
        margin-top: 8px;
        display: inline-flex;
        align-items: center;
        gap: 5px;
        line-height: 1;
      }
      .t2c-modal-score .t2c-ov-label { font-size: 12px; font-weight: 500; color: #aaaaaa; letter-spacing: 0.02em; }
      .t2c-modal-score .t2c-ov-num { font-size: 15px; font-weight: 700; font-variant-numeric: tabular-nums; color: #ffffff; letter-spacing: 0.02em; }
      .t2c-modal-comment {
        margin-top: 12px;
        padding-top: 12px;
        border-top: 1px solid rgba(255, 255, 255, 0.14);
        font-size: 13px;
        line-height: 1.55;
        color: #cccccc;
        word-break: keep-all;
        overflow-wrap: anywhere;
      }
      .t2c-modal-tip {
        margin-top: 7px;
        font-size: 11.5px;
        line-height: 1.45;
        color: #999999;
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
        .t2c-facade-roof { height: 42px; }
        .t2c-facade-sign { padding: 14px 12px 16px; }
        .t2c-title { font-size: 17px; letter-spacing: 0.11em; }
        .t2c-facade-stats { font-size: 11px; margin-top: 7px; }
        .t2c-floor-guide { font-size: 10px; letter-spacing: 0.05em; }
        .t2c-header { margin-bottom: 14px; padding-bottom: 12px; }
        .t2c-concept { font-size: 11.5px; }
        .t2c-tab { padding: 6px 11px; font-size: 12px; }
        .t2c-rank-wrap { top: 11px; left: 12px; gap: 4px; }
        .t2c-rank { font-size: 12px; }
        .t2c-top-right { top: 11px; right: 12px; gap: 4px; }
        .t2c-floor-badge { font-size: 10px; }
        .t2c-soldout-badge { padding: 1px 4px; font-size: 9px; }
        .t2c-front-info { padding: 0 12px 9px; }
        .t2c-front-name { font-size: 12px; margin-bottom: 3px; }
        .t2c-score { gap: 3px; }
        .t2c-score .t2c-score-label { font-size: 10.5px; }
        .t2c-score .t2c-score-num { font-size: 12px; }
        .t2c-img-wrap { padding: 30px 6px 3px; }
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

  function sortByScore(list) {
    return list.slice().sort((a, b) => {
      const sa = Number(a.score), sb = Number(b.score);
      if (Number.isFinite(sa) && Number.isFinite(sb) && sb !== sa) return sb - sa;
      return Number(a.sheet_rank || 0) - Number(b.sheet_rank || 0);
    });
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

  function soldoutBadgeHtml(item) {
    if (!item || item.stock_status !== 'soldout') return '';
    return '<span class="t2c-soldout-badge">일시 품절</span>';
  }

  function facadeSvgHtml() {
    return `
      <svg class="t2c-facade-roof" viewBox="0 0 1100 72" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" preserveAspectRatio="none">
        <!-- 최상단 계단식 코니스 -->
        <line x1="370" y1="8" x2="730" y2="8" stroke="currentColor" stroke-width="1" vector-effect="non-scaling-stroke"/>
        <line x1="250" y1="18" x2="850" y2="18" stroke="currentColor" stroke-width="1" vector-effect="non-scaling-stroke"/>
        <line x1="0" y1="28" x2="1100" y2="28" stroke="currentColor" stroke-width="1" vector-effect="non-scaling-stroke"/>
        <!-- 수직 단차 라인 -->
        <line x1="370" y1="8" x2="370" y2="18" stroke="currentColor" stroke-width="1" vector-effect="non-scaling-stroke"/>
        <line x1="730" y1="8" x2="730" y2="18" stroke="currentColor" stroke-width="1" vector-effect="non-scaling-stroke"/>
        <line x1="250" y1="18" x2="250" y2="28" stroke="currentColor" stroke-width="1" vector-effect="non-scaling-stroke"/>
        <line x1="850" y1="18" x2="850" y2="28" stroke="currentColor" stroke-width="1" vector-effect="non-scaling-stroke"/>
        <!-- 중앙 아치 & 좌우 파사드 기둥 -->
        <path d="M476 72 A74 44 0 0 1 624 72" stroke="currentColor" stroke-width="1" vector-effect="non-scaling-stroke"/>
        <path class="t2c-line-subtle" d="M494 72 A56 32 0 0 1 606 72" stroke-width="1" vector-effect="non-scaling-stroke"/>
        <line x1="0.5" y1="28" x2="0.5" y2="72" stroke="currentColor" stroke-width="1" vector-effect="non-scaling-stroke"/>
        <line x1="1099.5" y1="28" x2="1099.5" y2="72" stroke="currentColor" stroke-width="1" vector-effect="non-scaling-stroke"/>
        <line class="t2c-line-subtle" x1="120" y1="28" x2="120" y2="72" stroke-width="1" vector-effect="non-scaling-stroke"/>
        <line class="t2c-line-subtle" x1="250" y1="28" x2="250" y2="72" stroke-width="1" vector-effect="non-scaling-stroke"/>
        <line class="t2c-line-subtle" x1="850" y1="28" x2="850" y2="72" stroke-width="1" vector-effect="non-scaling-stroke"/>
        <line class="t2c-line-subtle" x1="980" y1="28" x2="980" y2="72" stroke-width="1" vector-effect="non-scaling-stroke"/>
        <!-- 하단 기준선 -->
        <line class="t2c-line-subtle" x1="0" y1="71.5" x2="1100" y2="71.5" stroke-width="1" vector-effect="non-scaling-stroke"/>
      </svg>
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
    return `
      <div class="t2c-card-inner">
        <div class="t2c-face t2c-face--front">
          <div class="t2c-rank-wrap">
            <span class="t2c-rank">${rank}</span>${delta}
          </div>
          <div class="t2c-top-right">
            ${soldoutBadgeHtml(item)}
            <span class="t2c-floor-badge">${esc(item.floor)}</span>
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
            <span class="t2c-back-floor">${esc(item.floor)}</span>
          </div>
          <div class="t2c-back-body">
            <div class="t2c-brand">${esc(item.brand)}</div>
            <div class="t2c-name">${esc(item.name)}</div>
            ${item.price ? `<div class="t2c-price">${esc(item.price)}</div>` : ''}
            ${soldoutBadgeHtml(item) ? `<div class="t2c-back-soldout">${soldoutBadgeHtml(item)}</div>` : ''}
            ${item.comment ? `<div class="t2c-comment">${esc(item.comment)}</div>` : ''}
            ${item.tip ? `<div class="t2c-tip">Tip · ${esc(item.tip)}</div>` : ''}
            ${score ? `<div class="t2c-ov-score"><span class="t2c-ov-label">T2C 지수</span>${infoBtnHtml()}<span class="t2c-ov-num">${score}</span></div>` : ''}
            ${item.url ? `<a class="t2c-more" href="${esc(item.url)}" target="_blank" rel="noopener noreferrer">자세히 보기 →</a>` : ''}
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
      <div class="t2c-modal-idx"><span>${rank}</span>${delta}<span>·</span><span>${esc(item.floor)}</span></div>
      <div class="t2c-modal-brand">${esc(item.brand)}</div>
      <div class="t2c-modal-name" id="t2c-modal-title">${esc(item.name)}</div>
      ${item.price ? `<div class="t2c-modal-price">${esc(item.price)}</div>` : ''}
      ${soldoutBadgeHtml(item) ? `<div class="t2c-modal-soldout">${soldoutBadgeHtml(item)}</div>` : ''}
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
    const infoBtn = t.closest('.t2c-info-btn');
    if (infoBtn) {
      e.stopPropagation();
      e.preventDefault();
      if (activeTooltipBtn === infoBtn && tooltipPinned) {
        closeTooltip();
      } else {
        openTooltip(infoBtn, true);
      }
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
  function render(updatedAt) {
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

    root.innerHTML = `
      <header class="t2c-facade">
        ${facadeSvgHtml()}
        <div class="t2c-facade-sign">
          <h2 class="t2c-title">T2C GIFT DEPARTMENT</h2>
          <div class="t2c-facade-stats">
            <span class="t2c-occupancy">${allItems.length} / ${CAPACITY} 입점</span>
            ${updatedAt ? `<span class="t2c-sep" aria-hidden="true">·</span><span class="t2c-meta">${esc(updatedAt)} 기준</span>` : ''}
          </div>
          <div class="t2c-floor-guide"><strong>FLOOR GUIDE</strong> — 1F Daily · 2F Story · 3F Moment</div>
        </div>
      </header>
      <div class="t2c-header">
        <p class="t2c-concept">${esc(CONCEPT_HEAD)} <span class="t2c-nowrap">${esc(CONCEPT_TAIL)}&nbsp;${infoBtnHtml()}</span></p>
        <div class="t2c-tabs" role="group" aria-label="층별 안내">
          <button type="button" aria-pressed="${currentFloor === 'ALL'}" class="t2c-tab ${currentFloor === 'ALL' ? 'active' : ''}" data-floor="ALL">전체</button>
          <button type="button" aria-pressed="${currentFloor === '1F'}" class="t2c-tab ${currentFloor === '1F' ? 'active' : ''}" data-floor="1F">1F Daily</button>
          <button type="button" aria-pressed="${currentFloor === '2F'}" class="t2c-tab ${currentFloor === '2F' ? 'active' : ''}" data-floor="2F">2F Story</button>
          <button type="button" aria-pressed="${currentFloor === '3F'}" class="t2c-tab ${currentFloor === '3F' ? 'active' : ''}" data-floor="3F">3F Moment</button>
        </div>
      </div>
      <div class="t2c-grid">
        ${filtered.map((o, idx) => {
          const item = o.item;
          const cardA11y = mobile
            ? `tabindex="0" aria-haspopup="dialog" aria-label="${esc(item.brand)} ${esc(item.name)} 상세 보기"`
            : `tabindex="0" aria-label="${esc(item.brand)} ${esc(item.name)}"`;
          return `<div class="t2c-card${item.image ? ' t2c-has-photo' : ''}" data-idx="${idx}" data-rank="${o.rank}" ${cardA11y}>${cardInner(item, o.rank, idx < 6, mobile)}</div>`;
        }).join('')}
      </div>
    `;

    root.querySelectorAll('.t2c-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        currentFloor = btn.dataset.floor;
        closeTooltip();
        closeModal();
        render(currentUpdatedAt);
      });
    });

    root.querySelectorAll('.t2c-card').forEach(card => {
      const openFromCard = () => {
        const idx = Number(card.dataset.idx);
        const entry = filtered[idx];
        if (entry) openModal(entry.item, Number(card.dataset.rank) || entry.rank, card);
      };

      card.addEventListener('click', (e) => {
        if (!isMobileMode()) return;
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
  }

  fetch(`${baseUrl}/top100.json?t=${Date.now()}`)
    .then(res => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    })
    .then(data => {
      allItems = Array.isArray(data.items) ? data.items : [];
      render(data.updated_at || data.updatedAt || '');
    })
    .catch(() => {
      container.innerHTML = '<p class="t2c-error">데이터를 불러오는 중 문제가 발생했습니다.</p>';
    });
})();
