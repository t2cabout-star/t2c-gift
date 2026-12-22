# T2C 선물 백화점 자동 동기화 (sync_sheet.py + GitHub Actions)

매 짝수 시 정각(`cron: '0 */2 * * *'`)에 구글 시트 **`시트1`**(상품·설명·링크) + **`평가 채점표`**(점수)를 읽어
`top100.json`을 다시 만들고, **실제로 바뀐 게 있을 때만** 커밋·푸시합니다.
Cloudflare Pages는 `main` 푸시를 자동 배포하므로 변경이 생기면 실사이트 `https://text2context.com/gift/`도 함께 갱신됩니다.

---

## 1분 설정 가이드 (이용호 님이 스위치 켜기 위해 필요한 최소 설정)

GitHub 저장소 `t2cabout-star/t2c-gift` → **Settings ▸ Secrets and variables ▸ Actions ▸ New repository secret**

### 필수 (없으면 동기화가 건너뛰어집니다 — 오류는 나지 않음)
시트가 현재 비공개(공개 CSV export 401 확인)라서 **둘 중 하나**가 꼭 필요합니다.

| 방법 | 할 일 |
|---|---|
| **A. 서비스 계정 (권장)** | ① Google Cloud에서 서비스 계정 생성 → JSON 키 다운로드<br>② 그 JSON 전체를 시크릿 **`GOOGLE_SHEETS_CREDENTIALS_JSON`** 에 붙여넣기<br>③ 서비스 계정 이메일(`...@....iam.gserviceaccount.com`)을 구글 시트 **공유(뷰어)** 에 추가 |
| **B. 공개 시트 fallback** | 구글 시트 → 공유 ▸ **링크가 있는 모든 사용자 보기(뷰어)** 로 변경<br>(시크릿 없이 CSV export로 읽음. 단, 시트가 공개되므로 민감 내용이 없는지 확인) |

### 선택 (외부 데이터 40점 — 없으면 시트의 임시 J·K값을 그대로 유지)
| 시크릿 | 쓰임 | 추가 준비 |
|---|---|---|
| `NAVER_DATALAB_CLIENT_ID`, `NAVER_DATALAB_CLIENT_SECRET` | NAVER API HUB 실측 (**같은 키 1쌍, 0원**)<br>· 층별 검색어트렌드 5점 (`data/datalab_cache.json` · 24h)<br>· 층별 블로그 후기량 0점 — 선물친화도 분모(블로그 전체 글 수) 전용 (`data/blog_cache.json` · 50분)<br>· 카페 선물 글 수 — 층별 선물 언급량 5점·선물친화도 15점 (`data/cafe_cache.json` · 50분)<br>· 블로그 선물 표본 100건 — 선물 언급량·클린 만족도 15점 (`data/blog_gift_cache.json` · 50분)<br>· 쇼핑인사이트 (`data/shopping_cache.json` · 24h) — **참고 지표, 점수 미반영** | ncloud.com ▸ NAVER API HUB에서 Application 등록(검색어트렌드·쇼핑인사이트·블로그·카페 사용 체크) 후 Client ID/Secret을 이 두 시크릿에 저장 |
| `NAVER_SEARCHAD_API_KEY`, `NAVER_SEARCHAD_SECRET`, `NAVER_SEARCHAD_CUSTOMER_ID` | 네이버 검색광고 키워드도구 월간 검색수 — **참고 지표(점수 미반영)** | searchad.naver.com ▸ 도구 ▸ API 사용관리. 결과는 `data/searchad_cache.json`에 **주 1회** 캐시 |
| `GA4_PROPERTY_ID` | GA4 Data API **실호출 + GA4 가점(최대 +5.0점)**: 최근 7일 `gift_view`·`gift_click`·`gift_share`·`gift_deeplink_view`(`runReport`, 품목별은 `customEvent:gift_id`) + 실시간 30분(`runRealtimeReport`) → `GA4 관심도 지수(0~1)` → `ga4_bonus = round(min(5.0, 지수 × 5.0), 2)` · 최종 점수 `min(100.0, v2 점수 + ga4_bonus)` · 로그와 `top100-debug.json` `debug.ga4`/`debug.items`에 기록. 실패해도 `[warn]`만 찍고 빌드는 계속 | GA4 속성 ID(`545845727`) + `GOOGLE_SHEETS_CREDENTIALS_JSON` 서비스 계정에 해당 속성 뷰어 권한. 품목별 이벤트는 GA4 관리 ▸ 맞춤 정의에 `gift_id`(범위: 이벤트) 등록 시부터 값이 잡힘(미등록이면 0) |
| (시트 편집) `GOOGLE_SHEETS_CREDENTIALS_JSON` 서비스 계정을 `선물 리스트` 시트에 **편집자(writer)** 로 공유 | `실시간 지수` 탭 자동 기록: 헤더 + 전체 순위(노출 Top 100 + 제외 후보) + GA4 열 + 최신 `기준 시각`. 권한이 없으면 `[warn]`만 남기고 빌드·배포는 계속 | 서비스 계정 `t2c-gift-bot@t2c-gift.iam.gserviceaccount.com` (2026-12-22 편집자 공유 완료) |

> ⚠️ GitHub 저장소가 조직/계정 정책상 Actions에서 푸시가 막혀 있으면
> **Settings ▸ Actions ▸ General ▸ Workflow permissions** 에서 *Read and write permissions* 를 허용해야 합니다.

### 수동 실행
GitHub ▸ **Actions ▸ sync-t2c-gift ▸ Run workflow** (`workflow_dispatch`) 로 즉시 1회 실행할 수 있습니다.

---

## 점수 계산 규칙 — **T2C 지수 v2 + GA4 가점 (LIVE)** (`scripts/sync_sheet.py`)

`AI MD (60)` + `외부 데이터 (40: 5/5/15/15)` = `v2 점수 (100)` → `+ GA4 가점 (최대 +5.0)` → `종합 점수 = min(100.0, v2 점수 + GA4 가점)`

| 구분 | 배점 | 계산 |
|---|---|---|
| **AI MD** | 60 | 완성도 15 · 선물의 매력 15 · 수령 안전성 15 · 가격 납득도 15 (채점표 6행에서 읽음) — 각 `(점수−1)/4 × 가중치`. 가격 납득도가 비면 앞 세 항목으로 60점 환산. **품절 −1.5** (`시트1` K열 “현재 (일시)품절/판매정지”) |
| **층별 검색어트렌드** | 5 | DataLab 검색어트렌드(일 1회 캐시) → **같은 층(1F Daily·2F Story·3F Moment) 안에서만** `0.5·midrank + 0.5·log1p` 정규화 |
| **층별 선물 언급량** | 5 | `카페 선물 글 수`(`"{브랜드 제품명} 선물"` cafearticle total) + `블로그 선물 클린 추정 수`(`"{브랜드 제품명} 선물"` blog total × 클린 표본 비율) → 층별 정규화 |
| **선물친화도** | 15 | 베이즈 스무딩 비율 → 101개 전체 정규화. 아래 수식 참조 |
| **클린 만족도** | 15 | 블로그 선물 표본(display=100, sort=sim) title+description → 광고·협찬 + 추천 모음글 필터 → 베이즈 스무딩 만족 비율 → 101개 midrank 백분위를 `0.45 + 0.55 × pct`로 완만하게 상대점수화(6.8~15.0점). 아래 수식 참조 |
| **층별 블로그 후기량** | 0 | `"{브랜드 제품명}"` blog total(50분 캐시) → 층별 정규화. **점수 미반영** — 선물친화도(15점)의 분모(블로그 전체 글 수)로만 계속 조회·사용 |
| **GA4 가점** | 최대 +5.0 | `ga4_interest_index(0~1)` = 0.5·전체 활동(페이지뷰 + 3×`gift_*` 4종 이벤트·아웃바운드 클릭, 실시간 30분, `log1p(200)` 정규화) + 0.5·품목별 `gift_click`(7일, `log1p(10)` 정규화 — 데이터 없으면 전 품목 동일 0) → `ga4_bonus = round(min(5.0, 지수 × 5.0), 2)` → **종합 점수 = min(100.0, v2 점수 + ga4_bonus)**. 런칭 초기 안전 가점: 데이터 없는 상품이 급락하지 않도록 가점만 반영 |

- **정규화 공통**: `0.5·(백분위 평균순위) + 0.5·(log1p 규모/최대값)` (`_normalized_index`). 층별 지표는 각 층 안에서만 적용해 전자제품·명품 브랜드가 다른 층을 0으로 누르지 않게 함.
- **선물친화도 (15점)**:
  - `raw = 카페 선물 글 수 + 블로그 선물 클린 추정 수`
  - `gift_mentions_capped = min(raw, blog_total)` — 100% 초과 비율 방지
  - `p0 = clip( Σ gift_mentions_capped ÷ Σ blog_total , 0.05, 0.5 )` — `blog_total >= 30` 품목만 사용(통합 비율)
  - `smoothed_rate = (gift_mentions_capped + m·p0) / (blog_total + m)`, **`m = 50`** (`AFFINITY_M`)
  - 101개 전체 기준 `_normalized_index(smoothed_rate, scale=1.0)` → × 15점
- **클린 만족도 (15점)**: 표본 `GET /search/v1/blog?query={브랜드 제품명} 선물&display=100&start=1&sort=sim&format=json`의 최대 100건 (1품목 1회 호출 · 추가 호출 비용 0)
  - 광고·협찬 필터 + 추천 모음글 필터(제목+요약, HTML 태그 제거 후) 매칭 게시물은 **제외**: 아래 키워드 목록. 추천 모음글은 `listicle_filtered_count`로 따로 기록
  - 클린 표본 = `sample_count − ad_filtered_count − listicle_filtered_count`, 클린 비율 = `clean_sample_count / sample_count`
  - 클린 게시물에서 긍정/부정 키워드 매칭 — **게시물당 긍정·부정 각 최대 1회**
  - `raw_rate = (pos + α) / (pos + neg + α + β)` · `α + β = 6` · `α/(α+β) = 전체 클린 표본의 경험적 평균 pos/(pos+neg)`
  - 완만한 상대점수화: `pct = 101개 전체 만족도 midrank 백분위` · `index = 0.45 + 0.55 × pct` (동점은 같은 점수) → 점수 = `index × 15.0` = **6.8~15.0점** (감사용 `raw_rate`·`satisfaction_pct`는 debug에 그대로 보존)
- **층별 블로그 후기량 (0점)**: `"{브랜드 제품명}"` blog total은 계속 조회해 선물친화도(15점)의 분모 `blog_total`로만 사용합니다(점수 미반영).
- **캐시 무효화**: `blog_gift_cache.json`은 `display`·`ad_filter_re`·`listicle_filter_re`·`pos_re`·`neg_re`가 현재 코드와 모두 같을 때만 재사용합니다.
- **참고 지표(점수 미반영)**: 쇼핑인사이트(`/shopping/v1/categories`, 일 1회 캐시)·SearchAd(주 1회 캐시)는 계속 수집·기록만 함.
- **무료 한도**: 101품목 × 3검색(blog·cafe·blog 선물) × 24회 = **7,272회/일** — 검색 API 무료 한도 25,000회/일의 **29%**. + DataLab ≈ 26회/일, 쇼핑인사이트 ≤4회/일.
- **실패 처리**: 실패/누락된 외부 항목은 검색어트렌드 지수로 비례 대체, 키 없음/전부 실패면 `시트 임시 J·K` 유지.
- **광고·협찬 필터 키워드 (`AD_FILTER_RE`)**: `협찬|체험단|제공받아|제공받|원고료|소정의|서포터즈|유료광고|파트너스|광고|무상제공|리뷰어|기자단`
- **추천 모음글 필터 (`LISTICLE_FILTER_RE`)**: `추천\s*(리스트|모음|템|순위|베스트|BEST|가이드)|TOP\s*\d+|베스트\s*\d+|선물\s*모음|선물\s*리스트|선물\s*총정리|기프트\s*가이드|모음집|총정리|큐레이션|\b\d+\s*(가지|선)\b`
- **긍정 키워드 (`POS_RE`)**: `만족|감동|추천|인생템|최애|센스|잘샀|잘 샀|기분 좋|기분좋|완벽|예뻐|고급|좋아해|좋아하|성공적|찰떡|딱이|호평|반응\s*좋|센스\s*있|고맙다|감사해|인생\s*선물|또\s*사|재구매|최고의\s*선물`
- **부정 키워드 (`NEG_RE`)**: `아쉽|아쉬|별로|호불호|실망|불편|비싸|부담스럽|교환|환불|반품|불량|후회|애매|취향\s*타|이미\s*있|흔하|흔해|흔한|안\s*씀|안씀|처치곤란|난감`

- 외부 40점 배점은 코드 상수 `EXT_WEIGHTS = {'trend': 5, 'gift_mentions': 5, 'affinity': 15, 'satisfaction': 15, 'blog': 0}`으로 고정(5 / 5 / 15 / 15 = 40, `blog`는 선물친화도 분모 전용 0점), AI MD 가중치(C6~F6)는 `평가 채점표` 6행에서 읽습니다.
- 표시 반올림은 시트와 같은 half-up 1자리: `AI 소계(반올림) + 외부 소계(반올림) = v2 점수` → `v2 점수 + GA4 가점` → half-up 1자리 `score` (100 상한).
- 정렬: `score` 내림차순 → 채점표 전체 순위(O열) 오름차순 → 타이브레이커 N (위젯 정렬과 동일).
- `rank_delta` = 이전 커밋 `top100.json` 순위 − 새 순위 (신규 상품은 `null` → 위젯 `NEW`).
- `url` = `시트1` L열(값이 http로 시작할 때만), `comment` = P열, `tip` = O열, `floor` = Q열의 `1F/2F/3F`.
- **`실시간 지수` 탭 자동 기록**: 매 동기화마다 `build_realtime_rows()` → `write_realtime_tab()`로 시트 `SPREADSHEET_ID`의 `실시간 지수` 탭에 `헤더 + 전체 순위(노출 100 + 제외 후보)`를 쓴다. 열: `순위 · 노출 · 순위 변동 · No. · 층 · 브랜드 · 제품명 · 정가 · AI MD(60) · 층별 검색어트렌드(5) · 층별 선물 언급량(5) · 선물친화도(15) · 클린 만족도(15) · 외부 합계(40) · v2 점수(100) · gift_view · gift_click · gift_share · gift_deeplink_view · GA4 관심도 지수(0~1) · GA4 가점(0~5) · 종합 점수(100) · 블로그 글 수 · 카페 선물 글 수 · 블로그 선물 글 수 · 블로그 선물 클린 추정 · 광고 제외 수 · 클린 표본 수 · 만족도 % (긍/부) · 선물친화 비율 % (raw) · 기준 시각` (A~AE 31열). 시트 편집 권한이 없거나 실패하면 `[warn]`만 남기고 빌드·배포는 계속.
- `top100-debug.json` 최상위 `debug` 블록에 배점·`blog_gift_display`·`p0`·`m`·`α`·`β`·만족도 상대점수화 파라미터(`scale_floor`·`scale_ceil`·`scaling`)·필터 정규식(`ad`·`listicle`·`pos`·`neg`)과 전체 품목(제외 후보 포함)의 구성점수·`ad_filtered_count`·`listicle_filtered_count`·`clean_sample_count`·`pos_count`·`neg_count`·`satisfaction_rate`·`satisfaction_pct`·`satisfaction_percentile`·`satisfaction_index`·`raw_affinity_pct`·**`ga4_interest_index`·`ga4_bonus`·`ga4_views`·`ga4_clicks`·`ga4_shares`·`ga4_deeplinks`·`final_score`·`score`**를 기록합니다(감사용 — `widget.js`·WPCode 미사용이라 공개 `top100.json`에서는 분리해 경량화).

- **`gift-sitemap.xml`·`llms.txt` 자동 생성 (2026-12-22 추가)**: `top100.json`을 저장하는 같은 시점에 `--out`과 같은 디렉터리(기본 저장소 루트)에 함께 생성한다. GitHub Actions(`GITHUB_ACTIONS=true`)에서는 스크립트가 `top100-debug.json`·`gift-sitemap.xml`·`llms.txt`를 `git add`로 스테이징해, 이어지는 워크플로의 'Commit & push' 스텝이 `top100.json`·`data/`와 함께 커밋한다(워크플로 YAML의 `git add top100.json` 줄은 그대로 두고, 워크플로 파일 권한 없이도 동작하도록 스크립트가 스테이징). — `gift-sitemap.xml`: XML 1.0 + sitemaps.org `urlset`, 메인 `https://text2context.com/gift/`(priority `1.0`) + 노출 Top 100 전원 `https://text2context.com/gift/?gift={sheet_no}`(lastmod=실행일 `YYYY-MM-DD`, changefreq `daily`, priority `0.8`, 중복·빈 값 제외. 1~9는 `?gift=01`~`?gift=09` 0패딩 — WPCode 3272·canonical과 일치). — `llms.txt`: UTF-8 마크다운(GEO/AI 검색용) — 제목·한 줄 요약·층별 안내(`1F Daily`/`2F Story`/`3F Moment`)·백선 지수 요약(AI MD 60 + 외부 40 + GA4 실시간 가점) + `## Top 100 선물 목록`(순위·브랜드·상품명·정가·층·`?gift={sheet_no}` URL). 경로 지정: `--sitemap-out` / `--llms-out` / `--debug-out`.

## 로컬 검증 (시트 접근 없이)

```bash
# gog 등으로 받아 둔 시트 스냅샷 JSON(list / gog envelope 모두 가능)
python3 scripts/sync_sheet.py --sheet-json sheet1.json --score-json score.json --dry-run
# → 현재 top100.json과 필드별 일치 리포트(JSON)만 출력하고 파일은 쓰지 않음
```

## 배포 메모 — Cloudflare Pages와 스킵 지시문

Cloudflare Pages Git 연동은 커밋 메시지에 `[skip ci]` 계열 스킵 지시문이 들어 있으면 해당 푸시의 배포를 **건너뜁니다**.
현재 자동 동기화 봇 커밋(`chore(sync): top100.json 자동 동기화`)은 스킵 지시문 없이 커밋되므로 `top100.json`이 바뀐 푸시는 Pages에도 자동 배포됩니다.
(동기화 워크플로 트리거는 `schedule`·`workflow_dispatch`뿐이라 봇 커밋으로 GitHub Actions 루프는 생기지 않습니다.)
