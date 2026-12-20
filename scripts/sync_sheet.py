#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""T2C 선물 백화점 — 구글 시트(`시트1` + `평가 채점표`) → top100.json 자동 동기화.

동작 개요
  1) 시트 읽기
     - GOOGLE_SHEETS_CREDENTIALS_JSON(서비스 계정)이 있으면 Sheets API로 읽기
     - 없거나 실패하면 공개 시트 CSV export(gviz)로 fallback (시트가 '링크가 있는 모든 사용자 보기'일 때)
     - 로컬 검증용: --sheet-json / --score-json 파일로 대체 가능
  2) 점수 계산
     - AI MD 60점: 완성도(C6)·선물의 매력(D6)·수령 안전성(E6)·가격 납득도(F6) 가중치(채점표 6행에서 읽음)
       · 가격 납득도(H열)가 비어 있으면 앞 세 항목만으로 60점 만점 환산
       · 품절(시트1 K열 '현재 (일시)품절/판매정지')은 -1.5점
     - 외부 데이터 40점 (관심도 H6 + 수요 추이 I6)
       · GA4_PROPERTY_ID + 서비스 계정 → GA4 Realtime API(최근 30분 page_view·click 이벤트)
       · NAVER_DATALAB_CLIENT_ID/SECRET → 네이버 검색어 트렌드 (일 1회 캐시 data/datalab_cache.json)
         · 1순위: NAVER API HUB(NCP) https://naverapihub.apigw.ntruss.com/search-trend/v1/search
           헤더 X-NCP-APIGW-API-KEY-ID / X-NCP-APIGW-API-KEY (2026-07-31 이관, 신규 키는 이쪽만)
         · HUB가 401/403/404면 기존 개발자센터 https://openapi.naver.com/v1/datalab/search로 1회 fallback
           헤더 X-Naver-Client-Id / X-Naver-Client-Secret (2027-06-30 지원 종료 예정)
       · NAVER_SEARCHAD_API_KEY/SECRET/CUSTOMER_ID → 네이버 검색광고 키워드도구 (주 1회 캐시 data/searchad_cache.json)
       · 키가 없는 항목은 채점표의 기존 임시 외부 데이터 점수(J열/K열)를 그대로 유지
  3) 출력
     - top100.json: score 내림차순(동점은 타이브레이커 N), 이전 커밋 대비 rank_delta,
       updated_at KST, comment=시트1 P열, tip=시트1 O열, url=시트1 L열, floor=1F/2F/3F
     - 영구 규칙: 점수 내림차순 상위 TOP_N(100)개만 노출 (그 아래는 제외)
     - --dry-run: 파일을 쓰지 않고 현재 top100.json과 필드별 일치 리포트만 출력
"""
import argparse
import csv
import datetime as dt
import hashlib
import hmac
import io
import json
import math
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from decimal import Decimal, ROUND_HALF_UP, InvalidOperation

SPREADSHEET_ID = os.environ.get('T2C_GIFT_SHEET_ID', '1kWo2dsiHDkydj7aZOcT1-mLjqElkh9y2X1opdtaEHtA')
SHEET_TAB = os.environ.get('T2C_GIFT_SHEET_TAB', '시트1')
SCORE_TAB = os.environ.get('T2C_GIFT_SCORE_TAB', '평가 채점표')
IMAGE_BASE = os.environ.get('T2C_GIFT_IMAGE_BASE', 'https://t2c-gift.pages.dev/images')
CACHE_DIR = os.environ.get('T2C_GIFT_CACHE_DIR', 'data')
KST = dt.timezone(dt.timedelta(hours=9))
UA = 'Mozilla/5.0 (compatible; t2c-gift-sync/1.0)'
TOP_N = 100  # '상위 100개만 노출' 영구 규칙 — 정렬 후 이 개수만큼만 발행

FLOOR_MAP = {'1F Daily': '1F', '2F Story': '2F', '3F Moment': '3F'}
SHEETS_SCOPE = 'https://www.googleapis.com/auth/spreadsheets.readonly'
GA4_SCOPE = 'https://www.googleapis.com/auth/analytics.readonly'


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


def ga4_interest(items, token, property_id):
    """GA4 Realtime (최근 30분) → {sheet_no: index 0..1} / 실패·미설정이면 None."""
    if not (token and property_id):
        return None
    try:
        base = f'https://analyticsdata.googleapis.com/v1beta/properties/{property_id}:runRealtimeReport'
        hdr = {'Authorization': f'Bearer {token}', 'Content-Type': 'application/json'}
        body1 = {'metrics': [{'name': 'eventCount'}], 'dimensions': [{'name': 'eventName'}]}
        r1 = http_json(base, 'POST', hdr, json.dumps(body1).encode())
        views = 0.0
        clicks_total = 0.0
        for row in r1.get('rows', []):
            name = row['dimensionValues'][0]['value']
            val = float(row['metricValues'][0]['value'])
            if name in ('page_view', 'screen_view'):
                views += val
            elif name in ('click', 'outbound_click', 't2c_detail_click'):
                clicks_total += val
        # '자세히 보기' 클릭: linkUrl 차원으로 상품별 매칭
        item_clicks = {}
        try:
            body2 = {
                'metrics': [{'name': 'eventCount'}],
                'dimensions': [{'name': 'eventName'}, {'name': 'linkUrl'}],
                'dimensionFilter': {'filter': {
                    'fieldName': 'eventName',
                    'stringFilter': {'value': 'click', 'matchType': 'EXACT'}}},
            }
            r2 = http_json(base, 'POST', hdr, json.dumps(body2).encode())
            rows2 = r2.get('rows', [])
            key_map = {}
            for it in items:
                if it.get('url'):
                    key_map[_url_key(it['url'])] = it['sheet_no']
            for row in rows2:
                link = row['dimensionValues'][1]['value'].strip().lower()
                if not link:
                    continue
                val = float(row['metricValues'][0]['value'])
                for k, sheet_no in key_map.items():
                    if link.startswith(k) or k in link:
                        item_clicks[sheet_no] = item_clicks.get(sheet_no, 0.0) + val
                        break
        except Exception as e:  # noqa: BLE001
            log(f'[warn] GA4 linkUrl 클릭 조회 실패(전체 트래픽만 반영): {e}')
        global_share = min(1.0, math.log1p(views + 3.0 * clicks_total) / math.log1p(200.0))
        out = {}
        for it in items:
            c = item_clicks.get(it['sheet_no'], 0.0)
            click_share = min(1.0, math.log1p(c) / math.log1p(10.0))
            out[it['sheet_no']] = round(0.5 * global_share + 0.5 * click_share, 4)
        return out
    except Exception as e:  # noqa: BLE001
        log(f'[warn] GA4 Realtime 조회 실패 → 시트 임시 관심도 유지: {e}')
        return None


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
    """네이버 검색광고 키워드도구 월간 검색수 → {sheet_no: index 0..1}. 주 1회 캐시."""
    key = os.environ.get('NAVER_SEARCHAD_API_KEY', '').strip()
    secret = os.environ.get('NAVER_SEARCHAD_SECRET', '').strip()
    cust = os.environ.get('NAVER_SEARCHAD_CUSTOMER_ID', '').strip()
    if not (key and secret and cust):
        return None
    cached, path = _cache_load('searchad_cache.json', 7 * 24 * 3600)
    if cached and cached.get('items'):
        log(f'[info] searchad 캐시 사용 ({cached.get("fetched_at")})')
        return {int(k): v for k, v in cached['items'].items()}
    try:
        out = {}
        uri = '/keywordstool'
        brands = [(it['sheet_no'], it['brand'].strip()) for it in items if it['brand'].strip()]
        by_brand = {}
        for i in range(0, len(brands), 5):
            chunk = brands[i:i + 5]
            ts = str(int(time.time() * 1000))
            sig = hmac.new(secret.encode('utf-8'), f'{ts}.GET.{uri}'.encode('utf-8'), hashlib.sha256).hexdigest()
            q = urllib.parse.urlencode({'hintKeywords': ','.join(b for _, b in chunk), 'showDetail': '1'})
            req = urllib.request.Request(
                f'https://api.searchad.naver.com{uri}?{q}', method='GET',
                headers={'X-Timestamp': ts, 'X-API-KEY': key, 'X-CUSTOMER-ID': cust,
                         'X-Signature': sig, 'User-Agent': UA})
            with urllib.request.urlopen(req, timeout=30) as resp:
                res = json.loads(resp.read().decode('utf-8', errors='replace'))
            for kw in res.get('keywordList', []):
                name = str(kw.get('relKeyword', '')).replace(' ', '').lower()
                pc = kw.get('monthlyPcQcCnt', 0)
                mo = kw.get('monthlyMobileQcCnt', 0)
                def _n(x):
                    return 0 if isinstance(x, str) and '<' in x else (int(x) if str(x).isdigit() else 0)
                vol = _n(pc) + _n(mo)
                by_brand.setdefault(name, vol)
            time.sleep(0.2)
        for no, brand in brands:
            vol = by_brand.get(brand.replace(' ', '').lower(), 0)
            out[no] = round(min(1.0, math.log1p(vol) / math.log1p(30000.0)), 4)
        _cache_save(path, {'fetched_at': dt.datetime.now(KST).isoformat(timespec='seconds'),
                           'source': 'naver_searchad', 'items': {str(k): v for k, v in out.items()}})
        return out
    except Exception as e:  # noqa: BLE001
        log(f'[warn] 네이버 검색광고 실패 → 시트 임시 수요 추이 유지: {e}')
        if cached:
            return {int(k): v for k, v in cached['items'].items()}
        return None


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
    w = {'C6': Decimal(15), 'D6': Decimal(20), 'E6': Decimal(15), 'F6': Decimal(10),
         'G6': Decimal(60), 'H6': Decimal(20), 'I6': Decimal(20), 'J6': Decimal(40)}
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
            'floor': floor,
            'url': url,
            'comment': str(row[15]).strip() if len(row) > 15 else '',
            'tip': str(row[14]).strip() if len(row) > 14 else '',
            'stock_status': 'soldout' if soldout else 'in_stock',
        })
    return items


# ────────────────────────────── 점수 계산 & 빌드 ──────────────────────────────
def build_items(sheet_items, score_map, weights, interest_idx, demand_idx):
    """interest_idx / demand_idx: {sheet_no: 0..1} 또는 None → 채점표 임시값 유지."""
    d = weights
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
        ai_pts = round1(ai)

        # 관심도 (H6)
        if interest_idx is not None and no in interest_idx:
            interest_exact = Decimal(str(interest_idx[no])) * d['H6']
            interest_src = 'ga4'
        else:
            J = sc['J'] if sc['J'] is not None else Decimal(1)
            interest_exact = (J - 1) / 4 * d['H6']
            interest_src = 'sheet'
        # 수요 추이 (I6)
        if demand_idx is not None and no in demand_idx:
            demand_exact = Decimal(str(demand_idx[no])) * d['I6']
            demand_src = 'naver'
        else:
            K = sc['K'] if sc['K'] is not None else Decimal(1)
            demand_exact = (K - 1) / 4 * d['I6']
            demand_src = 'sheet'

        ext_exact = interest_exact + demand_exact
        ext_pts = round1(ext_exact)
        score = ai_pts + ext_pts
        # 타이브레이커 N: 종합 + 가격납득도*0.001 + AI소계*0.00001 - No*0.0000001
        tie = (ai + ext_exact) + F * Decimal('0.001') + ai * Decimal('0.00001') - Decimal(no) * Decimal('0.0000001')

        out.append({
            'sheet_no': no,
            'floor': it['floor'],
            'brand': it['brand'],
            'name': it['name'],
            'price': it['price'],
            'score': float(score),
            '_score': score,
            '_tie': tie,
            '_O': sc['O'],
            'stock_status': it['stock_status'],
            'url': it['url'],
            'comment': it['comment'],
            'tip': it['tip'],
            'image': f'{IMAGE_BASE}/{no:02d}.webp',
            '_src': f'{interest_src}+{demand_src}',
        })
    # 정렬: score desc → (채점표 전체순위 O asc) → 타이브레이커 N desc → No asc
    out.sort(key=lambda x: (-x['_score'], x['_O'], -x['_tie'], x['sheet_no']))
    # 영구 규칙: 상위 TOP_N(100)개만 노출
    if len(out) > TOP_N:
        dropped = ', '.join(f'No.{x["sheet_no"]} {x["brand"]} {x["name"]} ({float(x["_score"]):.1f}점)' for x in out[TOP_N:])
        log(f'[info] TOP {TOP_N} 상한 적용: 전체 {len(out)}개 중 {len(out) - TOP_N}개 제외 → {dropped}')
    return out[:TOP_N]


def image_no(it):
    m = re.search(r'/(\d+)\.webp', str(it.get('image', '')))
    return int(m.group(1)) if m else None


def main():
    ap = argparse.ArgumentParser(description='T2C 선물 백화점 시트 → top100.json 동기화')
    ap.add_argument('--sheet-json', help='시트1 rows JSON 파일 (로컬 검증용)')
    ap.add_argument('--score-json', help='평가 채점표 rows JSON 파일 (로컬 검증용)')
    ap.add_argument('--out', default='top100.json', help='출력 top100.json 경로')
    ap.add_argument('--prev', default='top100.json', help='이전 커밋 top100.json (rank_delta 계산 기준)')
    ap.add_argument('--compare', default=None, help='드라이런 비교 대상 (기본: --prev 파일)')
    ap.add_argument('--dry-run', action='store_true', help='파일을 쓰지 않고 현재 top100.json과 비교만')
    ap.add_argument('--now', help='updated_at 고정값 (예: "2026-12-20 18:46")')
    ap.add_argument('--allow-skip', action='store_true', help='시트 접근 불가 시 종료코드 0으로 안전 건너뛰기(CI용)')
    args = ap.parse_args()

    token = None
    if not (args.sheet_json and args.score_json):
        token = _sa_token([SHEETS_SCOPE, GA4_SCOPE])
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
    log(f'[info] 시트1 상품 {len(sheet_items)}개 / 채점표 점수행 {len(score_map)}개 / 가중치 '
        f'C6={weights["C6"]} D6={weights["D6"]} E6={weights["E6"]} F6={weights["F6"]} G6={weights["G6"]} '
        f'H6={weights["H6"]} I6={weights["I6"]}')

    # 외부 데이터 (키 없으면 None → 시트 임시값 유지)
    ga4_prop = os.environ.get('GA4_PROPERTY_ID', '').strip()
    interest_idx = ga4_interest(sheet_items, token, ga4_prop) if ga4_prop else None
    dl = datalab_demand(sheet_items)
    sa = searchad_demand(sheet_items)
    demand_idx = None
    if dl or sa:
        demand_idx = {}
        for it in sheet_items:
            vals = [v[it['sheet_no']] for v in (dl, sa) if v and it['sheet_no'] in v]
            demand_idx[it['sheet_no']] = sum(vals) / len(vals) if vals else 0.0
    log(f'[info] 외부 데이터: GA4={"ON" if interest_idx else "OFF(시트 임시 유지)"} / '
        f'DataLab={"ON" if dl else "OFF"} / SearchAd={"ON" if sa else "OFF"} '
        f'→ 수요추이={"ON" if demand_idx else "OFF(시트 임시 유지)"}')

    items = build_items(sheet_items, score_map, weights, interest_idx, demand_idx)
    if not items:
        log('[error] 시트1에서 상품을 읽지 못했습니다.')
        return 1

    now = args.now or dt.datetime.now(KST).strftime('%Y-%m-%d %H:%M')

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
            'score': round(float(it['_score']), 1),
            'sheet_rank': it['_O'],
            'rank_delta': delta,
            'stock_status': it['stock_status'],
            'url': it['url'],
            'comment': it['comment'],
            'tip': it['tip'],
            'updated_at': now,
            'image': it['image'],
        })
    out = {'updated_at': now, 'items': out_items}

    log(f'[info] 빌드 완료: {len(out_items)}개 · updated_at={now} · '
        f'외부점수 {"GA4/네이버 반영" if (interest_idx or demand_idx) else "시트 임시값 유지"}')

    if args.dry_run:
        cmp_path = args.compare or prev_path
        report = compare(out, cmp_path)
        print(json.dumps(report, ensure_ascii=False, indent=1))
        return 0

    os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
    with open(args.out, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    log(f'[info] 저장: {args.out}')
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
