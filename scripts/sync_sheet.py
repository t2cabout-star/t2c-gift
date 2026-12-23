#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""T2C 선물 백화점 — 구글 시트(`시트1` + `평가 채점표`) → top100.json 자동 동기화 (백선 지수 v3 · LIVE).

동작 개요
  1) 시트 읽기
     - GOOGLE_SHEETS_CREDENTIALS_JSON(서비스 계정)이 있으면 Sheets API로 읽기
     - 없거나 실패하면 공개 시트 CSV export(gviz)로 fallback (시트가 '링크가 있는 모든 사용자 보기'일 때)
     - 로컬 검증용: --sheet-json / --score-json 파일로 대체 가능
  2) 점수 계산 — 백선 지수 v3 (100점) = AI MD(40) + 외부 데이터(48) + GA4 참여도(12)
     - AI MD 40점: 완성도(C6)·선물의 매력(D6)·수령 안전성(E6)·가격 납득도(F6) 가중치(채점표 6행에서 읽음 · 10/10/10/10)
       · 가격 납득도(H열)가 비어 있으면 앞 세 항목만으로 G6(40) 만점 환산
       · 품절(시트1 K열 '현재 (일시)품절/판매정지')은 -1.5점
       · C6:F6 합이 40이 아니면 AI 소계를 40점 기준으로 비례 환산(이중 스케일링 방지)
     - 외부 데이터 48점 — NAVER API HUB 실측 (추가 키·비용 0원, 공통 헤더 X-NCP-APIGW-API-KEY-ID / API-KEY)
       · 배점 6 / 6 / 14 / 15 / 7(모멘텀) = 48점 (층별 블로그 후기량은 0점 · 선물친화도 분모 전용)
       1) 층별 검색어트렌드 6점: POST /search-trend/v1/search · 일 1회 캐시 data/datalab_cache.json (24h)
          · 401/403/404면 기존 openapi.naver.com/v1/datalab/search로 1회 fallback
          · 같은 층(1F Daily / 2F Story / 3F Moment) 안에서만 0.5·midrank + 0.5·log1p 정규화
       2) 층별 선물 언급량 6점: 매시 캐시
          = 카페 선물 글 수(GET /search/v1/cafearticle "{브랜드 제품명} 선물" total, data/cafe_cache.json)
            + 블로그 선물 클린 추정 수(blog_gift_total × 클린 표본 비율, data/blog_gift_cache.json)
          · 같은 층 안에서 정규화
       3) 선물친화도 14점: 베이즈 스무딩 비율 → 전체 품목 0..1 정규화
          · raw = 카페 선물 글 수 + 블로그 선물 클린 추정 수
          · gift_mentions_capped = min(raw, blog_total)  (100% 초과 비율 방지)
          · p0 = Σ capped ÷ Σ blog_total (blog_total >= 30 품목) → 0.05~0.5로 clip · m = AFFINITY_M(50)
          · smoothed_rate = (gift_mentions_capped + m·p0) / (blog_total + m)
       4) 클린 만족도 15점: GET /search/v1/blog "{브랜드 제품명} 선물" display=100&sort=sim 표본 100건
          · title+description(HTML 태그 제거)에서 광고/협찬(AD_FILTER_RE)·추천 모음글(LISTICLE_FILTER_RE) 제외
          · 클린 게시물에서 긍정(POS_RE)·부정(NEG_RE) 키워드 — 게시물당 최대 1회
          · raw_rate = (pos + α) / (pos + neg + α + β), α+β=6, α/(α+β)=전체 클린 표본 경험적 평균
          · 완만한 상대점수화: scaled = 0.45 + 0.55 × pct (전체 품목 만족도 midrank 백분위) → ×15점 = 6.8~15.0점
       5) 24h 언급 모멘텀 7점 (신설): Δ24h = max(0, blog_gift_clean_est_now − blog_gift_clean_est_24h_ago)
          · data/history_cache.json (48h 롤링 · 최대 24스냅샷 · ts + 품목별 [blog_gift_clean, ga4_e7d, mom_score])
          · 20~28h 전 스냅샷 중 now−24h에 가장 가까운 것과 비교 · 없거나 API 실패면 직전 mom_score carry-forward
          · mom_score = 7 × min(1, ln(1+Δ24h) / ln(1+max(10, P95(Δ24h))))  (P95 = 상위 5% 경계값)
       6) 층별 블로그 후기량 0점 (점수 미반영 · 선물친화도 분모 전용):
          GET /search/v1/blog "{브랜드 제품명}" total (data/blog_cache.json, 50분 TTL) → blog_total
          · blog_idx(층별 정규화)는 debug 참고용으로만 계산
       · 참고 지표(점수 미반영): 쇼핑인사이트(일 1회 캐시)·SearchAd(주 1회 캐시)는 계속 수집·기록만
       · 실패한 항목은 검색어트렌드 지수로 비례 대체, 키 없음/전부 실패면 채점표 임시 외부 점수(J열/K열) 유지
       · 무료 한도: 품목 수 × 3검색(blog·cafe·blog 선물) × 24회 (검색 API 25,000회/일의 약 1/3)
  3) 출력
     - top100.json: score 내림차순(동점은 타이브레이커 N), 이전 커밋 대비 rank_delta,
       updated_at KST, comment=시트1 P열, tip=시트1 O열, url=시트1 L열, floor=1F/2F/3F
     - GA4 참여도 12점 (품목별 7일 gift_* 이벤트 · customEvent:gift_id):
       · E = 1.0·gift_view + 2.5·gift_deeplink_view + 3.0·gift_click + 4.0·gift_share
       · ga4_score = 12 × min(1, ln(1+E+4.0) / ln(1+max(45.0, P95(E))+4.0))  (P95 = 상위 5% 경계값)
       · global_share(전 품목 동일 가점) 제거 · 데이터 0건 품목은 바닥 4.94점(41%) · API 실패/미설정 → 전 품목 바닥값(순위 영향 0)
       · 최종 종합 점수 score = AI MD(40) + 외부 데이터(48) + GA4 참여도(12) = 100 (표시·정렬 half-up 1자리)
     - 실시간 지수 탭(SPREADSHEET_ID) 자동 기록: 헤더 + 전체 순위(노출 100 + 제외 후보)
       + v3 구성 열(24h 언급 모멘텀 7 · 외부 합계 48 · GA4 참여도 12 · Δ24h · mom_score) + 기준 시각
       · 서비스 계정에 시트 편집 권한이 없으면 [warn]만 남기고 빌드는 계속(파이프라인 안 깨짐)
     - 영구 규칙: 점수 내림차순 상위 TOP_N(100)개만 노출 (그 아래는 제외)
     - 최상위 debug 블록: 배점·p0·m·α·β·필터 정규식 + 전체 품목별 구성점수·모멘텀·GA4 E·광고·추천모음글 제외 수·클린 표본·만족도% (감사용 — top100-debug.json 으로 분리 저장, 공개 top100.json 에는 미포함)
     - --dry-run: 파일을 쓰지 않고 현재 top100.json과 필드별 일치 리포트만 출력
"""
import argparse
import base64
import csv
import datetime as dt
import hashlib
import hmac
import html
import io
import json
import math
import os
import re
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from decimal import Decimal, ROUND_HALF_UP, InvalidOperation
from xml.sax.saxutils import escape as xml_escape

SPREADSHEET_ID = os.environ.get('T2C_GIFT_SHEET_ID', '1kWo2dsiHDkydj7aZOcT1-mLjqElkh9y2X1opdtaEHtA')
SHEET_TAB = os.environ.get('T2C_GIFT_SHEET_TAB', '시트1')
SCORE_TAB = os.environ.get('T2C_GIFT_SCORE_TAB', '평가 채점표')
IMAGE_BASE = os.environ.get('T2C_GIFT_IMAGE_BASE', 'https://t2c-gift.pages.dev/images')
CACHE_DIR = os.environ.get('T2C_GIFT_CACHE_DIR', 'data')
KST = dt.timezone(dt.timedelta(hours=9))
UA = 'Mozilla/5.0 (compatible; t2c-gift-sync/1.0)'
TOP_N = 100  # '상위 100개만 노출' 영구 규칙 — 정렬 후 이 개수만큼만 발행
# 공개 사이트 기준 URL — gift-sitemap.xml · llms.txt 의 ?gift={sheet_no} 딥링크에 사용
SITE_BASE = os.environ.get('T2C_GIFT_SITE_BASE', 'https://text2context.com/gift/')
FLOOR_LABEL = {'1F': '1F Daily', '2F': '2F Story', '3F': '3F Moment'}
FLOOR_DESC = {
    '1F': '일상에서 자주 손이 가는 선물',
    '2F': '이야기와 맥락이 담긴 선물',
    '3F': '기념일과 의미 있는 날의 선물',
}
LLMS_INTRO = '데이터를 기반으로 지금 건네기 좋은 선물 100가지를 실시간으로 제안하는 선물 인덱스. (https://text2context.com/gift/)'
LLMS_INDEX_DESC = ('백선 지수는 선물로서의 매력과 시장 반응에 기반한 수치입니다. '
                   'AI MD 40점(물건 완성도·선물의 매력·수령 안전성·가격 납득도) + '
                   '외부 데이터 48점(검색어 트렌드·선물 언급량·선물친화도·클린 만족도·최근 24시간 언급 모멘텀) + '
                   'GA4 참여도 12점(품목별 7일 조회·딥링크·클릭·공유)으로 계산하며, 점수 상위 100개만 노출합니다.')

# NAVER API HUB 4종 실측 (외부 데이터 48점 승인 공식)
NAVER_HUB_BASE = 'https://naverapihub.apigw.ntruss.com'
NAVER_HUB_SEARCH_URLS = {
    'blog': NAVER_HUB_BASE + '/search/v1/blog',
    'cafearticle': NAVER_HUB_BASE + '/search/v1/cafearticle',
}
NAVER_HUB_SHOPPING_URL = NAVER_HUB_BASE + '/shopping/v1/categories'
# 백선 지수 v3 외부 데이터 48점 배점 (6 / 6 / 14 / 15 + 모멘텀 7 = 48 · blog는 선물친화도 분모 전용 0점)
EXT_WEIGHTS = {'trend': 6, 'gift_mentions': 6, 'affinity': 14, 'satisfaction': 15, 'blog': 0}
EXT_SCORED_KEYS = tuple(k for k, w in EXT_WEIGHTS.items() if w > 0)  # 점수 반영 4개 항목 (모멘텀은 별도 MOMENTUM_WEIGHT)
MOMENTUM_WEIGHT = 7.0             # 24h 언급 모멘텀 (신설) — 외부 데이터 48점의 한 항목
GA4_WEIGHT = 12.0                 # 품목별 7일 GA4 참여도
AI_MD_WEIGHT = Decimal(40)        # AI MD 합계 기준 (채점표 C6:F6 합 · 이중 스케일링 방지용)
SEARCH_CACHE_TTL = 50 * 60        # 블로그·카페·블로그 선물 표본: 매시 정각 실행마다 새로 조회되도록 50분
SHOPPING_CACHE_TTL = 24 * 3600    # 쇼핑인사이트: 일 1회

# 백선 지수 v3 파라미터 — 24h 언급 모멘텀 · history_cache.json
HISTORY_CACHE_NAME = 'history_cache.json'
HISTORY_WINDOW_HOURS = 48         # 롤링 보관 48시간
HISTORY_MAX_SNAPSHOTS = 24        # 2시간 간격 24스냅샷
MOM_MATCH_MIN_HOURS = 20.0        # 24h 전 스냅샷 허용 창 (20~28h)
MOM_MATCH_MAX_HOURS = 28.0
MOM_P95_FLOOR = 10.0              # 모멘텀 분모 하한 max(10, P95(Δ24h))
# 백선 지수 v3 파라미터 — GA4 품목별 7일 참여도
GA4_EVENT_WEIGHTS = {'views': 1.0, 'deeplinks': 2.5, 'clicks': 3.0, 'shares': 4.0}
GA4_PRIOR = 4.0                   # E + 4.0
GA4_DENOM_FLOOR = 45.0            # GA4 분모 하한 max(45, P95(E))

# 백선 지수 v3 파라미터 (코드·README_SYNC.md·top100-debug.json debug 블록에 동일 기록)
BLOG_GIFT_DISPLAY = 100           # "{브랜드 제품명} 선물" 블로그 표본 크기 (display=100, sort=sim · 1품목 1회 호출)
AFFINITY_PRIOR_MIN_BLOG = 30      # 선물친화도 사전확률 p0 산정 대상: blog_total >= 30
AFFINITY_PRIOR_CLIP = (0.05, 0.5) # p0 클리핑 범위
AFFINITY_M = 50                   # 베이즈 스무딩 의사표본 수 (LE LABO·TRAVELER'S·KWANGJUYO 소표본 검증 후 확정)
SAT_PRIOR_TOTAL = 6.0             # 클린 만족도 베이즈 prior 총 가중치 α+β
SAT_SCALE_FLOOR = 0.45            # 클린 만족도 완만한 상대점수화 하한 (15점 만점 중 6.75점 → 6.8점)
SAT_SCALE_CEIL = 1.00             # 클린 만족도 완만한 상대점수화 상한 (15점 만점)
# 광고/협찬 게시물 제외 필터 (title + description, HTML 태그 제거 후)
AD_FILTER_RE = re.compile(r'협찬|체험단|제공받아|제공받|원고료|소정의|서포터즈|유료광고|파트너스|광고|무상제공|리뷰어|기자단')
# 추천 모음글(리스트형 기획 글) 제외 필터 — "생일선물 추천 TOP 10"·"센스있는 선물 모음" 등
LISTICLE_FILTER_RE = re.compile(r'추천\s*(리스트|모음|템|순위|베스트|BEST|가이드)|TOP\s*\d+|베스트\s*\d+|선물\s*모음|선물\s*리스트|선물\s*총정리|기프트\s*가이드|모음집|총정리|큐레이션|\b\d+\s*(가지|선)\b')
# 클린 게시물 만족도 키워드 (게시물당 긍정·부정 각 최대 1회)
POS_RE = re.compile(r'만족|감동|추천|인생템|최애|센스|잘샀|잘 샀|기분 좋|기분좋|완벽|예뻐|고급|좋아해|좋아하|성공적|찰떡|딱이|호평|반응\s*좋|센스\s*있|고맙다|감사해|인생\s*선물|또\s*사|재구매|최고의\s*선물')
NEG_RE = re.compile(r'아쉽|아쉬|별로|호불호|실망|불편|비싸|부담스럽|교환|환불|반품|불량|후회|애매|취향\s*타|이미\s*있|흔하|흔해|흔한|안\s*씀|안씀|처치곤란|난감')

# 시트1 F열(29CM 분류 경로) → 네이버 쇼핑 분야(쇼핑인사이트 cat_id)
NAVER_SHOPPING_CATEGORIES = {
    '50000000': '패션의류', '50000001': '패션잡화', '50000002': '화장품/미용',
    '50000003': '디지털/가전', '50000004': '가구/인테리어', '50000005': '출산/육아',
    '50000006': '식품', '50000007': '스포츠/레저', '50000008': '생활/건강',
    '50005542': '도서',
}
CATEGORY_RULES = [
    (('뷰티', '화장품', '어스'), '50000002'),
    (('가구', '인테리어', '조명', '홈데코', '아트'), '50000004'),
    (('디지털', '가전', '컴퓨터', '카메라', '음향'), '50000003'),
    (('식품',), '50000006'),
    (('도서', '문구'), '50005542'),
    (('가방', '액세서리', '파우치', '아이웨어'), '50000001'),
    (('스포츠', '레저'), '50000007'),
    (('출산', '육아'), '50000005'),
    (('패션', '의류'), '50000000'),
    (('주방', '생활', '욕실'), '50000008'),
]

FLOOR_MAP = {'1F Daily': '1F', '2F Story': '2F', '3F Moment': '3F'}
SHEETS_SCOPE = 'https://www.googleapis.com/auth/spreadsheets.readonly'
SHEETS_WRITE_SCOPE = 'https://www.googleapis.com/auth/spreadsheets'
GA4_SCOPE = 'https://www.googleapis.com/auth/analytics.readonly'

# 실시간 지수 탭 (시트 자동 기록 — 서비스 계정에 편집 권한이 없으면 [warn]만 남기고 계속)
REALTIME_TAB = os.environ.get('T2C_GIFT_REALTIME_TAB', '실시간 지수')
REALTIME_HEADER = [
    '순위', '노출', '순위 변동', 'No.', '층', '브랜드', '제품명', '정가',
    'AI MD (40)', '층별 검색어트렌드 (6)', '층별 선물 언급량 (6)', '선물친화도 (14)', '클린 만족도 (15)',
    '24h 언급 모멘텀 (7)', '외부 합계 (48)', 'GA4 참여도 (12)', '종합 점수 (100)',
    'gift_view', 'gift_click', 'gift_share', 'gift_deeplink_view', 'GA4 E (7일 가중합)',
    'Δ24h (블로그 선물 클린 추정)', 'mom_score',
    '블로그 글 수', '카페 선물 글 수', '블로그 선물 글 수', '블로그 선물 클린 추정',
    '광고 제외 수', '클린 표본 수', '만족도 % (긍/부)', '선물친화 비율 % (raw)', '기준 시각',
]
SCORE_CAP = 100.0  # 6항목 합 = 100 (상한은 무해한 안전장치)


# ────────────────────────────── 공통 유틸 ──────────────────────────────
def log(msg):
    print(msg, file=sys.stderr, flush=True)


def dec(v):
    """시트 셀 값 → Decimal (빈칸/문자면 None)."""
    if v is None:
        return None
    s = str(v).strip().replace(',', '')
    if s == '' or s in ('-', '#N/A', '#DIV/0!', '#VALUE!'):
        return None
    try:
        return Decimal(s)
    except InvalidOperation:
        return None


def round1(x):
    """표시용 1자리 반올림 (시트 ROUND와 동일: half-up)."""
    return x.quantize(Decimal('0.1'), rounding=ROUND_HALF_UP)


def http_json(url, method='GET', headers=None, data=None, timeout=30):
    hdrs = {'User-Agent': UA}
    if headers:
        hdrs.update(headers)
    req = urllib.request.Request(url, data=data, headers=hdrs, method=method)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        raw = resp.read().decode('utf-8', errors='replace')
    return json.loads(raw)


# ────────────────────────────── 시트 읽기 ──────────────────────────────
def load_rows_json(path):
    """gog sheets get 저장본(평문 list / gog envelope / saved_to 파일)에서 rows 추출."""
    obj = json.load(open(path, encoding='utf-8'))
    return _extract_rows(obj)


def _extract_rows(obj):
    if isinstance(obj, list):
        return obj
    if isinstance(obj, dict):
        if 'data' in obj and isinstance(obj['data'], dict):
            rows = _extract_rows(obj['data'])
            if rows is not None:
                return rows
        if 'saved_to' in obj and 'values' not in obj:
            return load_rows_json(obj['saved_to'])
        if 'values' in obj:
            v = obj['values']
            if isinstance(v, list):
                return v
            if isinstance(v, dict) and 'saved_to' in v:
                return load_rows_json(v['saved_to'])
    return None


def _sa_token(scopes):
    """서비스 계정 JSON → OAuth access token (google-auth 미설치면 None)."""
    raw = os.environ.get('GOOGLE_SHEETS_CREDENTIALS_JSON', '').strip()
    if not raw:
        return None
    try:
        from google.oauth2 import service_account
        import google.auth.transport.requests as gtr
        info = json.loads(raw)
        creds = service_account.Credentials.from_service_account_info(info, scopes=scopes)
        creds.refresh(gtr.Request())
        return creds.token
    except Exception as e:  # noqa: BLE001
        log(f'[warn] 서비스 계정 인증 실패: {e}')
        return None


def fetch_rows_api(sheet_id, tab, token):
    rng = urllib.parse.quote(f"'{tab}'", safe='')
    url = (f'https://sheets.googleapis.com/v4/spreadsheets/{sheet_id}/values/{rng}'
           '?valueRenderOption=FORMATTED_VALUE&majorDimension=ROWS')
    res = http_json(url, headers={'Authorization': f'Bearer {token}'})
    return _pad(res.get('values', []))


def fetch_rows_public_csv(sheet_id, tab):
    """공개 시트(링크가 있는 모든 사용자 보기)일 때만 동작하는 CSV fallback."""
    q = urllib.parse.urlencode({'tqx': 'out:csv', 'sheet': tab})
    url = f'https://docs.google.com/spreadsheets/d/{sheet_id}/gviz/tq?{q}'
    req = urllib.request.Request(url, headers={'User-Agent': UA})
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            text = resp.read().decode('utf-8', errors='replace')
    except Exception as e:  # noqa: BLE001
        raise RuntimeError(f'공개 CSV export 실패 ({tab}): {e}') from e
    if text.lstrip().startswith('<!DOCTYPE') or 'accounts.google.com' in text[:2000]:
        raise RuntimeError(f'공개 CSV export 실패 ({tab}): 시트가 비공개(401). 공유 설정 필요')
    rows = [list(r) for r in csv.reader(io.StringIO(text))]
    return _pad(rows)


def _pad(rows, width=17):
    out = []
    for r in rows:
        r = list(r) if r else []
        if len(r) < width:
            r = r + [''] * (width - len(r))
        out.append(r)
    return out


def get_rows(sheet_id, tab, token, json_path=None):
    if json_path:
        rows = load_rows_json(json_path)
        if rows is None:
            raise RuntimeError(f'JSON에서 시트 rows를 읽지 못했습니다: {json_path}')
        return _pad(rows)
    last_err = None
    if token:
        try:
            return fetch_rows_api(sheet_id, tab, token)
        except Exception as e:  # noqa: BLE001
            last_err = e
            log(f'[warn] Sheets API 읽기 실패({tab}): {e} → 공개 CSV fallback 시도')
    try:
        return fetch_rows_public_csv(sheet_id, tab)
    except Exception as e:  # noqa: BLE001
        raise RuntimeError(f'시트를 읽을 수 없습니다({tab}): API={last_err} / CSV={e}') from e


# ────────────────────────────── 외부 데이터 ──────────────────────────────
def _url_key(u):
    try:
        p = urllib.parse.urlparse(u.strip())
        return (p.scheme + '://' + p.netloc + p.path).lower()
    except Exception:  # noqa: BLE001
        return u.strip().lower()


def _cache_load(name, max_age_sec):
    path = os.path.join(CACHE_DIR, name)
    if not os.path.exists(path):
        return None, path
    try:
        obj = json.load(open(path, encoding='utf-8'))
        ts = dt.datetime.fromisoformat(obj.get('fetched_at', ''))
        if ts.tzinfo is None:
            ts = ts.replace(tzinfo=KST)
        age = (dt.datetime.now(KST) - ts).total_seconds()
        if age <= max_age_sec:
            return obj, path
    except Exception:  # noqa: BLE001
        pass
    return None, path


def _cache_save(path, obj):
    os.makedirs(os.path.dirname(path) or '.', exist_ok=True)
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(obj, f, ensure_ascii=False, indent=1)


GA4_EVENTS = ('gift_view', 'gift_click', 'gift_share', 'gift_deeplink_view')
GA4_EVENT_FIELDS = {'gift_view': 'views', 'gift_click': 'clicks',
                    'gift_share': 'shares', 'gift_deeplink_view': 'deeplinks'}


def ga4_http_post(url, token, body):
    """GA4 Data API POST → (HTTP status, JSON). HTTPError도 코드·본문으로 돌려준다(예외 안 올림)."""
    req = urllib.request.Request(
        url, data=json.dumps(body).encode('utf-8'), method='POST',
        headers={'Authorization': f'Bearer {token}', 'Content-Type': 'application/json', 'User-Agent': UA})
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            status = resp.status
            raw = resp.read().decode('utf-8', errors='replace')
    except urllib.error.HTTPError as e:
        status = e.code
        raw = e.read().decode('utf-8', errors='replace')
    try:
        return status, json.loads(raw)
    except Exception:  # noqa: BLE001
        return status, {'raw': raw[:500]}


def _ga4_rows(res):
    """rows[[dim=eventName, metric=eventCount], ...] → (rows 수, 총 이벤트, 이벤트별 dict)."""
    rows = res.get('rows', []) if isinstance(res, dict) else []
    per = {}
    total = 0
    for row in rows:
        try:
            name = row['dimensionValues'][0]['value']
            val = int(float(row['metricValues'][0]['value']))
        except Exception:  # noqa: BLE001
            continue
        per[name] = per.get(name, 0) + val
        total += val
    return len(rows), total, per


def ga4_report(property_id, token, days=7):
    """GA4 실호출 검증 — runReport(최근 7일 gift_* 이벤트) + runRealtimeReport(최근 30분).
    로그에 `[info] GA4 runReport HTTP 200: rows=… total_events=…` 형태로 성공/실패를 남기고
    결과 dict를 반환한다. 어떤 실패도 예외를 올리지 않는다(점수 미반영 · 기록 전용)."""
    out = {'property_id': property_id, 'events': list(GA4_EVENTS), 'days': days,
           'run_report': None, 'realtime': None}
    if not (property_id and token):
        return out
    base = f'https://analyticsdata.googleapis.com/v1beta/properties/{property_id}'
    # 1) 최근 7일 gift_view / gift_click / gift_share / gift_deeplink_view
    try:
        body = {
            'dateRanges': [{'startDate': f'{days}daysAgo', 'endDate': 'today'}],
            'dimensions': [{'name': 'eventName'}],
            'metrics': [{'name': 'eventCount'}],
            'dimensionFilter': {'filter': {
                'fieldName': 'eventName',
                'inListFilter': {'values': list(GA4_EVENTS)}}},
        }
        code, res = ga4_http_post(f'{base}:runReport', token, body)
        if code == 200:
            nrows, total, per = _ga4_rows(res)
            joined = ', '.join(f'{k}={v}' for k, v in sorted(per.items())) or 'no rows'
            log(f'[info] GA4 runReport HTTP 200: rows={nrows} total_events={total} ({joined})')
            out['run_report'] = {'http': code, 'rows': nrows, 'total_events': total, 'by_event': per}
        else:
            msg = (res.get('error', {}) or {}).get('message', '') if isinstance(res, dict) else ''
            log(f'[warn] GA4 runReport HTTP {code}: {msg or str(res)[:300]}')
            out['run_report'] = {'http': code, 'error': msg or str(res)[:300]}
    except Exception as e:  # noqa: BLE001
        log(f'[warn] GA4 runReport 호출 실패: {e}')
        out['run_report'] = {'error': str(e)}
    # 2) 실시간(최근 30분) 이벤트
    try:
        rbody = {'metrics': [{'name': 'eventCount'}], 'dimensions': [{'name': 'eventName'}]}
        code, res = ga4_http_post(f'{base}:runRealtimeReport', token, rbody)
        if code == 200:
            nrows, total, per = _ga4_rows(res)
            log(f'[info] GA4 runRealtimeReport HTTP 200: rows={nrows} total_events={total}')
            out['realtime'] = {'http': code, 'rows': nrows, 'total_events': total, 'by_event': per}
        else:
            msg = (res.get('error', {}) or {}).get('message', '') if isinstance(res, dict) else ''
            log(f'[warn] GA4 runRealtimeReport HTTP {code}: {msg or str(res)[:300]}')
            out['realtime'] = {'http': code, 'error': msg or str(res)[:300]}
    except Exception as e:  # noqa: BLE001
        log(f'[warn] GA4 runRealtimeReport 호출 실패: {e}')
        out['realtime'] = {'error': str(e)}
    return out


def ga4_item_events(property_id, token, items, days=7):
    """GA4 runReport(최근 {days}일) — gift_* 4종 이벤트를 event-scoped 맞춤 측정기준 `customEvent:gift_id`로 품목별 집계.

    반환: {'events': {sheet_no: {'views','clicks','shares','deeplinks'}},
           'meta': {'dimension','days','http','rows','total_events','by_event','matched_items','error'}}
    · GA4 관리 ▸ 맞춤 정의에 `gift_id`(범위: 이벤트)가 등록돼 있어야 값이 잡힌다. 미등록이면 HTTP 400 → [warn] 후 전 품목 0으로 계속.
    · runReport는 누적 데이터(24~48h 지연)라 방금 쌓인 이벤트는 다음 날부터 잡힌다.
    · 어떤 실패도 예외를 올리지 않는다(점수·빌드 영향 없음).
    """
    out = {'events': {}, 'meta': {'dimension': 'customEvent:gift_id', 'days': days, 'http': None,
                                  'rows': 0, 'total_events': 0, 'by_event': {}, 'matched_items': 0}}
    if not (property_id and token):
        return out
    valid = {it['sheet_no'] for it in items}
    try:
        body = {
            'dateRanges': [{'startDate': f'{days}daysAgo', 'endDate': 'today'}],
            'dimensions': [{'name': 'eventName'}, {'name': 'customEvent:gift_id'}],
            'metrics': [{'name': 'eventCount'}],
            'dimensionFilter': {'filter': {
                'fieldName': 'eventName', 'inListFilter': {'values': list(GA4_EVENTS)}}},
            'limit': 10000,
        }
        url = f'https://analyticsdata.googleapis.com/v1beta/properties/{property_id}:runReport'
        code, res = ga4_http_post(url, token, body)
        out['meta']['http'] = code
        if code == 200:
            rows = res.get('rows', []) or []
            per_event, total, matched = {}, 0, 0
            for row in rows:
                try:
                    ev = row['dimensionValues'][0]['value']
                    gid = str(row['dimensionValues'][1]['value']).strip()
                    val = int(float(row['metricValues'][0]['value']))
                except Exception:  # noqa: BLE001
                    continue
                per_event[ev] = per_event.get(ev, 0) + val
                total += val
                field = GA4_EVENT_FIELDS.get(ev)
                if field is None or not gid.isdigit():
                    continue
                no = int(gid)
                if no not in valid:
                    continue
                st = out['events'].setdefault(no, {'views': 0, 'clicks': 0, 'shares': 0, 'deeplinks': 0})
                st[field] += val
                matched += 1
            joined = ', '.join(f'{k}={v}' for k, v in sorted(per_event.items())) or 'no rows'
            out['meta'].update({'rows': len(rows), 'total_events': total, 'by_event': per_event,
                                'matched_items': len(out['events'])})
            log(f'[info] GA4 품목별(gift_id) runReport HTTP 200: rows={len(rows)} total_events={total} '
                f'matched_items={len(out["events"])} ({joined})')
        else:
            msg = (res.get('error', {}) or {}).get('message', '') if isinstance(res, dict) else ''
            out['meta']['error'] = msg or str(res)[:300]
            log(f'[warn] GA4 품목별(gift_id) runReport HTTP {code}: {(msg or str(res))[:200]} '
                '→ 품목별 이벤트는 0으로 기록(맞춤 측정기준 gift_id 등록 시 채워짐)')
    except Exception as e:  # noqa: BLE001
        out['meta']['error'] = str(e)
        log(f'[warn] GA4 품목별(gift_id) runReport 호출 실패: {e}')
    return out


# ────────────────────── 백선 지수 v3: P95 · GA4 참여도 · 24h 모멘텀 ──────────────────────
def _p95(values):
    """P95 — 정렬 후 상위 5% 경계값 (n개면 ceil(0.95·n)번째 값 · 0 포함 전체 기준).

    116개면 상위 6번째 값(인덱스 110). GA4 E·Δ24h 정규화 분모의 클리핑에 쓴다.
    """
    v = sorted(float(x) for x in values)
    n = len(v)
    if n == 0:
        return 0.0
    k = max(0, min(n - 1, int(math.ceil(0.95 * n)) - 1))
    return v[k]


def ga4_event_value(ev):
    """품목별 7일 GA4 이벤트 dict → 가중합 E = 1.0·view + 2.5·deeplink + 3.0·click + 4.0·share."""
    ev = ev or {}
    return (GA4_EVENT_WEIGHTS['views'] * float(ev.get('views', 0) or 0)
            + GA4_EVENT_WEIGHTS['deeplinks'] * float(ev.get('deeplinks', 0) or 0)
            + GA4_EVENT_WEIGHTS['clicks'] * float(ev.get('clicks', 0) or 0)
            + GA4_EVENT_WEIGHTS['shares'] * float(ev.get('shares', 0) or 0))


def ga4_item_score(scored_items, ga4_events):
    """백선 지수 v3 — GA4 품목별 7일 참여도(12점) → (index {no: 0..1}, meta).

    E = 1.0·gift_view + 2.5·gift_deeplink_view + 3.0·gift_click + 4.0·gift_share
    index = min(1.0, ln(1 + E + 4.0) / ln(1 + max(45.0, P95(E)) + 4.0))   → ×12점
    · 입력: ga4_item_events()의 events {sheet_no: {views, clicks, shares, deeplinks}} (7일, customEvent:gift_id)
    · E=0 인 품목도 ln(5)/ln(49)=0.4117 → 바닥 4.94점(41%). 데이터가 없어 전 품목이 같으면 순위 영향 0.
    · global_share(전 품목 동일 가점)는 v3에서 제거 — 품목별 참여도만 반영.
    """
    events = (ga4_events or {}).get('events') or {}
    e_map = {it['sheet_no']: ga4_event_value(events.get(it['sheet_no'])) for it in scored_items}
    p95 = _p95(list(e_map.values()))
    denom = math.log(1.0 + max(GA4_DENOM_FLOOR, p95) + GA4_PRIOR)
    idx = {no: (min(1.0, math.log(1.0 + e + GA4_PRIOR) / denom) if denom > 0 else 0.0)
           for no, e in e_map.items()}
    meta = {'weight': GA4_WEIGHT, 'event_weights': dict(GA4_EVENT_WEIGHTS),
            'prior': GA4_PRIOR, 'denom_floor': GA4_DENOM_FLOOR,
            'p95_E': round(p95, 4), 'denom': round(denom, 6),
            'items': len(e_map), 'nonzero': sum(1 for v in e_map.values() if v > 0),
            'total_E': round(sum(e_map.values()), 2),
            'formula': 'ga4_score = 12 × min(1, ln(1+E+4.0) / ln(1+max(45.0, P95(E))+4.0)) · '
                       'E = 1.0·view + 2.5·deeplink + 3.0·click + 4.0·share'}
    return idx, meta


def history_cache_load():
    """data/history_cache.json → {'version', 'updated_at', 'snapshots': [{ts, items}]} (없으면 빈 스냅샷)."""
    path = os.path.join(CACHE_DIR, HISTORY_CACHE_NAME)
    try:
        obj = json.load(open(path, encoding='utf-8'))
        snaps = obj.get('snapshots')
        if isinstance(snaps, list):
            return {'version': 1, 'updated_at': obj.get('updated_at'), 'snapshots': snaps}
    except Exception:  # noqa: BLE001
        pass
    return {'version': 1, 'updated_at': None, 'snapshots': []}


def _snap_ts(snap):
    try:
        t = dt.datetime.fromisoformat(str((snap or {}).get('ts')))
        return t if t.tzinfo is not None else t.replace(tzinfo=KST)
    except Exception:  # noqa: BLE001
        return None


def history_cache_save(history):
    """history_cache.json 저장 — 들여쓰기 없이(100KB 미만 유지) UTF-8."""
    path = os.path.join(CACHE_DIR, HISTORY_CACHE_NAME)
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(history, f, ensure_ascii=False, separators=(',', ':'))
    return path


def compute_momentum(scored_items, bg_raw, history, now_dt):
    """백선 지수 v3 — 24h 언급 모멘텀(7점) → (index {no: 0..1}, meta).

    Δ24h      = max(0, blog_gift_clean_est_now − blog_gift_clean_est_24h_ago)
    mom_score = 7 × min(1, ln(1 + Δ24h) / ln(1 + max(10, P95(Δ24h))))
    · 24h 전 값: history 스냅샷 중 20~28시간 전 것 가운데 now−24h에 가장 가까운 스냅샷
    · 매칭 스냅샷이 없거나(초기)·블로그 선물 표본 API 실패(bg_raw=None) → 직전 mom_score carry-forward (없으면 0)
    · P95(Δ24h) = 채점 대상 품목 전체의 Δ24h(0 포함) 중 상위 5% 경계값
    반환: (mom_index, meta)  · mom_index × MOMENTUM_WEIGHT = mom_score
    meta['delta24h'] = {str(no): Δ24h}(carry 항목은 키 없음), meta['carried_items'] = [no...]
    """
    snaps = []
    for s in (history or {}).get('snapshots', []):
        t = _snap_ts(s)
        if t is not None:
            snaps.append((t, s))
    snaps.sort(key=lambda x: x[0])

    # 직전 mom_score (carry-forward) — 최신 스냅샷부터 첫 값
    last_mom = {}
    for _, s in reversed(snaps):
        for no_s, v in (s.get('items') or {}).items():
            try:
                no = int(no_s)
            except Exception:  # noqa: BLE001
                continue
            if no in last_mom:
                continue
            if isinstance(v, (list, tuple)) and len(v) > 2 and v[2] is not None:
                try:
                    last_mom[no] = float(v[2])
                except Exception:  # noqa: BLE001
                    pass

    # 24h 전 매칭 스냅샷 (20~28h 창 → now−24h에 가장 가까운 것)
    best = None
    best_gap = None
    for t, s in snaps:
        gap_h = (now_dt - t).total_seconds() / 3600.0
        if MOM_MATCH_MIN_HOURS <= gap_h <= MOM_MATCH_MAX_HOURS:
            d = abs(gap_h - 24.0)
            if best_gap is None or d < best_gap:
                best, best_gap = (t, s, gap_h), d

    cur_bge = {}
    if bg_raw is not None:
        for it in scored_items:
            v = bg_raw.get(it['sheet_no'])
            if v is not None:
                try:
                    cur_bge[it['sheet_no']] = float(v.get('blog_gift_clean_est', 0.0) or 0.0)
                except Exception:  # noqa: BLE001
                    pass

    deltas, carried = {}, []
    for it in scored_items:
        no = it['sheet_no']
        ok = False
        if best is not None and no in cur_bge:
            old_v = (best[1].get('items') or {}).get(str(no))
            if isinstance(old_v, (list, tuple)) and len(old_v) > 0 and old_v[0] is not None:
                try:
                    deltas[no] = max(0.0, cur_bge[no] - float(old_v[0]))
                    ok = True
                except Exception:  # noqa: BLE001
                    ok = False
        if not ok:
            carried.append(no)

    p95 = _p95([deltas.get(it['sheet_no'], 0.0) for it in scored_items])
    denom = math.log1p(max(MOM_P95_FLOOR, p95))
    idx = {}
    for it in scored_items:
        no = it['sheet_no']
        if no in deltas:
            idx[no] = min(1.0, math.log1p(deltas[no]) / denom) if denom > 0 else 0.0
        else:
            idx[no] = min(1.0, max(0.0, last_mom.get(no, 0.0)) / MOMENTUM_WEIGHT)
    meta = {
        'weight': MOMENTUM_WEIGHT, 'window_hours': [MOM_MATCH_MIN_HOURS, MOM_MATCH_MAX_HOURS],
        'p95_floor': MOM_P95_FLOOR, 'p95_delta24h': round(p95, 4), 'denom': round(denom, 6),
        'matched_ts': best[0].isoformat(timespec='seconds') if best else None,
        'gap_hours': round(best[2], 2) if best else None,
        'matched': len(deltas), 'carried': len(carried),
        'nonzero_delta': sum(1 for v in deltas.values() if v > 0),
        'formula': 'Δ24h = max(0, blog_gift_clean_est_now − 24h_ago) · '
                   'mom_score = 7 × min(1, ln(1+Δ24h) / ln(1+max(10, P95(Δ24h))))',
        'delta24h': {str(no): round(v, 2) for no, v in deltas.items()},
        'carried_items': carried,
    }
    return idx, meta


def history_cache_append(history, now_dt, scored_items, bg_raw, ga4_events, mom_index):
    """현재 스냅샷을 history에 추가하고 48h·최대 24개로 정리해 새 history 반환.

    스냅샷: {'ts': ISO, 'items': {str(no): [blog_gift_clean_est, ga4_e7d, mom_score]}}
    · bg_raw 가 None(블로그 선물 표본 API 실패)이면 값을 0으로 덮지 않도록 스냅샷을 추가하지 않는다.
    """
    snaps = [s for s in (history or {}).get('snapshots', []) if _snap_ts(s) is not None]
    ts = now_dt.isoformat(timespec='seconds')
    if bg_raw is not None:
        events = (ga4_events or {}).get('events') or {}
        items = {}
        for it in scored_items:
            no = it['sheet_no']
            v = bg_raw.get(no)
            bge = float(v.get('blog_gift_clean_est', 0.0) or 0.0) if v is not None else None
            e7d = ga4_event_value(events.get(no))
            mom = float(mom_index.get(no, 0.0) or 0.0) * MOMENTUM_WEIGHT
            items[str(no)] = [round(bge, 2) if bge is not None else None, round(e7d, 2), round(mom, 3)]
        snaps.append({'ts': ts, 'items': items})
    snaps.sort(key=lambda s: _snap_ts(s))
    cutoff = now_dt - dt.timedelta(hours=HISTORY_WINDOW_HOURS)
    snaps = [s for s in snaps if _snap_ts(s) >= cutoff]
    snaps = snaps[-HISTORY_MAX_SNAPSHOTS:]
    return {'version': 1, 'updated_at': ts, 'snapshots': snaps}


# 네이버 검색어 트렌드: 신규 NAVER API HUB(NCP) 우선, 401/403/404면 기존 개발자센터 1회 fallback
NAVER_HUB_URL = 'https://naverapihub.apigw.ntruss.com/search-trend/v1/search'
NAVER_LEGACY_URL = 'https://openapi.naver.com/v1/datalab/search'
NAVER_HUB_FALLBACK_CODES = (401, 403, 404)


def _datalab_post(url, headers, body):
    req = urllib.request.Request(
        url, data=json.dumps(body).encode('utf-8'), method='POST',
        headers={**headers, 'Content-Type': 'application/json', 'User-Agent': UA})
    with urllib.request.urlopen(req, timeout=30) as resp:
        return json.loads(resp.read().decode('utf-8', errors='replace'))


def datalab_demand(items):
    """네이버 검색어 트렌드(최근 30일) → {sheet_no: index 0..1}. 일 1회 캐시.

    NAVER API HUB(NCP) 엔드포인트를 먼저 호출하고, 401/403/404(구 개발자센터 키이거나
    권한/경로 문제)일 때만 기존 openapi.naver.com으로 한 번 fallback한다.
    키 값은 로그에 절대 찍지 않는다.
    """
    cid = os.environ.get('NAVER_DATALAB_CLIENT_ID', '').strip()
    csec = os.environ.get('NAVER_DATALAB_CLIENT_SECRET', '').strip()
    if not (cid and csec):
        return None
    cached, path = _cache_load('datalab_cache.json', 24 * 3600)
    if cached and cached.get('items'):
        log(f'[info] datalab 캐시 사용 ({cached.get("fetched_at")})')
        return {int(k): v for k, v in cached['items'].items()}
    hub_headers = {'X-NCP-APIGW-API-KEY-ID': cid, 'X-NCP-APIGW-API-KEY': csec}
    legacy_headers = {'X-Naver-Client-Id': cid, 'X-Naver-Client-Secret': csec}
    endpoint = 'hub'  # 'hub' → 실패 시 'legacy'로 1회 전환해 이번 실행 동안 유지
    try:
        end = dt.datetime.now(KST).date() - dt.timedelta(days=1)
        start = end - dt.timedelta(days=30)
        out = {}
        brand_groups = []
        for it in items:
            kw = it['brand'].strip()
            if not kw:
                continue
            brand_groups.append({'groupName': f"n{it['sheet_no']}", 'keywords': [kw]})
        # 데이터랩: 요청당 최대 5개 키워드 그룹 → 4개 상품 + 고정 앵커 1개
        anchors = [{'groupName': '_anchor', 'keywords': ['선물']}]
        for i in range(0, len(brand_groups), 4):
            chunk = brand_groups[i:i + 4]
            body = {
                'startDate': start.isoformat(), 'endDate': end.isoformat(), 'timeUnit': 'date',
                'keywordGroups': chunk + anchors,
            }
            if endpoint == 'hub':
                try:
                    res = _datalab_post(NAVER_HUB_URL, hub_headers, body)
                except urllib.error.HTTPError as e:
                    if e.code not in NAVER_HUB_FALLBACK_CODES:
                        raise
                    log(f'[warn] NAVER API HUB 검색어 트렌드 실패 HTTP {e.code} → '
                        '기존 openapi.naver.com 엔드포인트로 1회 fallback')
                    res = _datalab_post(NAVER_LEGACY_URL, legacy_headers, body)
                    endpoint = 'legacy'
                    log('[info] 기존 openapi.naver.com 데이터랩 엔드포인트 성공 '
                        '(이번 실행은 legacy 유지, 키 갱신 권장)')
                else:
                    if i == 0:
                        log('[info] NAVER API HUB 검색어 트렌드 엔드포인트 성공')
            else:
                res = _datalab_post(NAVER_LEGACY_URL, legacy_headers, body)
            for grp in res.get('results', []):
                name = grp.get('title', '')
                if not name.startswith('n'):
                    continue
                no = int(name[1:])
                ratios = [float(d.get('ratio', 0)) for d in grp.get('data', [])][-7:]
                avg = sum(ratios) / len(ratios) if ratios else 0.0
                out[no] = round(min(1.0, avg / 100.0), 4)
            time.sleep(0.25)
        _cache_save(path, {'fetched_at': dt.datetime.now(KST).isoformat(timespec='seconds'),
                           'source': 'naver_datalab', 'endpoint': endpoint,
                           'items': {str(k): v for k, v in out.items()}})
        return out
    except Exception as e:  # noqa: BLE001
        log(f'[warn] 네이버 검색어 트렌드 실패 → 시트 임시 수요 추이 유지: {e}')
        if cached:
            return {int(k): v for k, v in cached['items'].items()}
        return None


def searchad_demand(items):
    """네이버 검색광고 키워드도구 월간 검색수 → {sheet_no: index 0..1}. 주 1회 캐시.

    참고 지표(현재 승인된 40점 공식에는 미반영) · 키 연결 실측 확인용으로도 호출.
    성공/실패 시 HTTP 상태와 비영 건수만 로그에 남기고 키 값은 절대 찍지 않는다.
    """
    key = os.environ.get('NAVER_SEARCHAD_API_KEY', '').strip()
    secret = os.environ.get('NAVER_SEARCHAD_SECRET', '').strip()
    cust = os.environ.get('NAVER_SEARCHAD_CUSTOMER_ID', '').strip()
    if not (key and secret and cust):
        return None
    cached, path = _cache_load('searchad_cache.json', 7 * 24 * 3600)
    if cached and cached.get('items'):
        log(f'[info] searchad 캐시 사용 ({cached.get("fetched_at")}, HTTP {cached.get("http_status", 200)}, '
            f'비영 {sum(1 for v in cached["items"].values() if v)}/{len(cached["items"])})')
        return {int(k): v for k, v in cached['items'].items()}
    try:
        out = {}
        vols = {}
        uri = '/keywordstool'
        brands = [(it['sheet_no'], it['brand'].strip()) for it in items if it['brand'].strip()]

        def _sa_key(s):
            # 검색광고 API 규칙: hintKeywords에 공백·특수문자 불가, relKeyword는 공백 제거·영문 대문자로 반환
            return re.sub(r'[^\w]', '', str(s)).lower()

        # 브랜드 중복 제거(예: LUSH·AESOP 여러 품목) 후 5개씩 묶어 조회
        uniq = {}
        for _, b in brands:
            k = _sa_key(b)
            if k and k not in uniq:
                uniq[k] = re.sub(r'[^\w]', '', str(b))
        keys = list(uniq)

        def _sa_call(klist):
            for attempt in range(3):
                ts = str(int(time.time() * 1000))
                # 공식 규격: X-Signature = base64(HMAC-SHA256(secret, "{ts}.GET.{uri}")), 헤더 X-Customer
                sig = base64.b64encode(hmac.new(
                    secret.encode('utf-8'), f'{ts}.GET.{uri}'.encode('utf-8'), hashlib.sha256).digest()).decode('ascii')
                q = urllib.parse.urlencode({'hintKeywords': ','.join(uniq[k] for k in klist), 'showDetail': '1'})
                req = urllib.request.Request(
                    f'https://api.searchad.naver.com{uri}?{q}', method='GET',
                    headers={'X-Timestamp': ts, 'X-API-KEY': key, 'X-Customer': cust,
                             'X-Signature': sig, 'User-Agent': UA})
                try:
                    with urllib.request.urlopen(req, timeout=30) as resp:
                        return getattr(resp, 'status', 200), json.loads(resp.read().decode('utf-8', errors='replace'))
                except urllib.error.HTTPError as e:
                    if e.code == 429 and attempt < 2:
                        time.sleep(1.0 + attempt)
                        continue
                    raise
            raise RuntimeError('SearchAd 429 재시도 초과')

        by_brand = {}
        status_seen = 200
        calls = 0
        for i in range(0, len(keys), 5):
            chunk = keys[i:i + 5]
            batches = []
            try:
                status_seen, res = _sa_call(chunk)
                calls += 1
                batches.append(res)
            except urllib.error.HTTPError as e:
                if e.code != 400:
                    raise
                # 400: 묶음에 문제 있는 키워드가 섞였을 때 → 낱개로 재시도해 나머지는 살림
                log(f'[warn] SearchAd 400 묶음({len(chunk)}개) → 낱개 재시도: {_http_error_detail(e)}')
                for k in chunk:
                    try:
                        status_seen, r1 = _sa_call([k])
                        calls += 1
                        batches.append(r1)
                    except urllib.error.HTTPError as e2:
                        if e2.code in (401, 403):
                            raise
                        log(f'[warn] SearchAd 키워드 건너뜀: {_http_error_detail(e2)}')
                    except Exception as e2:  # noqa: BLE001
                        log(f'[warn] SearchAd 키워드 건너뜀: {type(e2).__name__}: {str(e2)[:80]}')
                    time.sleep(0.15)
            for res in batches:
                for kw in res.get('keywordList', []):
                    name = _sa_key(kw.get('relKeyword', ''))
                    pc = kw.get('monthlyPcQcCnt', 0)
                    mo = kw.get('monthlyMobileQcCnt', 0)

                    def _n(x):
                        return 0 if isinstance(x, str) and '<' in x else (int(x) if str(x).isdigit() else 0)
                    by_brand.setdefault(name, _n(pc) + _n(mo))
            time.sleep(0.2)
        for no, brand in brands:
            vol = by_brand.get(_sa_key(brand), 0)
            vols[no] = vol
            out[no] = round(min(1.0, math.log1p(vol) / math.log1p(30000.0)), 4)
        nz = sum(1 for v in vols.values() if v > 0)
        _cache_save(path, {'fetched_at': dt.datetime.now(KST).isoformat(timespec='seconds'),
                           'source': 'naver_searchad', 'http_status': status_seen, 'api_calls': calls,
                           'brands_queried': len(keys),
                           'volumes': {str(k): v for k, v in vols.items()},
                           'items': {str(k): v for k, v in out.items()}})
        log(f'[info] 네이버 검색광고(SearchAd · 참고) 실측 성공: HTTP {status_seen} · '
            f'비영 {nz}/{len(brands)} · 최대 월간검색수 {max(vols.values(), default=0):,} · 호출 {calls}회')
        return out
    except urllib.error.HTTPError as e:
        log(f'[warn] 네이버 검색광고(SearchAd · 참고 지표 · 점수 미반영) 실패: {_http_error_detail(e)}')
        if cached:
            return {int(k): v for k, v in cached['items'].items()}
        return None
    except Exception as e:  # noqa: BLE001
        log(f'[warn] 네이버 검색광고(SearchAd · 참고 지표 · 점수 미반영) 실패: {type(e).__name__}: {str(e)[:120]}')
        if cached:
            return {int(k): v for k, v in cached['items'].items()}
        return None


# ────────────────────────────── NAVER API HUB 4종 실측 (외부 데이터 40점) ──────────────────────────────
def _clean_query(text):
    """검색어 정리: [태그]·(괄호)·기호 제거, 공백 정리."""
    s = re.sub(r'\[[^\]]*\]', ' ', str(text or ''))
    s = re.sub(r'\([^)]*\)', ' ', s)
    s = re.sub(r'[^\w\s]', ' ', s)
    return re.sub(r'\s+', ' ', s).strip()


def _item_query(it, extra=''):
    q = f"{_clean_query(it.get('brand'))} {_clean_query(it.get('name'))} {extra}".strip()
    return re.sub(r'\s+', ' ', q)[:80]


def _normalized_index(raw, items, scale=1.0):
    """101개 품목 기준 부드러운 0..1 정규화 = 0.5·(백분위 순위) + 0.5·(log1p 규모/최대값).

    · 동점은 평균 순위(midrank) → 0으로 몰리는 품목 없음
    · log 규모 항으로 1개 거대 브랜드가 나머지를 0으로 누르지 않음
    · scale: 0..1 비율로 캐시된 검색어트렌드 값을 0..100 비율로 되돌릴 때 100
    """
    if not raw:
        return None
    xs = {}
    for it in items:
        no = it['sheet_no']
        try:
            v = float(raw.get(no, 0.0) or 0.0)
        except (TypeError, ValueError):
            v = 0.0
        xs[no] = max(0.0, v)
    n = len(xs)
    if n == 0:
        return None
    vals = sorted(xs.values())
    maxv = vals[-1]
    if maxv <= 0:
        return {no: 0.0 for no in xs}
    rank = {}
    i = 0
    while i < n:
        j = i
        while j + 1 < n and vals[j + 1] == vals[i]:
            j += 1
        rank[vals[i]] = ((i + 1) + (j + 1)) / 2.0  # 1-based 평균 순위
        i = j + 1
    denom = math.log1p(maxv * scale)
    out = {}
    for no, v in xs.items():
        pct = (rank[v] - 0.5) / n
        logv = (math.log1p(v * scale) / denom) if denom > 0 else 0.0
        out[no] = round(0.5 * pct + 0.5 * logv, 4)
    return out


def _normalized_within_floor(raw, items, scale=1.0):
    """층별(1F Daily / 2F Story / 3F Moment) 상대 정규화 = 각 층 안에서만 _normalized_index."""
    if not raw:
        return None
    floors = []
    for it in items:
        fl = it.get('floor') or ''
        if fl not in floors:
            floors.append(fl)
    out = {}
    for fl in floors:
        sub = [it for it in items if (it.get('floor') or '') == fl]
        idx = _normalized_index(raw, sub, scale=scale)
        if not idx:
            return None
        out.update(idx)
    return out


def _plain_text(s):
    """HTML 태그 제거 + 엔티티 해제 + 공백 정리 (블로그 title·description 분석용)."""
    s = re.sub(r'<[^>]*>', ' ', str(s or ''))
    s = html.unescape(s)
    return re.sub(r'\s+', ' ', s).strip()


def _blog_gift_stat(total, posts):
    """블로그 선물 검색 응답 → 선물 언급량·클린 만족도 원카운트.

    · sample_count            : 응답 표본 수(최대 BLOG_GIFT_DISPLAY=100)
    · ad_filtered_count       : AD_FILTER_RE(협찬·체험단·광고 등) 매칭으로 제외한 게시물 수
    · listicle_filtered_count : LISTICLE_FILTER_RE(추천 모음글·TOP N·N가지 등) 매칭으로 제외한 게시물 수
    · clean_sample_count      : 클린 표본 수 = sample_count - ad_filtered_count - listicle_filtered_count
    · pos_count/neg_count     : 클린 게시물 중 POS_RE/NEG_RE 매칭 수 — 게시물당 최대 1회(불리언)
    · clean_ratio             : clean_sample_count / sample_count (표본 0이면 0)
    · blog_gift_clean_est     : total × clean_ratio (전체 블로그 선물 글의 클린 추정 수)
    """
    posts = list(posts or [])
    sample = len(posts)
    ad = listicle = clean = pos = neg = 0
    for p in posts:
        txt = (_plain_text(p.get('title')) + ' ' + _plain_text(p.get('description'))).strip()
        if AD_FILTER_RE.search(txt):
            ad += 1
            continue
        if LISTICLE_FILTER_RE.search(txt):
            listicle += 1
            continue
        clean += 1
        if POS_RE.search(txt):
            pos += 1  # 게시물당 최대 1회
        if NEG_RE.search(txt):
            neg += 1
    ratio = (clean / sample) if sample else 0.0
    total = int(total or 0)
    return {
        'total': total,
        'sample_count': sample,
        'ad_filtered_count': ad,
        'listicle_filtered_count': listicle,
        'clean_sample_count': clean,
        'pos_count': pos,
        'neg_count': neg,
        'clean_ratio': round(ratio, 4),
        'blog_gift_clean_est': round(total * ratio, 2),
    }


def _cache_fetched_at(name):
    """캐시 파일의 fetched_at 문자열 (감사용 · 없으면 None)."""
    try:
        obj = json.load(open(os.path.join(CACHE_DIR, name), encoding='utf-8'))
        return obj.get('fetched_at')
    except Exception:  # noqa: BLE001
        return None


def _blog_gift_cache_valid(cached):
    """blog_gift_cache 재사용 가능 여부 — 표본 크기(display)와 필터 정규식이 모두 현재 코드와 같아야 함."""
    return bool(
        cached and cached.get('items')
        and cached.get('display') == BLOG_GIFT_DISPLAY
        and cached.get('ad_filter_re') == AD_FILTER_RE.pattern
        and cached.get('listicle_filter_re') == LISTICLE_FILTER_RE.pattern
        and cached.get('pos_re') == POS_RE.pattern
        and cached.get('neg_re') == NEG_RE.pattern
    )


def search_blog_gift_samples(items):
    """NAVER API HUB 블로그 수검 "{브랜드 제품명} 선물" 표본 100건 → 선물 언급량·클린 만족도 원값.

    GET /search/v1/blog?query={브랜드 제품명} 선물&display=100&start=1&sort=sim&format=json
    · 매시 캐시 data/blog_gift_cache.json (50분 TTL)
    · 표본 크기(display)·필터 정규식이 바뀌면 기존 캐시를 무시하고 새로 조회
    실패 시 None → 블로그 선물 추정 0으로 두고(카페 선물만 사용)·만족도는 검색어트렌드로 대체
    """
    cid = os.environ.get('NAVER_DATALAB_CLIENT_ID', '').strip()
    csec = os.environ.get('NAVER_DATALAB_CLIENT_SECRET', '').strip()
    if not (cid and csec):
        log('[info] NAVER API HUB 블로그 선물 표본: 키 없음 → 건너뜀')
        return None
    cached, path = _cache_load('blog_gift_cache.json', SEARCH_CACHE_TTL)
    if _blog_gift_cache_valid(cached):
        nz = sum(1 for v in cached['items'].values() if v.get('total'))
        log(f'[info] 블로그 선물 표본 캐시 사용 ({cached.get("fetched_at")}, HTTP {cached.get("http_status")}, '
            f'비영 {nz}/{len(cached["items"])}, display={cached.get("display")})')
        return {int(k): v for k, v in cached['items'].items()}
    url = NAVER_HUB_SEARCH_URLS['blog']
    headers = {'X-NCP-APIGW-API-KEY-ID': cid, 'X-NCP-APIGW-API-KEY': csec, 'User-Agent': UA}
    out = {}
    errors = 0
    consec_err = 0
    status_seen = 200
    t0 = time.time()
    for it in items:
        q = _item_query(it, '선물')
        qs = urllib.parse.urlencode({'query': q, 'display': BLOG_GIFT_DISPLAY,
                                     'start': 1, 'sort': 'sim', 'format': 'json'})
        last_err = None
        res = None
        for attempt in range(2):
            try:
                req = urllib.request.Request(f'{url}?{qs}', headers=headers)
                with urllib.request.urlopen(req, timeout=20) as resp:
                    status_seen = getattr(resp, 'status', 200)
                    res = json.loads(resp.read().decode('utf-8', errors='replace'))
                last_err = None
                break
            except urllib.error.HTTPError as e:
                status_seen = e.code
                last_err = _http_error_detail(e)
                if e.code in (429, 500, 502, 503, 504) and attempt < 1:
                    time.sleep(1.0)
                    continue
                break
            except Exception as e:  # noqa: BLE001
                last_err = f'{type(e).__name__}: {str(e)[:80]}'
                if attempt < 1:
                    time.sleep(0.5)
                    continue
                break
        if last_err:
            errors += 1
            consec_err += 1
            if errors <= 3:
                log(f'[warn] 블로그 선물 표본 실패 No.{it["sheet_no"]}: {last_err}')
            if status_seen in (401, 403, 404):
                log(f'[warn] NAVER API HUB 블로그 선물 표본 인증/경로 오류({last_err}) → '
                    '선물 언급량은 카페만 사용·만족도는 검색어트렌드로 대체')
                return None
            if consec_err >= 5 or errors > len(items) * 0.2:
                log(f'[warn] NAVER API HUB 블로그 선물 표본 연속 오류 {consec_err}건 → '
                    '선물 언급량은 카페만 사용·만족도는 검색어트렌드로 대체')
                return None
            out[it['sheet_no']] = _blog_gift_stat(0, [])
        else:
            consec_err = 0
            out[it['sheet_no']] = _blog_gift_stat(int((res or {}).get('total', 0) or 0),
                                                  (res or {}).get('items') or [])
        time.sleep(0.07)
    if (not out or errors > len(items) * 0.2
            or not any(v.get('total') or v.get('sample_count') for v in out.values())):
        log(f'[warn] NAVER API HUB 블로그 선물 표본 실패({errors}/{len(items)}건 오류) → '
            '선물 언급량은 카페만 사용·만족도는 검색어트렌드로 대체')
        return None
    _cache_save(path, {
        'fetched_at': dt.datetime.now(KST).isoformat(timespec='seconds'),
        'source': 'naver_hub_search_blog_gift', 'endpoint': '/search/v1/blog',
        'ttl_min': SEARCH_CACHE_TTL // 60, 'http_status': status_seen,
        'query_example': _item_query(items[0], '선물') if items else '',
        'display': BLOG_GIFT_DISPLAY, 'sort': 'sim',
        'ad_filter_re': AD_FILTER_RE.pattern, 'listicle_filter_re': LISTICLE_FILTER_RE.pattern,
        'pos_re': POS_RE.pattern, 'neg_re': NEG_RE.pattern,
        'items': {str(k): v for k, v in out.items()},
    })
    nz = sum(1 for v in out.values() if v.get('total'))
    ads = sum(v.get('ad_filtered_count', 0) for v in out.values())
    listicles = sum(v.get('listicle_filtered_count', 0) for v in out.values())
    samples = sum(v.get('sample_count', 0) for v in out.values())
    log(f'[info] NAVER API HUB 블로그 선물 표본 성공: GET /search/v1/blog HTTP {status_seen} · '
        f'비영 {nz}/{len(items)} · 실패 {errors} · 표본 {samples}건 중 광고 {ads}건·추천모음 {listicles}건 제외 · {time.time() - t0:.1f}s')
    return out


def compute_satisfaction_metrics(items, bg_raw):
    """클린 만족도 — 베이즈 스무딩 만족 비율(0..1) → 완만한 상대점수화(0.45..1.00).

    raw_rate = (pos + α) / (pos + neg + α + β)
      · α + β = SAT_PRIOR_TOTAL(6) · α/(α+β) = 전체 클린 표본의 경험적 평균 pos/(pos+neg)
      · pos·neg는 클린 게시물 1건당 최대 1회 · 원값(raw_rate·satisfaction_pct)은 감사용으로 그대로 보존
    index = SAT_SCALE_FLOOR + (SAT_SCALE_CEIL - SAT_SCALE_FLOOR) × pct
      · pct = 101개 전체 만족도 midrank 백분위 (동점은 평균 순위 → 같은 점수)
      · 0.45~1.00 → ×15점 = 6.8~15.0점 (92% 품목도 11점대 · 최상위는 15점 가까이)
    반환: {'rates': {no: raw 0..1}, 'index': {no: 0.45..1.00}, 'items': {no: 원카운트+...}, 'meta': {...}} 또는 None
    """
    if not bg_raw:
        return None
    tot_pos = sum(int(v.get('pos_count', 0)) for v in bg_raw.values())
    tot_neg = sum(int(v.get('neg_count', 0)) for v in bg_raw.values())
    empirical = (tot_pos / (tot_pos + tot_neg)) if (tot_pos + tot_neg) else 0.5
    alpha = SAT_PRIOR_TOTAL * empirical
    beta = SAT_PRIOR_TOTAL * (1.0 - empirical)
    rates = {}
    per_item = {}
    for it in items:
        no = it['sheet_no']
        v = dict(bg_raw.get(no) or _blog_gift_stat(0, []))
        pos = int(v.get('pos_count', 0))
        neg = int(v.get('neg_count', 0))
        rate = (pos + alpha) / (pos + neg + alpha + beta)
        rates[no] = round(rate, 4)
        v['satisfaction_rate'] = round(rate, 4)
        v['satisfaction_pct'] = round(rate * 100, 1)
        per_item[no] = v
    # 101개 전체 midrank 백분위 → 0.45~1.00 완만한 상대점수화 (_normalized_index와 같은 평균 순위 규칙)
    vals = sorted(rates.values())
    n = len(vals)
    rank = {}
    i = 0
    while i < n:
        j = i
        while j + 1 < n and vals[j + 1] == vals[i]:
            j += 1
        rank[vals[i]] = ((i + 1) + (j + 1)) / 2.0  # 1-based 평균 순위
        i = j + 1
    index = {}
    for it in items:
        no = it['sheet_no']
        pct = (rank[rates[no]] - 0.5) / n if n else 0.5
        scaled = SAT_SCALE_FLOOR + (SAT_SCALE_CEIL - SAT_SCALE_FLOOR) * pct
        index[no] = round(scaled, 4)
        per_item[no]['satisfaction_percentile'] = round(pct, 4)
        per_item[no]['satisfaction_index'] = index[no]
    meta = {
        'prior_total': SAT_PRIOR_TOTAL,
        'empirical_mean': round(empirical, 4),
        'alpha': round(alpha, 4), 'beta': round(beta, 4),
        'total_pos': tot_pos, 'total_neg': tot_neg,
        'total_samples': sum(int(v.get('sample_count', 0)) for v in bg_raw.values()),
        'total_ad_filtered': sum(int(v.get('ad_filtered_count', 0)) for v in bg_raw.values()),
        'total_listicle_filtered': sum(int(v.get('listicle_filtered_count', 0)) for v in bg_raw.values()),
        'total_clean_samples': sum(int(v.get('clean_sample_count', 0)) for v in bg_raw.values()),
        'scale_floor': SAT_SCALE_FLOOR, 'scale_ceil': SAT_SCALE_CEIL,
        'scaling': 'scaled = 0.45 + 0.55 × pct (101개 만족도 midrank 백분위) → ×15점 (6.8~15.0)',
    }
    return {'rates': rates, 'index': index, 'items': per_item, 'meta': meta}


def compute_affinity_index(items, blog_raw, cafe_raw, bg_raw):
    """선물친화도 — 베이즈 스무딩 비율 → 101개 전체 0..1 정규화 + 감사용 메타.

    raw_mentions        = cafe_gift_total + blog_gift_clean_est
    gift_mentions_capped= min(raw_mentions, blog_total)        # 100% 초과 비율 방지
    p0                  = clip(Σ capped / Σ blog_total, 0.05, 0.5)  # blog_total >= 30 품목
    smoothed_rate       = (capped + m·p0) / (blog_total + m)   # m = AFFINITY_M
    index               = _normalized_index(smoothed_rate, 101개 전체, scale=1.0) → ×15점
    """
    if blog_raw is None:
        return None
    m = AFFINITY_M
    cafe_raw = cafe_raw or {}
    bg_raw = bg_raw or {}
    cap_num = {}
    raw_num = {}
    blog_tot = {}
    for it in items:
        no = it['sheet_no']
        bt = max(0, int(blog_raw.get(no, 0) or 0))
        cg = max(0, int(cafe_raw.get(no, 0) or 0))
        bge = max(0.0, float((bg_raw.get(no) or {}).get('blog_gift_clean_est', 0.0) or 0.0))
        raw_mentions = cg + bge
        raw_num[no] = raw_mentions
        cap_num[no] = min(raw_mentions, bt) if bt > 0 else 0.0
        blog_tot[no] = bt
    elig = [it['sheet_no'] for it in items if blog_tot[it['sheet_no']] >= AFFINITY_PRIOR_MIN_BLOG]
    p_sum = sum(cap_num[no] for no in elig)
    b_sum = sum(blog_tot[no] for no in elig)
    raw_p0 = (p_sum / b_sum) if b_sum > 0 else 0.1
    p0 = max(AFFINITY_PRIOR_CLIP[0], min(AFFINITY_PRIOR_CLIP[1], raw_p0))
    smoothed = {}
    for it in items:
        no = it['sheet_no']
        smoothed[no] = (cap_num[no] + m * p0) / (blog_tot[no] + m)
    idx = _normalized_index(smoothed, items, scale=1.0)
    per_item = {}
    for it in items:
        no = it['sheet_no']
        bt = blog_tot[no]
        per_item[no] = {
            'blog_total': bt,
            'raw_mentions': round(raw_num[no], 2),
            'gift_mentions_capped': round(cap_num[no], 2),
            'raw_affinity_pct': round((raw_num[no] / bt) * 100.0, 1) if bt else 0.0,
            'smoothed_affinity_pct': round(smoothed[no] * 100.0, 1),
            'affinity_index': idx[no] if idx else 0.0,
        }
    meta = {
        'm': m, 'p0_raw': round(raw_p0, 4), 'p0': round(p0, 4),
        'prior_blog_min': AFFINITY_PRIOR_MIN_BLOG, 'clip': list(AFFINITY_PRIOR_CLIP),
        'prior_items': len(elig),
        'formula': 'smoothed=(min(cafe_gift+blog_gift_clean_est, blog_total)+m*p0)/(blog_total+m)',
    }
    return {'index': idx, 'items': per_item, 'meta': meta}


def _http_error_detail(e):
    """HTTPError → 'HTTP 401 · Authentication Failed' (본문 짧게, 키·헤더는 절대 읽지 않음)."""
    detail = ''
    try:
        body = e.read().decode('utf-8', errors='replace')
        try:
            j = json.loads(body)
            err = j.get('error', j) if isinstance(j, dict) else {}
            if isinstance(err, dict):
                detail = str(err.get('message') or err.get('errorMessage') or err.get('title')
                             or err.get('detail') or '')[:100]
                ec = err.get('errorCode') or err.get('code') or err.get('status')
                if ec:
                    detail = f'{detail} (code {ec})'.strip()
            else:
                detail = str(err)[:80]
        except Exception:  # noqa: BLE001
            detail = body[:80].replace('\n', ' ')
    except Exception:  # noqa: BLE001
        pass
    return f'HTTP {getattr(e, "code", "?")}' + (f' · {detail}' if detail else '')


def search_counts(items, kind):
    """NAVER API HUB 블로그/카페글 검색 total → {sheet_no: total}. 매시 캐시(50분 TTL).

    kind: 'blog' → "{브랜드 제품명}" / 'cafearticle' → "{브랜드 제품명} 선물"
    오류 시 HTTP 상태만 로그에 남기고(키 값 금지) None → 검색어트렌드로 비례 대체.
    """
    cid = os.environ.get('NAVER_DATALAB_CLIENT_ID', '').strip()
    csec = os.environ.get('NAVER_DATALAB_CLIENT_SECRET', '').strip()
    label = '블로그' if kind == 'blog' else '카페'
    cache_name = 'blog_cache.json' if kind == 'blog' else 'cafe_cache.json'
    if not (cid and csec):
        log(f'[info] NAVER API HUB {label}: 키 없음 → 건너뜀')
        return None
    cached, path = _cache_load(cache_name, SEARCH_CACHE_TTL)
    if cached and cached.get('items'):
        nz = sum(1 for v in cached['items'].values() if v)
        log(f'[info] {label} 캐시 사용 ({cached.get("fetched_at")}, HTTP {cached.get("http_status")}, '
            f'비영 {nz}/{len(cached["items"])})')
        return {int(k): v for k, v in cached['items'].items()}
    url = NAVER_HUB_SEARCH_URLS[kind]
    headers = {'X-NCP-APIGW-API-KEY-ID': cid, 'X-NCP-APIGW-API-KEY': csec, 'User-Agent': UA}
    extra = '선물' if kind == 'cafearticle' else ''
    out = {}
    errors = 0
    consec_err = 0
    status_seen = 200
    t0 = time.time()
    for it in items:
        q = _item_query(it, extra)
        qs = urllib.parse.urlencode({'query': q, 'display': 1, 'format': 'json'})
        last_err = None
        for attempt in range(2):
            try:
                req = urllib.request.Request(f'{url}?{qs}', headers=headers)
                with urllib.request.urlopen(req, timeout=20) as resp:
                    status_seen = getattr(resp, 'status', 200)
                    res = json.loads(resp.read().decode('utf-8', errors='replace'))
                out[it['sheet_no']] = int(res.get('total', 0) or 0)
                last_err = None
                break
            except urllib.error.HTTPError as e:
                status_seen = e.code
                last_err = _http_error_detail(e)
                if e.code in (429, 500, 502, 503, 504) and attempt < 1:
                    time.sleep(1.0)
                    continue
                break
            except Exception as e:  # noqa: BLE001
                last_err = f'{type(e).__name__}: {str(e)[:80]}'
                if attempt < 1:
                    time.sleep(0.5)
                    continue
                break
        if last_err:
            errors += 1
            consec_err += 1
            if errors <= 3:
                log(f'[warn] {label} 검색 실패 No.{it["sheet_no"]}: {last_err}')
            if status_seen in (401, 403, 404):
                log(f'[warn] NAVER API HUB {label} 인증/경로 오류({last_err}) → '
                    f'{label} 점수는 검색어트렌드로 비례 대체')
                return None
            # 연속 오류가 쌓이면 남은 품목을 다 두드리지 않고 중단
            if consec_err >= 5 or errors > len(items) * 0.2:
                log(f'[warn] NAVER API HUB {label} 연속 오류 {consec_err}건 → {label} 점수는 검색어트렌드로 비례 대체')
                return None
            out[it['sheet_no']] = 0
        else:
            consec_err = 0
        time.sleep(0.07)
    if not out or errors > len(items) * 0.2 or not any(v > 0 for v in out.values()):
        log(f'[warn] NAVER API HUB {label} 실패({errors}/{len(items)}건 오류) → 검색어트렌드로 비례 대체')
        return None
    _cache_save(path, {
        'fetched_at': dt.datetime.now(KST).isoformat(timespec='seconds'),
        'source': f'naver_hub_search_{kind}', 'endpoint': f'/search/v1/{kind}',
        'ttl_min': SEARCH_CACHE_TTL // 60, 'http_status': status_seen,
        'query_example': _item_query(items[0], extra) if items else '',
        'items': {str(k): v for k, v in out.items()},
    })
    nz = sum(1 for v in out.values() if v > 0)
    log(f'[info] NAVER API HUB {label} 성공: GET /search/v1/{kind} HTTP {status_seen} · '
        f'비영 {nz}/{len(items)} · 실패 {errors} · {time.time() - t0:.1f}s · 최대 {max(out.values()):,}')
    return out


def naver_shopping_category(category_path):
    """시트1 F열 분류 경로 → 네이버 쇼핑 분야 코드(cat_id). 매칭 없으면 생활/건강."""
    p = str(category_path or '')
    for keys, cid in CATEGORY_RULES:
        if any(k in p for k in keys):
            return cid
    return '50000008'


def shopping_insight_index(items):
    """NAVER API HUB 쇼핑인사이트 분야별 클릭 트렌드 → {sheet_no: index 0..1}. 일 1회 캐시(24h).

    POST /shopping/v1/categories (분야 최대 3쌍) · 최근 30일 일간 ratio 중 최근 7일 평균/100.
    ratio는 해당 기간 최댓값을 100으로 둔 상댓값이므로 '최근 클릭이 30일 최고점 대비 얼마나 높은가'를 뜻한다.
    """
    cid = os.environ.get('NAVER_DATALAB_CLIENT_ID', '').strip()
    csec = os.environ.get('NAVER_DATALAB_CLIENT_SECRET', '').strip()
    if not (cid and csec):
        log('[info] NAVER API HUB 쇼핑인사이트: 키 없음 → 건너뜀')
        return None
    cached, path = _cache_load('shopping_cache.json', SHOPPING_CACHE_TTL)
    if cached and cached.get('items'):
        nz = sum(1 for v in cached['items'].values() if v)
        log(f'[info] 쇼핑인사이트 캐시 사용 ({cached.get("fetched_at")}, HTTP {cached.get("http_status")}, '
            f'비영 {nz}/{len(cached["items"])})')
        return {int(k): v for k, v in cached['items'].items()}
    headers = {'X-NCP-APIGW-API-KEY-ID': cid, 'X-NCP-APIGW-API-KEY': csec, 'User-Agent': UA}
    end = dt.datetime.now(KST).date() - dt.timedelta(days=1)
    start = end - dt.timedelta(days=29)
    item_cid = {}
    used = {}
    for it in items:
        c = naver_shopping_category(it.get('category_path', ''))
        item_cid[it['sheet_no']] = c
        used[c] = used.get(c, 0) + 1
    cats = sorted(used)
    cats_data = {}
    errors = 0
    status_seen = 200
    for i in range(0, len(cats), 3):
        chunk = cats[i:i + 3]
        body = {
            'startDate': start.isoformat(), 'endDate': end.isoformat(), 'timeUnit': 'date',
            'category': [{'name': NAVER_SHOPPING_CATEGORIES.get(c, c), 'param': [c]} for c in chunk],
        }
        try:
            req = urllib.request.Request(
                NAVER_HUB_SHOPPING_URL, data=json.dumps(body).encode('utf-8'), method='POST',
                headers={**headers, 'Content-Type': 'application/json'})
            with urllib.request.urlopen(req, timeout=30) as resp:
                status_seen = getattr(resp, 'status', 200)
                res = json.loads(resp.read().decode('utf-8', errors='replace'))
        except urllib.error.HTTPError as e:
            errors += 1
            log(f'[warn] NAVER API HUB 쇼핑인사이트 실패(분야 {chunk}): {_http_error_detail(e)}')
            continue
        except Exception as e:  # noqa: BLE001
            errors += 1
            log(f'[warn] NAVER API HUB 쇼핑인사이트 실패(분야 {chunk}): {type(e).__name__}: {str(e)[:80]}')
            continue
        for grp in res.get('results', []):
            c = str((grp.get('category') or [''])[0])
            ratios = [float(d.get('ratio', 0) or 0) for d in grp.get('data', [])]
            recent = ratios[-7:]
            avg = sum(recent) / len(recent) if recent else 0.0
            cats_data[c] = {
                'name': grp.get('title') or NAVER_SHOPPING_CATEGORIES.get(c, c),
                'recent7_avg_ratio': round(avg, 2),
                'latest_ratio': round(ratios[-1], 2) if ratios else 0.0,
                'index': round(min(1.0, max(0.0, avg / 100.0)), 4),
                'days': len(ratios),
            }
        time.sleep(0.2)
    if not cats_data:
        log('[warn] NAVER API HUB 쇼핑인사이트 사용 가능한 분야 없음 → 5점은 검색어트렌드로 비례 대체')
        return None
    mean_idx = sum(v['index'] for v in cats_data.values()) / len(cats_data)
    out = {}
    for it in items:
        c = item_cid.get(it['sheet_no'])
        out[it['sheet_no']] = cats_data[c]['index'] if c in cats_data else round(mean_idx, 4)
    _cache_save(path, {
        'fetched_at': dt.datetime.now(KST).isoformat(timespec='seconds'),
        'source': 'naver_datalab_shopping', 'endpoint': '/shopping/v1/categories',
        'startDate': start.isoformat(), 'endDate': end.isoformat(), 'timeUnit': 'date',
        'http_status': status_seen,
        'categories': {c: {**v, 'item_count': used.get(c, 0)} for c, v in cats_data.items()},
        'items': {str(k): v for k, v in out.items()},
    })
    log(f'[info] NAVER API HUB 쇼핑인사이트 성공: POST /shopping/v1/categories HTTP {status_seen} · '
        f'분야 {len(cats_data)}/{len(cats)} · 실패 {errors} · '
        f'비영 {sum(1 for v in out.values() if v > 0)}/{len(out)} · '
        + ', '.join(f'{v["name"]} {v["index"]:.2f}' for v in cats_data.values()))
    return out


# ────────────────────────────── 채점표 / 시트1 파싱 ──────────────────────────────
def _find_header(rows):
    """'브랜드'·'제품명' 헤더 행의 0-based index.

    Sheets API 응답은 빈 행을 그대로 포함하지만 gviz CSV export는 빈 행을
    생략해 행 번호가 밀리므로, 고정 행 번호 대신 헤더 행을 찾아 그 다음부터 읽는다.
    """
    for i, row in enumerate(rows):
        if len(row) > 2 and str(row[1]).strip() == '브랜드' and str(row[2]).strip() == '제품명':
            return i
    return None


def parse_weights(score_rows):
    w = {'C6': Decimal(10), 'D6': Decimal(10), 'E6': Decimal(10), 'F6': Decimal(10),
         'G6': Decimal(40), 'H6': Decimal(24), 'I6': Decimal(24), 'J6': Decimal(48)}
    try:
        row = None
        for r in score_rows[:15]:
            if any('현재 배점' in str(c) for c in r[:3]):
                row = r
                break
        if row is None:
            row = score_rows[5]
        keys = ['C6', 'D6', 'E6', 'F6', 'G6', 'H6', 'I6', 'J6']
        cols = [2, 3, 4, 5, 6, 7, 8, 9]
        for k, c in zip(keys, cols):
            v = dec(row[c]) if c < len(row) else None
            if v is not None:
                w[k] = v
    except Exception:  # noqa: BLE001
        pass
    return w


def parse_score_rows(score_rows, weights):
    """채점표 → {No: {E,F,G,H,J,K,I_disp,M_disp,N_disp,O,row}}"""
    out = {}
    hdr = _find_header(score_rows)
    start = (hdr + 1) if hdr is not None else 13
    for idx in range(start, len(score_rows)):
        row = score_rows[idx]
        if not row:
            continue
        a = str(row[0]).strip()
        if not a.isdigit():
            continue
        if len(row) < 15 or not str(row[14]).strip().endswith('위'):
            continue
        o = re.sub(r'[^\d]', '', str(row[14]))
        if not o:
            continue
        E, F, G = dec(row[4]), dec(row[5]), dec(row[6])
        H = dec(row[7])
        J = dec(row[9])
        K = dec(row[10])
        if None in (E, F, G):
            continue
        out[int(a)] = {'no': int(a), 'row': idx + 1, 'E': E, 'F': F, 'G': G, 'H': H, 'J': J, 'K': K,
                       'I_disp': dec(row[8]), 'L_disp': dec(row[11]), 'M_disp': dec(row[12]),
                       'N_disp': dec(row[13]), 'O': int(o),
                       'category': str(row[3]).strip() if len(row) > 3 else ''}
    return out


def parse_sheet1(sheet_rows):
    items = []
    hdr = _find_header(sheet_rows)
    start = (hdr + 1) if hdr is not None else 7
    for idx in range(start, len(sheet_rows)):
        row = sheet_rows[idx]
        if not row or len(row) < 3 or not str(row[0]).strip():
            continue
        a = str(row[0]).strip()
        if not a.isdigit():
            continue
        no = int(a)
        price_raw = str(row[3]).strip() if len(row) > 3 else ''
        digits = re.sub(r'[^\d]', '', price_raw)
        price = f'{int(digits):,}원' if digits else price_raw
        q = str(row[16]).strip() if len(row) > 16 else ''
        floor = FLOOR_MAP.get(q) or (q.split()[0] if q else '')
        L = str(row[11]).strip() if len(row) > 11 else ''
        url = L if L.startswith('http') else ''
        ktext = str(row[10]) if len(row) > 10 else ''
        soldout = bool(re.search(r'현재\s*(일시\s*)?(품절|판매\s*정지)', ktext))
        items.append({
            'sheet_no': no,
            'row': idx + 1,
            'brand': str(row[1]).strip(),
            'name': str(row[2]).strip(),
            'price': price,
            'category_path': str(row[5]).strip() if len(row) > 5 else '',
            'floor': floor,
            'url': url,
            'comment': str(row[15]).strip() if len(row) > 15 else '',
            'tip': str(row[14]).strip() if len(row) > 14 else '',
            'stock_status': 'soldout' if soldout else 'in_stock',
        })
    return items


# ────────────────────────────── 점수 계산 & 빌드 ──────────────────────────────
def build_items(sheet_items, score_map, weights, ext_idx, ga4_idx=None,
                momentum_idx=None, momentum_meta=None):
    """백선 지수 v3 = AI MD(40) + 외부 데이터(48) + GA4 참여도(12).

    ext_idx: {'trend','gift_mentions','affinity','satisfaction','blog': {sheet_no: 0..1} 또는 None}
      · 외부 48점 = 층별 트렌드 6 · 층별 선물 언급량 6 · 선물친화도 14 · 클린 만족도 15 · 24h 언급 모멘텀 7
      · blog(층별 블로그 후기량)는 0점 — 선물친화도 분모(blog_total) 계산용으로만 사용
      · 실패/누락된 항목은 검색어트렌드 지수로 비례 대체
      · 키 없음/전부 실패면 채점표 임시 외부 점수(J열·K열) × H6/I6(24/24=48) 유지
    ga4_idx: {sheet_no: GA4 품목별 7일 참여도 지수 0..1} → × GA4_WEIGHT(12)
    momentum_idx: {sheet_no: 24h 언급 모멘텀 지수 0..1} → × MOMENTUM_WEIGHT(7)
      · momentum_meta['delta24h'] · ['carried_items'] 는 debug 기록용
    · AI MD: 채점표 C6:F6(10/10/10/10=40)을 그대로 사용. 합이 40이 아니면 40 기준으로 비례 환산(이중 스케일링 방지).
    · 최종 종합 점수 = AI MD + 외부 데이터 + GA4 참여도 (6항목 합 100) — 표시·정렬은 half-up 1자리(위젯과 동일)
    반환: (상위 TOP_N 리스트, 전체 순위 리스트) — 전체는 debug 블록·제외 품목 감사용
    """
    d = weights
    comp_keys = tuple(EXT_WEIGHTS.keys()) + ('momentum',)
    scored_keys = EXT_SCORED_KEYS
    ai_cap = d['C6'] + d['D6'] + d['E6'] + d['F6']
    ai_scale = (AI_MD_WEIGHT / ai_cap) if ai_cap > 0 else Decimal(1)
    if ai_cap > 0 and ai_cap != AI_MD_WEIGHT:
        log(f'[warn] 채점표 AI MD 가중치 합 {ai_cap} ≠ 40 → ×{round(float(ai_scale), 4)} 비례 환산(이중 스케일링 방지)')
    mom_meta = momentum_meta or {}
    mom_delta = mom_meta.get('delta24h') or {}
    mom_carried = set(mom_meta.get('carried_items') or [])
    out = []
    for it in sheet_items:
        no = it['sheet_no']
        sc = score_map.get(no)
        if sc is None:
            log(f'[warn] 채점표에 No.{no}({it["brand"]}) 점수 행이 없습니다 — 건너뜀')
            continue
        E, F, G, H = sc['E'], sc['F'], sc['G'], sc['H']
        soldout = it['stock_status'] == 'soldout'
        ai = (E - 1) / 4 * d['C6'] + (F - 1) / 4 * d['D6'] + (G - 1) / 4 * d['E6']
        if H is not None:
            ai += (H - 1) / 4 * d['F6']
        else:
            ai = ai * (d['G6'] / (d['C6'] + d['D6'] + d['E6']))
        if soldout:
            ai -= Decimal('1.5')
        if ai_scale != Decimal(1):
            ai = ai * ai_scale
        ai_pts = round1(ai)

        # 외부 데이터 48점 — v3: 트렌드 6 · 언급량 6 · 친화도 14 · 만족도 15 · 24h 모멘텀 7 (층별 블로그 0)
        ext_avail = {k: v for k, v in (ext_idx or {}).items() if v}
        ext_scored = {k: v for k, v in ext_avail.items() if EXT_WEIGHTS.get(k, 0) > 0}
        comp_pts = {k: 0.0 for k in comp_keys}
        if ext_scored:
            base = ext_scored.get('trend') or next(iter(ext_scored.values()))
            ext_exact = Decimal(0)
            for key in scored_keys:
                idx_map = ext_scored.get(key) or base  # 실패한 항목은 검색어트렌드 지수로 비례 대체
                v = float(idx_map.get(no, 0.0) or 0.0)
                comp_pts[key] = round(v * EXT_WEIGHTS[key], 2)
                ext_exact += Decimal(str(v)) * Decimal(EXT_WEIGHTS[key])
            ext_src = '+'.join(k for k in scored_keys if ext_scored.get(k))
        else:
            # 키 없음/전부 실패 → 채점표 임시 외부 점수(J열·K열) 유지 (기존 동작)
            J = sc['J'] if sc['J'] is not None else Decimal(1)
            K = sc['K'] if sc['K'] is not None else Decimal(1)
            ext_exact = (J - 1) / 4 * d['H6'] + (K - 1) / 4 * d['I6']
            ext_src = 'sheet'
        # 24h 언급 모멘텀 (신설) — 외부 데이터 48점에 포함
        mom_v = float((momentum_idx or {}).get(no, 0.0) or 0.0)
        comp_pts['momentum'] = round(mom_v * MOMENTUM_WEIGHT, 2)
        ext_exact += Decimal(str(mom_v)) * Decimal(str(MOMENTUM_WEIGHT))
        if momentum_idx is not None:
            ext_src += '+momentum'

        ext_pts = round1(ext_exact)
        # GA4 품목별 7일 참여도(12점) — index 0..1 × 12 (v3에서 global_share 가점 제거)
        g4i = float((ga4_idx or {}).get(no, 0.0) or 0.0)
        ga4_exact = Decimal(str(g4i)) * Decimal(str(GA4_WEIGHT))
        ga4_pts = ga4_exact.quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)
        score = ai_pts + ext_pts + ga4_pts
        final_score = round(min(SCORE_CAP, float(score)), 2)
        final_disp = float(round1(Decimal(str(final_score))))  # 표시·정렬용 half-up 1자리
        # 타이브레이커 N: 종합 + 가격납득도*0.001 + AI소계*0.00001 - No*0.0000001
        tie = (ai + ext_exact + ga4_exact) + F * Decimal('0.001') + ai * Decimal('0.00001') - Decimal(no) * Decimal('0.0000001')

        out.append({
            'sheet_no': no,
            'floor': it['floor'],
            'brand': it['brand'],
            'name': it['name'],
            'price': it['price'],
            'score': final_disp,
            '_score': score,
            '_pre_ga4': float(ai_pts + ext_pts),
            '_final': final_score,
            '_final_disp': final_disp,
            '_ga4_index': g4i,
            '_ga4_pts': float(ga4_pts),
            '_ga4_exact': float(ga4_exact),
            '_mom_index': mom_v,
            '_mom_delta': mom_delta.get(str(no)),
            '_mom_carried': no in mom_carried,
            '_tie': tie,
            '_O': sc['O'],
            'stock_status': it['stock_status'],
            'url': it['url'],
            'comment': it['comment'],
            'tip': it['tip'],
            'image': f'{IMAGE_BASE}/{no:02d}.webp',
            '_src': ext_src,
            '_ai': float(ai_pts),
            '_ext_exact': float(ext_exact),
            '_ext_pts': float(ext_pts),
            '_comp': comp_pts,
        })
    # 정렬: 최종 종합 점수(표시 1자리) desc → (채점표 전체순위 O asc) → 타이브레이커 N desc → No asc (위젯 정렬과 동일)
    out.sort(key=lambda x: (-x['_final_disp'], x['_O'], -x['_tie'], x['sheet_no']))
    # 영구 규칙: 상위 TOP_N(100)개만 노출
    if len(out) > TOP_N:
        dropped = ', '.join(f'No.{x["sheet_no"]} {x["brand"]} {x["name"]} ({x["_final_disp"]:.1f}점)' for x in out[TOP_N:])
        log(f'[info] TOP {TOP_N} 상한 적용: 전체 {len(out)}개 중 {len(out) - TOP_N}개 제외 → {dropped}')
    return out[:TOP_N], out


def image_no(it):
    m = re.search(r'/(\d+)\.webp', str(it.get('image', '')))
    return int(m.group(1)) if m else None


def gift_deeplink_url(sheet_no):
    """?gift={sheet_no} 개별 선물 딥링크 (widget.js applyGiftDeepLink·WPCode 3272 와 동일 규칙 · 1~9는 0패딩)."""
    return f'{SITE_BASE}?gift={str(sheet_no).zfill(2)}'


def build_sitemap_xml(items, date_str):
    """gift-sitemap.xml — 메인(priority 1.0) + 노출 Top 100 전원의 ?gift={sheet_no} URL.

    · 형식: XML 1.0 + sitemaps.org 표준 xmlns
    · Top 100: lastmod=실행일(YYYY-MM-DD) · changefreq=daily · priority=0.8
    · sheet_no 는 각 항목 image(/images/{no}.webp)에서 추출 · 중복/빈 값 제외
    """
    urls = [(SITE_BASE, '1.0')]
    seen = set()
    for it in items:
        no = image_no(it)
        if no is None or no in seen:
            continue
        seen.add(no)
        urls.append((gift_deeplink_url(no), '0.8'))
    out = ['<?xml version="1.0" encoding="UTF-8"?>',
           '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for loc, prio in urls:
        out.append('  <url>')
        out.append(f'    <loc>{xml_escape(loc)}</loc>')
        out.append(f'    <lastmod>{xml_escape(date_str)}</lastmod>')
        out.append('    <changefreq>daily</changefreq>')
        out.append(f'    <priority>{prio}</priority>')
        out.append('  </url>')
    out.append('</urlset>')
    return '\n'.join(out) + '\n'


def build_llms_txt(items, updated_at):
    """llms.txt — AI 검색(GEO)용 백선 백화점 안내 + 현재 Top 100 선물 목록(마크다운)."""
    lines = [
        '# 백선 백화점 (GIFT DEPT. 100)',
        '',
        f'> {LLMS_INTRO}',
        '',
        '## 층별 안내',
        '',
    ]
    for key in ('1F', '2F', '3F'):
        lines.append(f'- **{FLOOR_LABEL[key]}** — {FLOOR_DESC[key]}')
    lines += [
        '',
        '## 백선 지수',
        '',
        LLMS_INDEX_DESC,
        '',
        f'업데이트: {updated_at} (KST)',
        '',
        '## Top 100 선물 목록',
        '',
    ]
    for rank, it in enumerate(items, 1):
        no = image_no(it)
        if no is None:
            continue
        floor = FLOOR_LABEL.get(it.get('floor'), it.get('floor') or '')
        brand = str(it.get('brand') or '').strip()
        name = str(it.get('name') or '').strip()
        price = str(it.get('price') or '').strip()
        lines.append(f'{rank}. **{brand}** {name} — {price} · {floor} · {gift_deeplink_url(no)}')
    return '\n'.join(lines) + '\n'


def _col_letter(n):
    """1-based 열 번호 → A, B, …, Z, AA, …"""
    s = ''
    while n > 0:
        n, r = divmod(n - 1, 26)
        s = chr(65 + r) + s
    return s


def build_realtime_rows(ranked, debug_items, now, prev_by_img):
    """실시간 지수 탭 값 배열 (헤더 + 전체 순위 — 노출 TOP 100 + 탈락 후보까지)."""
    rows = [list(REALTIME_HEADER)]
    for rank, it in enumerate(ranked, 1):
        no = it['sheet_no']
        d = debug_items[str(no)]
        p = prev_by_img.get(no)
        delta = (p['no'] - rank) if p and isinstance(p.get('no'), int) else None
        delta_txt = '' if delta is None else (f'+{delta}' if delta > 0 else str(delta))
        rows.append([
            rank,
            '노출' if rank <= TOP_N else '제외',
            delta_txt,
            no,
            d['floor'],
            d['brand'],
            d['name'],
            d['price'],
            d['ai_md'],
            d['trend'],
            d['gift_mentions'],
            d['affinity'],
            d['satisfaction'],
            d['momentum'],
            d['ext_total'],
            d['ga4_score'],
            d['score'],
            d['ga4_views'],
            d['ga4_clicks'],
            d['ga4_shares'],
            d['ga4_deeplinks'],
            d['ga4_e7d'],
            '' if d.get('momentum_delta24h') is None else d['momentum_delta24h'],
            d['mom_score'],
            d['blog_total'],
            d['cafe_gift_total'],
            d['blog_gift_total'],
            d['blog_gift_clean_est'],
            d['ad_filtered_count'],
            d['clean_sample_count'],
            f"{d['satisfaction_pct']:.1f}% ({d['pos_count']}/{d['neg_count']})",
            '' if d.get('raw_affinity_pct') is None else d['raw_affinity_pct'],
            now,
        ])
    return rows


def _sheets_api(token, method, url, body=None, timeout=30):
    data = json.dumps(body).encode('utf-8') if body is not None else None
    req = urllib.request.Request(
        url, data=data, method=method,
        headers={'Authorization': f'Bearer {token}', 'Content-Type': 'application/json', 'User-Agent': UA})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        raw = resp.read().decode('utf-8', errors='replace')
    return json.loads(raw) if raw else {}


def write_realtime_tab(sheet_id, tab, token, values):
    """실시간 지수 탭에 헤더 + 전체 순위 values를 기록한다 → (ok: bool, msg: str).

    · 시트를 읽을 수는 있지만 편집 권한이 없거나 Sheets API가 막혀 있으면 예외 대신 [warn] 후 False.
    · 필요하면 먼저 표(grid)의 열 수를 늘린다(기존 26열 → 헤더 길이 31열).
    """
    if not token:
        return False, '서비스 계정 토큰 없음'
    try:
        meta = _sheets_api(token, 'GET',
                           f'https://sheets.googleapis.com/v4/spreadsheets/{sheet_id}'
                           '?fields=sheets.properties(sheetId,title,gridProperties.columnCount)')
        props = None
        for sh in meta.get('sheets', []):
            pr = sh.get('properties', {})
            if pr.get('title') == tab:
                props = pr
                break
        if props is None:
            return False, f"탭 '{tab}'을(를) 찾지 못했습니다"
        width = len(values[0])
        col_count = int((props.get('gridProperties') or {}).get('columnCount') or 0)
        if col_count < width:
            _sheets_api(token, 'POST',
                        f'https://sheets.googleapis.com/v4/spreadsheets/{sheet_id}:batchUpdate',
                        {'requests': [{'updateSheetProperties': {
                            'properties': {'sheetId': props['sheetId'],
                                           'gridProperties': {'columnCount': width}},
                            'fields': 'gridProperties.columnCount'}}]})
        rng = urllib.parse.quote(f"'{tab}'!A1:{_col_letter(width)}{len(values)}", safe='')
        res = _sheets_api(token, 'PUT',
                          f'https://sheets.googleapis.com/v4/spreadsheets/{sheet_id}/values/{rng}'
                          '?valueInputOption=RAW',
                          {'values': values})
        return True, f"{res.get('updatedRange', rng)} · {res.get('updatedCells', 0)}셀"
    except urllib.error.HTTPError as e:
        detail = ''
        try:
            detail = e.read().decode('utf-8', errors='replace')[:200]
        except Exception:  # noqa: BLE001
            pass
        return False, f'HTTP {e.code}: {detail or e.reason}'
    except Exception as e:  # noqa: BLE001
        return False, f'{type(e).__name__}: {e}'


def _resolve_now(now_arg):
    """--now ('YYYY-MM-DD HH:MM' KST) 또는 현재 시각 → (표시 문자열, KST datetime)."""
    if now_arg:
        s = str(now_arg).strip()
        for fmt in ('%Y-%m-%d %H:%M', '%Y-%m-%d %H:%M:%S'):
            try:
                return s, dt.datetime.strptime(s, fmt).replace(tzinfo=KST)
            except ValueError:
                pass
        try:
            t = dt.datetime.fromisoformat(s)
            t = t if t.tzinfo is not None else t.replace(tzinfo=KST)
            return t.strftime('%Y-%m-%d %H:%M'), t
        except ValueError:
            pass
    t = dt.datetime.now(KST).replace(microsecond=0)
    return t.strftime('%Y-%m-%d %H:%M'), t


def main():
    ap = argparse.ArgumentParser(description='T2C 선물 백화점 시트 → top100.json 동기화')
    ap.add_argument('--sheet-json', help='시트1 rows JSON 파일 (로컬 검증용)')
    ap.add_argument('--score-json', help='평가 채점표 rows JSON 파일 (로컬 검증용)')
    ap.add_argument('--out', default='top100.json', help='출력 top100.json 경로')
    ap.add_argument('--sitemap-out', default=None, help='출력 gift-sitemap.xml 경로 (기본: --out 과 같은 디렉터리)')
    ap.add_argument('--llms-out', default=None, help='출력 llms.txt 경로 (기본: --out 과 같은 디렉터리)')
    ap.add_argument('--debug-out', default=None, help='출력 top100-debug.json 경로 (기본: --out 과 같은 디렉터리)')
    ap.add_argument('--prev', default='top100.json', help='이전 커밋 top100.json (rank_delta 계산 기준)')
    ap.add_argument('--compare', default=None, help='드라이런 비교 대상 (기본: --prev 파일)')
    ap.add_argument('--dry-run', action='store_true', help='파일을 쓰지 않고 현재 top100.json과 비교만')
    ap.add_argument('--now', help='updated_at 고정값 (예: "2026-12-20 18:46")')
    ap.add_argument('--allow-skip', action='store_true', help='시트 접근 불가 시 종료코드 0으로 안전 건너뛰기(CI용)')
    args = ap.parse_args()

    token = None
    if not (args.sheet_json and args.score_json):
        token = _sa_token([SHEETS_WRITE_SCOPE, GA4_SCOPE])
        if token:
            log('[info] 서비스 계정으로 시트 읽기')
        else:
            log('[info] 서비스 계정 시크릿 없음 → 공개 CSV export fallback 시도')

    try:
        sheet_rows = get_rows(SPREADSHEET_ID, SHEET_TAB, token, args.sheet_json)
        score_rows = get_rows(SPREADSHEET_ID, SCORE_TAB, token, args.score_json)
    except Exception as e:  # noqa: BLE001
        log(f'[error] {e}')
        if args.allow_skip:
            log('[skip] 시트에 접근할 수 없어 이번 동기화는 건너뜁니다.')
            return 0
        return 2

    weights = parse_weights(score_rows)
    score_map = parse_score_rows(score_rows, weights)
    sheet_items = parse_sheet1(sheet_rows)
    scored_items = [it for it in sheet_items if it['sheet_no'] in score_map]
    now, now_dt = _resolve_now(args.now)
    log(f'[info] 시트1 상품 {len(sheet_items)}개 / 채점표 점수행 {len(score_map)}개 / 가중치 '
        f'C6={weights["C6"]} D6={weights["D6"]} E6={weights["E6"]} F6={weights["F6"]} G6={weights["G6"]} '
        f'H6={weights["H6"]} I6={weights["I6"]}')

    # ── 백선 지수 v3 외부 데이터 48점 (6 / 6 / 14 / 15 + 24h 모멘텀 7) ────────────────────
    # 1) 층별 검색어트렌드 6 — 일 1회 캐시
    dl_raw = datalab_demand(sheet_items)
    trend_idx = _normalized_within_floor(dl_raw, sheet_items, scale=100.0)
    # 2) 블로그 전체 글 수(blog_raw) — 매시 "브랜드 제품명" · 점수 0점(선물친화도 분모 전용, 계속 조회)
    blog_raw = search_counts(sheet_items, 'blog')
    blog_idx = _normalized_within_floor(blog_raw, sheet_items, scale=1.0)  # debug 참고용
    # 3) 카페 선물 글 수 — 매시 "브랜드 제품명 선물" (층별 선물 언급량·선물친화도 원값)
    cafe_raw = search_counts(sheet_items, 'cafearticle')
    # 4) 블로그 선물 표본 100건 — 매시 "브랜드 제품명 선물" display=100 sort=sim (1품목 1회 호출)
    #    → 블로그 선물 클린 추정(선물 언급량·선물친화도) · 광고/추천모음글 필터 · 클린 만족도
    bg_raw = search_blog_gift_samples(sheet_items)
    sat = compute_satisfaction_metrics(sheet_items, bg_raw) if bg_raw else None
    aff = compute_affinity_index(sheet_items, blog_raw, cafe_raw, bg_raw) if blog_raw is not None else None
    # 5) 층별 선물 언급량 5 = 카페 선물 글 수 + 블로그 선물 클린 추정 수 (같은 층 안에서 정규화)
    gm_raw = {}
    if cafe_raw is not None or bg_raw is not None:
        for it in sheet_items:
            no = it['sheet_no']
            cg = int((cafe_raw or {}).get(no, 0) or 0)
            bge = float((bg_raw or {}).get(no, {}).get('blog_gift_clean_est', 0.0) or 0.0)
            gm_raw[no] = cg + bge
        gift_idx = _normalized_within_floor(gm_raw, sheet_items, scale=1.0)
    else:
        gift_idx = None
    # 참고 지표(점수 미반영): 쇼핑인사이트 일 1회 캐시 · SearchAd 주 1회 캐시
    shop_idx = shopping_insight_index(sheet_items)
    ext_idx = {
        'trend': trend_idx,
        'gift_mentions': gift_idx,
        'affinity': aff['index'] if aff else None,
        'satisfaction': sat['index'] if sat else None,
        'blog': blog_idx,  # 0점 · 참고 기록용 (선물친화도 분모는 blog_raw)
    }
    if dl_raw:
        log(f'[info] 검색어트렌드 원값: 비영 {sum(1 for v in dl_raw.values() if v)}/{len(dl_raw)} · '
            f'최대 {max(dl_raw.values()):.4f}')
    log(f'[info] 외부 48점(v3 · 6/6/14/15 + 모멘텀 7): 층별 트렌드(6)={"ON" if trend_idx else "OFF"} / '
        f'층별 선물 언급량(6)={"ON" if gift_idx else "OFF"} / 선물친화도(14)={"ON" if aff else "OFF"} / '
        f'클린 만족도(15)={"ON" if sat else "OFF"} / 층별 블로그(0·참고)={"ON" if blog_idx else "OFF"}')
    if aff:
        am = aff['meta']
        log(f'[info] 선물친화도: p0_raw={am["p0_raw"]} → p0={am["p0"]} · m={am["m"]} · '
            f'기준 blog>={am["prior_blog_min"]} ({am["prior_items"]}품목)')
    if sat:
        sm = sat['meta']
        log(f'[info] 클린 만족도: 표본 {sm["total_samples"]}건 · 광고 제외 {sm["total_ad_filtered"]}건 · '
            f'추천모음 제외 {sm.get("total_listicle_filtered", 0)}건 · '
            f'클린 {sm["total_clean_samples"]}건 · pos {sm["total_pos"]}/neg {sm["total_neg"]} · '
            f'경험적 평균 {sm["empirical_mean"]} → α={sm["alpha"]} β={sm["beta"]} · '
            f'상대점수화 0.45+0.55×pct → ×15점 (6.8~15.0)')
    log(f'[info] 참고(점수 미반영): 쇼핑인사이트={"ON" if shop_idx else "OFF"}')

    # 참고 지표(승인 공식 40점에는 미반영): SearchAd 키 연결 여부만 실측 확인
    sa_present = all(os.environ.get(k, '').strip() for k in (
        'NAVER_SEARCHAD_API_KEY', 'NAVER_SEARCHAD_SECRET', 'NAVER_SEARCHAD_CUSTOMER_ID'))
    sa_check = searchad_demand(sheet_items) if sa_present else None
    log(f'[info] 참고 SearchAd(점수 미반영): 키={"있음" if sa_present else "없음"} / '
        f'실측={"ON " + str(sum(1 for v in sa_check.values() if v > 0)) + "/" + str(len(sa_check)) + " 최대 " + format(max(sa_check.values()), ".4f") if sa_check else "OFF"}')

    # ── GA4 품목별 7일 참여도 (12점) ─────────────────────────────────────
    # GA4_PROPERTY_ID 없으면 스킵, 어떤 오류도 빌드 실패로 이어지지 않는다.
    ga4_property_id = os.environ.get('GA4_PROPERTY_ID', '').strip()
    ga4_meta = None
    ga4_events = {'events': {}, 'meta': None}
    ga4_idx, ga4_score_meta = ga4_item_score(scored_items, ga4_events)
    if ga4_property_id:
        if token:
            ga4_meta = ga4_report(ga4_property_id, token)
            # 품목별 7일 이벤트(gift_view·gift_click·gift_share·gift_deeplink_view) — customEvent:gift_id
            ga4_events = ga4_item_events(ga4_property_id, token, sheet_items)
            ga4_meta['item_events'] = ga4_events['meta']
            ga4_idx, ga4_score_meta = ga4_item_score(scored_items, ga4_events)
            log(f'[info] GA4 참여도(12점 · 품목별 7일): 품목 {ga4_score_meta["items"]} · E>0 {ga4_score_meta["nonzero"]} · '
                f'E합 {ga4_score_meta["total_E"]} · P95(E)={ga4_score_meta["p95_E"]} → 분모 {ga4_score_meta["denom"]} · '
                f'최고점 {round(GA4_WEIGHT * max(ga4_idx.values()), 2) if ga4_idx else 0}점')
            ga4_meta['score'] = ga4_score_meta
        else:
            log('[warn] GA4_PROPERTY_ID 있으나 서비스 계정 토큰 없음 → GA4 스킵(전 품목 바닥값)')
    else:
        log('[info] GA4_PROPERTY_ID 미설정 → GA4 호출 스킵(전 품목 바닥값)')

    # ── 24h 언급 모멘텀 (7점) — data/history_cache.json ─────────────────
    history = history_cache_load()
    mom_idx, mom_meta = compute_momentum(scored_items, bg_raw, history, now_dt)
    log(f'[info] 24h 언급 모멘텀(7점): 매칭 스냅샷={mom_meta["matched_ts"]} (gap {mom_meta["gap_hours"]}h) · '
        f'Δ24h>0 {mom_meta["nonzero_delta"]}/{mom_meta["matched"]} · carry-forward {mom_meta["carried"]} · '
        f'P95(Δ24h)={mom_meta["p95_delta24h"]} → 분모 {mom_meta["denom"]}')

    items, ranked = build_items(sheet_items, score_map, weights, ext_idx, ga4_idx=ga4_idx,
                                momentum_idx=mom_idx, momentum_meta=mom_meta)
    if not items:
        log('[error] 시트1에서 상품을 읽지 못했습니다.')
        return 1

    # rank_delta: 이전 커밋 대비
    prev_path = args.prev
    prev_by_img = {}
    if os.path.exists(prev_path):
        try:
            prev = json.load(open(prev_path, encoding='utf-8'))
            for p in prev.get('items', []):
                n = image_no(p)
                if n is not None:
                    prev_by_img[n] = p
        except Exception as e:  # noqa: BLE001
            log(f'[warn] 이전 top100.json 읽기 실패({prev_path}): {e}')

    out_items = []
    for i, it in enumerate(items, 1):
        p = prev_by_img.get(it['sheet_no'])
        delta = (p['no'] - i) if p and isinstance(p.get('no'), int) else None
        out_items.append({
            'no': i,
            'floor': it['floor'],
            'brand': it['brand'],
            'name': it['name'],
            'price': it['price'],
            'score': it['_final_disp'],
            'sheet_rank': it['_O'],
            'rank_delta': delta,
            'stock_status': it['stock_status'],
            'url': it['url'],
            'comment': it['comment'],
            'tip': it['tip'],
            'updated_at': now,
            'image': it['image'],
        })

    # 감사용 debug 블록 — 전체 품목(제외 후보 포함)의 v3 구성점수·모멘텀·GA4·필터·만족도 원값
    events_by_no = ga4_events.get('events') or {}
    debug_items = {}
    for rank, it in enumerate(ranked, 1):
        no = it['sheet_no']
        bgs = (sat['items'].get(no) if sat else None) or (bg_raw or {}).get(no) or {}
        af = (aff['items'].get(no) if aff else None) or {}
        ev = events_by_no.get(no) or {}
        debug_items[str(no)] = {
            'rank': rank,
            'excluded': rank > TOP_N,
            'floor': it['floor'],
            'brand': it['brand'],
            'name': it['name'],
            'price': it['price'],
            'ai_md': it['_ai'],
            'trend': it['_comp']['trend'],
            'gift_mentions': it['_comp']['gift_mentions'],
            'affinity': it['_comp']['affinity'],
            'satisfaction': it['_comp']['satisfaction'],
            'momentum': it['_comp']['momentum'],
            'blog': it['_comp']['blog'],
            'ext_total': round(it['_ext_exact'], 2),
            'momentum_delta24h': it['_mom_delta'],
            'momentum_carried': it['_mom_carried'],
            'mom_score': it['_comp']['momentum'],
            'ga4_e7d': round(ga4_event_value(ev), 3),
            'ga4_index': it['_ga4_index'],
            'ga4_score': it['_ga4_pts'],
            'pre_ga4_score': it['_pre_ga4'],
            'final_score': it['_final'],
            'score': it['_final_disp'],
            'ga4_views': int(ev.get('views', 0) or 0),
            'ga4_clicks': int(ev.get('clicks', 0) or 0),
            'ga4_shares': int(ev.get('shares', 0) or 0),
            'ga4_deeplinks': int(ev.get('deeplinks', 0) or 0),
            'blog_total': int(af.get('blog_total', (blog_raw or {}).get(no, 0) or 0)),
            'cafe_gift_total': int((cafe_raw or {}).get(no, 0) or 0),
            'gift_mentions_raw': round(float(gm_raw.get(no, 0.0) or 0.0), 2),
            'blog_gift_total': int(bgs.get('total', 0) or 0),
            'blog_gift_clean_est': float(bgs.get('blog_gift_clean_est', 0.0) or 0.0),
            'sample_count': int(bgs.get('sample_count', 0) or 0),
            'ad_filtered_count': int(bgs.get('ad_filtered_count', 0) or 0),
            'listicle_filtered_count': int(bgs.get('listicle_filtered_count', 0) or 0),
            'clean_sample_count': int(bgs.get('clean_sample_count', 0) or 0),
            'pos_count': int(bgs.get('pos_count', 0) or 0),
            'neg_count': int(bgs.get('neg_count', 0) or 0),
            'satisfaction_rate': float(bgs.get('satisfaction_rate', 0.0) or 0.0),
            'satisfaction_pct': float(bgs.get('satisfaction_pct', 0.0) or 0.0),
            'satisfaction_percentile': float(bgs.get('satisfaction_percentile', 0.0) or 0.0),
            'satisfaction_index': float(bgs.get('satisfaction_index', 0.0) or 0.0),
            'raw_affinity_pct': af.get('raw_affinity_pct'),
            'smoothed_affinity_pct': af.get('smoothed_affinity_pct'),
        }
    # 감사용 debug 블록은 공개 top100.json에서 분리해 top100-debug.json으로 저장 (widget.js·WPCode 미사용 → 공개 JSON 경량화)
    debug_block = {
        'formula': '백선 지수 v3 = AI MD(40) + 외부 데이터(48: 층별 검색어트렌드 6 · 층별 선물 언급량 6 · 선물친화도 14 · 클린 만족도 15 · 24h 언급 모멘텀 7) + GA4 참여도(12: E = 1.0·view + 2.5·deeplink + 3.0·click + 4.0·share → 12 × min(1, ln(1+E+4.0)/ln(1+max(45.0,P95(E))+4.0))) · 층별 블로그 후기량은 0점(선물친화도 분모 전용)',
        'weights': {'ai_md': float(AI_MD_WEIGHT), 'trend': EXT_WEIGHTS['trend'], 'gift_mentions': EXT_WEIGHTS['gift_mentions'],
                    'affinity': EXT_WEIGHTS['affinity'], 'satisfaction': EXT_WEIGHTS['satisfaction'],
                    'blog': EXT_WEIGHTS['blog'], 'momentum': MOMENTUM_WEIGHT, 'ga4': GA4_WEIGHT},
        'ext_weights': EXT_WEIGHTS,
        'momentum_weight': MOMENTUM_WEIGHT,
        'ga4_weight': GA4_WEIGHT,
        'momentum': mom_meta,
        'blog_gift_display': BLOG_GIFT_DISPLAY,
        'affinity': aff['meta'] if aff else None,
        'satisfaction': sat['meta'] if sat else None,
        'filters': {'ad': AD_FILTER_RE.pattern, 'listicle': LISTICLE_FILTER_RE.pattern,
                    'pos': POS_RE.pattern, 'neg': NEG_RE.pattern},
        'ga4': ga4_meta,
        'sources': {
            'datalab_fetched_at': _cache_fetched_at('datalab_cache.json'),
            'blog_fetched_at': _cache_fetched_at('blog_cache.json'),
            'cafe_fetched_at': _cache_fetched_at('cafe_cache.json'),
            'blog_gift_fetched_at': _cache_fetched_at('blog_gift_cache.json'),
            'shopping_fetched_at': _cache_fetched_at('shopping_cache.json'),
            'searchad_fetched_at': _cache_fetched_at('searchad_cache.json'),
        },
        'excluded': [
            {'sheet_no': it['sheet_no'], 'brand': it['brand'], 'name': it['name'],
             'score': it['_final_disp']} for it in ranked[TOP_N:]
        ],
        'items': debug_items,
    }
    out = {
        'updated_at': now,
        'index_version': 'v3',
        'items': out_items,
        'debug': debug_block,
    }
    public_out = {
        'updated_at': now,
        'index_version': 'v3',
        'items': out_items,
    }
    debug_out = {
        'updated_at': now,
        'index_version': 'v3',
        'debug': debug_block,
    }

    log(f'[info] 빌드 완료: {len(out_items)}개 · updated_at={now} · '
        f'외부점수 {"NAVER HUB v3 실측" if any(ext_idx.get(k) for k in EXT_SCORED_KEYS) else "시트 임시값 유지"}')

    if args.dry_run:
        cmp_path = args.compare or prev_path
        report = compare(out, cmp_path)
        print(json.dumps(report, ensure_ascii=False, indent=1))
        return 0

    os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
    with open(args.out, 'w', encoding='utf-8') as f:
        json.dump(public_out, f, ensure_ascii=False, indent=1)
    log(f'[info] 저장: {args.out} ({os.path.getsize(args.out)} B · debug 블록 제외)')

    # 감사용 debug 블록은 별도 top100-debug.json으로 분리 (widget.js·WPCode·sync 모두 top100.json의 debug를 읽지 않음)
    out_dir = os.path.dirname(os.path.abspath(args.out))
    debug_out_path = args.debug_out or os.path.join(out_dir, 'top100-debug.json')
    with open(debug_out_path, 'w', encoding='utf-8') as f:
        json.dump(debug_out, f, ensure_ascii=False, indent=1)
    log(f'[info] 저장: {debug_out_path} ({os.path.getsize(debug_out_path)} B)')

    # ── 같은 시점에 gift-sitemap.xml · llms.txt 자동 생성 (top100.json 과 동일 항목/순서) ──
    sitemap_out = args.sitemap_out or os.path.join(out_dir, 'gift-sitemap.xml')
    llms_out = args.llms_out or os.path.join(out_dir, 'llms.txt')
    date_str = now[:10] if re.match(r'^\d{4}-\d{2}-\d{2}', now or '') else dt.datetime.now(KST).strftime('%Y-%m-%d')
    sitemap_xml = build_sitemap_xml(out_items, date_str)
    llms_txt = build_llms_txt(out_items, now)
    with open(sitemap_out, 'w', encoding='utf-8') as f:
        f.write(sitemap_xml)
    with open(llms_out, 'w', encoding='utf-8') as f:
        f.write(llms_txt)
    n_locs = sitemap_xml.count('<loc>')
    log(f'[info] 저장: {sitemap_out} ({n_locs} URL · lastmod={date_str}) · {llms_out} ({len(out_items)}개 목록)')
    # GitHub Actions 에서는 생성 파일을 git index 에도 올려, 이어지는 워크플로의 'Commit & push' 스텝이 함께 커밋하게 한다
    # (워크플로 파일에 workflows 권한이 없어 'git add' 목록을 직접 고치지 못한 데 따른 처리 — 실패해도 빌드는 계속)
    if os.environ.get('GITHUB_ACTIONS') == 'true':
        try:
            rels = [os.path.relpath(p, os.getcwd()) for p in (debug_out_path, sitemap_out, llms_out)]
            r = subprocess.run(['git', 'add', '--'] + rels, capture_output=True, text=True)
            if r.returncode == 0:
                log(f'[info] git add 완료: {rels}')
            else:
                log(f'[warn] git add 실패(무시하고 계속): {r.stderr.strip()}')
        except Exception as e:  # noqa: BLE001
            log(f'[warn] git add 실패(무시하고 계속): {type(e).__name__}: {e}')

    # ── history_cache.json 갱신 (48h 롤링 · 최대 24스냅샷) — 로컬 JSON 검증 모드에서는 건너뜀 ──
    if args.sheet_json and args.score_json:
        log('[info] history_cache 갱신 스킵(로컬 JSON 검증 모드)')
    else:
        try:
            new_hist = history_cache_append(history, now_dt, scored_items, bg_raw, ga4_events, mom_idx)
            hpath = history_cache_save(new_hist)
            hsize = os.path.getsize(hpath)
            log(f'[info] history_cache 갱신: {len(new_hist["snapshots"])}스냅샷 · {hsize} B → {hpath}'
                f'{" [warn 100KB 초과]" if hsize >= 100 * 1024 else ""}')
        except Exception as e:  # noqa: BLE001
            log(f'[warn] history_cache 갱신 실패(무시하고 계속): {type(e).__name__}: {e}')

    # ── 실시간 지수 탭 자동 기록 (실패해도 [warn]만 남기고 빌드는 성공) ──────────
    if args.sheet_json and args.score_json:
        log('[info] 실시간 지수 탭 기록 스킵(로컬 JSON 검증 모드)')
    else:
        try:
            rt_values = build_realtime_rows(ranked, debug_items, now, prev_by_img)
            ok, msg = write_realtime_tab(SPREADSHEET_ID, REALTIME_TAB, token, rt_values)
            if ok:
                log(f'[info] 실시간 지수 탭 기록 완료: {len(rt_values) - 1}행 × {len(REALTIME_HEADER)}열 → {msg}')
            else:
                log(f'[warn] 실시간 지수 탭 기록 실패(무시하고 계속): {msg}')
        except Exception as e:  # noqa: BLE001
            log(f'[warn] 실시간 지수 탭 기록 실패(무시하고 계속): {type(e).__name__}: {e}')
    return 0


def compare(new, cmp_path):
    """드라이런 비교 리포트: 새 빌드 vs 현재 라이브 top100.json."""
    rep = {'compare_against': cmp_path, 'exists': os.path.exists(cmp_path)}
    if not os.path.exists(cmp_path):
        rep['error'] = '비교 대상 파일이 없습니다.'
        return rep
    old = json.load(open(cmp_path, encoding='utf-8'))
    old_items = old.get('items', [])
    new_items = new.get('items', [])
    old_by_img = {image_no(p): p for p in old_items}
    new_by_img = {image_no(p): p for p in new_items}
    fields = ['no', 'floor', 'brand', 'name', 'price', 'score', 'sheet_rank', 'rank_delta',
              'stock_status', 'url', 'comment', 'tip']
    match = {f: 0 for f in fields}
    diff_examples = {f: [] for f in fields}
    for n, it in new_by_img.items():
        o = old_by_img.get(n)
        if not o:
            continue
        for f in fields:
            if o.get(f) == it.get(f):
                match[f] += 1
            elif len(diff_examples[f]) < 5:
                diff_examples[f].append({'sheet_no': n, 'old': str(o.get(f))[:64], 'new': str(it.get(f))[:64]})
    # 순서 일치(no 기준)
    order_same = [image_no(p) for p in old_items] == [image_no(p) for p in new_items]
    rep.update({
        'old_items': len(old_items),
        'new_items': len(new_items),
        'same_item_set': set(old_by_img) == set(new_by_img),
        'same_order': order_same,
        'field_match_counts': match,
        'field_mismatch_counts': {f: len(new_by_img) - match[f] - len(set(old_by_img) - set(new_by_img)) for f in fields},
        'diff_examples': {f: v for f, v in diff_examples.items() if v},
        'new_updated_at': new.get('updated_at'),
        'old_updated_at': old.get('updated_at'),
        'identical_fields_except_updated_at': all(
            match[f] == len(new_by_img) for f in fields if f != 'rank_delta' and f != 'sheet_rank' and f != 'tip' and f != 'name'),
    })
    return rep


if __name__ == '__main__':
    sys.exit(main())
