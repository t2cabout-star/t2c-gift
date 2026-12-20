# T2C 선물 백화점 자동 동기화 (sync_sheet.py + GitHub Actions)

매시 정각(`cron: '0 * * * *'`)에 구글 시트 **`시트1`**(상품·설명·링크) + **`평가 채점표`**(점수)를 읽어
`top100.json`을 다시 만들고, **실제로 바뀐 게 있을 때만** 커밋·푸시합니다(`[skip ci]`).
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

### 선택 (외부 데이터 40점 중 해당 항목 — 없으면 시트의 임시 J·K값을 그대로 유지)
| 시크릿 | 쓰임 | 추가 준비 |
|---|---|---|
| `GA4_PROPERTY_ID` | GA4 Realtime(최근 30분 page_view·click) → 관심도 20점 | 서비스 계정에 GA4 속성 **뷰어** 권한 추가. 속성 ID는 숫자만(예: `123456789`) |
| `NAVER_DATALAB_CLIENT_ID`, `NAVER_DATALAB_CLIENT_SECRET` | 네이버 데이터랩 검색어 트렌드 → 수요 추이 20점 | developers.naver.com 데이터랩 사용 신청. 결과는 `data/datalab_cache.json`에 **일 1회** 캐시 |
| `NAVER_SEARCHAD_API_KEY`, `NAVER_SEARCHAD_SECRET`, `NAVER_SEARCHAD_CUSTOMER_ID` | 네이버 검색광고 키워드도구 월간 검색수 → 수요 추이 20점 | searchad.naver.com API 사용 신청. 결과는 `data/searchad_cache.json`에 **주 1회** 캐시 |

> ⚠️ GitHub 저장소가 조직/계정 정책상 Actions에서 푸시가 막혀 있으면
> **Settings ▸ Actions ▸ General ▸ Workflow permissions** 에서 *Read and write permissions* 를 허용해야 합니다.

### 수동 실행
GitHub ▸ **Actions ▸ sync-t2c-gift ▸ Run workflow** (`workflow_dispatch`) 로 즉시 1회 실행할 수 있습니다.

---

## 점수 계산 규칙 (`scripts/sync_sheet.py`)

| 구분 | 배점 | 계산 |
|---|---|---|
| **AI MD 60점** | 완성도 15 · 선물의 매력 20 · 수령 안전성 15 · 가격 납득도 10 | 각 `(점수−1)/4 × 가중치`. 가격 납득도가 비면 앞 세 항목으로 60점 환산. **품절 −1.5** (`시트1` K열 “현재 (일시)품절/판매정지”) |
| **외부 데이터 40점** | 관심도 20 + 수요 추이 20 | `GA4` 있으면 관심도 = 실시간 트래픽 지수×20, 없으면 `시트 임시 J` 그대로. `DataLab`/`SearchAd` 있으면 수요 추이 = 지수×20, 없으면 `시트 임시 K` 그대로 |

- 가중치(C6~J6)는 `평가 채점표` 6행에서 읽으므로 시트에서 배점을 바꾸면 자동 반영됩니다.
- 표시 반올림은 시트와 같은 half-up 1자리: `AI 소계(반올림) + 외부 소계(반올림) = 종합 점수`.
- 정렬: `score` 내림차순 → 채점표 전체 순위(O열) 오름차순 → 타이브레이커 N.
- `rank_delta` = 이전 커밋 `top100.json` 순위 − 새 순위 (신규 상품은 `null` → 위젯 `NEW`).
- `url` = `시트1` L열(값이 http로 시작할 때만), `comment` = P열, `tip` = O열, `floor` = Q열의 `1F/2F/3F`.

## 로컬 검증 (시트 접근 없이)

```bash
# gog 등으로 받아 둔 시트 스냅샷 JSON(list / gog envelope 모두 가능)
python3 scripts/sync_sheet.py --sheet-json sheet1.json --score-json score.json --dry-run
# → 현재 top100.json과 필드별 일치 리포트(JSON)만 출력하고 파일은 쓰지 않음
```
