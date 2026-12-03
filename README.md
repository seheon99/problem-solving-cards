# ps-cards

[solved.ac](https://solved.ac)와 [LeetCode](https://leetcode.com)의 문제 풀이 기록을 **움직이는 SVG 카드**로 보여줍니다. GitHub 프로필이나 프로젝트 README처럼 이미지를 표시할 수 있는 곳에 붙여 넣을 수 있습니다.

## 빠른 시작

아래 코드에서 `HANDLE`을 본인의 solved.ac 핸들로 바꾸고 README에 붙여 넣으세요. LeetCode를 사용한다면 [LeetCode 카드](#leetcode) 예시에서 해당 계정의 사용자 이름을 넣으세요.

```md
![solved.ac 프로필 카드](https://ps-cards.seheon.kr/solvedac/profile/HANDLE)
```

실제 README에 카드 7종을 배치한 모습은 [`seheon99/problem-solving`](https://github.com/seheon99/problem-solving/blob/main/README.md)에서 볼 수 있습니다.

## 카드 종류

| 카드 | 표시하는 정보 |
| --- | --- |
| [프로필](#프로필) | 티어, 레이팅, 다음 티어까지의 진행률 |
| [알고리즘 태그](#알고리즘-태그) | 태그별 티어와 레이팅 |
| [난이도별 풀이 분포](#난이도별-풀이-분포) | 티어별 해결한 문제 수와 비율 |
| [스트릭](#스트릭) | 최근 1년의 일별 풀이 기록 |
| [레이팅 추이](#레이팅-추이) | 최근 1년의 레이팅 변화 |
| [레이팅 요약](#레이팅-요약) | 레이팅 구성과 다음 문제의 예상 점수 |
| [LeetCode](#leetcode) | 난이도별 풀이 현황, 순위, 콘테스트 레이팅 |

모든 카드는 [테마와 크기](#카드-옵션)를 설정할 수 있습니다.

## 프로필

<picture>
  <source media="(prefers-color-scheme: light)" srcset="https://ps-cards.seheon.kr/solvedac/profile/seheon99?color=light">
  <img alt="프로필 카드 예시" src="https://ps-cards.seheon.kr/solvedac/profile/seheon99">
</picture>

티어 문장과 핸들, 현재 레이팅, 다음 티어까지의 진행률을 보여줍니다. 해결한 문제 수, CLASS, 순위, 최장 스트릭도 함께 표시합니다.

처음에는 문장이 한 획씩 그려지고 레이팅 숫자와 진행 막대가 차오릅니다. 이후 문장이 동전처럼 주기적으로 회전합니다. V에서 I로 올라갈수록 월계관이 커지며, 마스터의 월계관이 가장 큽니다. 다이아몬드 이상에는 발광 효과가 있습니다.

```md
![프로필 카드](https://ps-cards.seheon.kr/solvedac/profile/HANDLE)
```

기본 크기는 720 × 200px이며, `size`로 높이를 100~1000px 사이에서 조절할 수 있습니다.

## 알고리즘 태그

<picture>
  <source media="(prefers-color-scheme: light)" srcset="https://ps-cards.seheon.kr/solvedac/tags/seheon99?color=light">
  <img alt="알고리즘 태그 카드 예시" src="https://ps-cards.seheon.kr/solvedac/tags/seheon99">
</picture>

주요 태그 8개의 아이콘, 티어, 레이팅과 그다음으로 레이팅이 높은 태그 7개를 보여줍니다. 레이팅이 가장 높은 태그는 해당 티어 색으로 강조합니다.

```md
![알고리즘 태그 카드](https://ps-cards.seheon.kr/solvedac/tags/HANDLE)
```

| 옵션 | 동작 |
| --- | --- |
| `top=true` | 기본 태그 대신 레이팅이 가장 높은 태그 8개를 표시합니다. `top=false`처럼 다른 값을 넣어도 `top`이 있으면 적용되므로 기본 태그를 쓰려면 이 옵션을 빼세요. |
| `text=true` | 기존 링크와의 호환을 위해 받는 옵션입니다. 설정 여부와 관계없이 태그 이름을 표시합니다. |

기본 태그는 `math`, `impl`, `greedy`, `string`, `ds`, `graph`, `dp`, `geom`입니다. 기록이 없는 태그는 레이팅 `0`으로 표시합니다.

기본 크기는 704 × 200px이며, `size`로 높이를 200~1000px 사이에서 조절할 수 있습니다.

## 난이도별 풀이 분포

<picture>
  <source media="(prefers-color-scheme: light)" srcset="https://ps-cards.seheon.kr/solvedac/problems/seheon99?color=light">
  <img alt="난이도별 풀이 분포 카드 예시" src="https://ps-cards.seheon.kr/solvedac/problems/seheon99">
</picture>

해결한 문제를 난이도가 높은 순서부터 도넛 차트로 보여줍니다. 브론즈부터 루비까지 티어별 문제 수와 비율을 표시하며, 난이도가 매겨진 1~30레벨 문제만 합계와 비율에 포함합니다.

```md
![난이도별 풀이 분포 카드](https://ps-cards.seheon.kr/solvedac/problems/HANDLE)
```

기본 크기는 420 × 200px이며, `size`로 높이를 200~1000px 사이에서 조절할 수 있습니다.

## 스트릭

<picture>
  <source media="(prefers-color-scheme: light)" srcset="https://ps-cards.seheon.kr/solvedac/streak/seheon99?color=light">
  <img alt="스트릭 카드 예시" src="https://ps-cards.seheon.kr/solvedac/streak/seheon99">
</picture>

최근 1년의 풀이 기록을 달력으로 보여줍니다. 각 날짜의 색은 그날 해결한 가장 어려운 문제의 티어를 나타냅니다. 현재·최장 스트릭, 해당 기간에 해결한 문제 수, 활동한 날짜 수도 표시합니다.

날짜는 한국 표준시(KST)를 기준으로 계산합니다. 스트릭 프리즈가 적용된 날에는 파란 테두리가 표시됩니다. 달력은 주 단위로 차례대로 나타나고, 오늘 칸은 은은하게 깜빡입니다.

```md
![스트릭 카드](https://ps-cards.seheon.kr/solvedac/streak/HANDLE)
```

기본 크기는 720 × 200px이며, `size`로 높이를 200~1000px 사이에서 조절할 수 있습니다.

## 레이팅 추이

<picture>
  <source media="(prefers-color-scheme: light)" srcset="https://ps-cards.seheon.kr/solvedac/rating/seheon99?color=light">
  <img alt="레이팅 추이 카드 예시" src="https://ps-cards.seheon.kr/solvedac/rating/seheon99">
</picture>

최근 1년간의 레이팅 변화를 티어별 색상 구간 위에 표시합니다. 현재 레이팅, 지난 1년간의 변화량, 최고 레이팅을 함께 볼 수 있습니다. 레이팅이 바뀐 날마다 그래프가 계단처럼 움직이고, 최신 지점은 깜빡입니다.

```md
![레이팅 추이 카드](https://ps-cards.seheon.kr/solvedac/rating/HANDLE)
```

기본 크기는 560 × 200px이며, `size`로 높이를 200~1000px 사이에서 조절할 수 있습니다.

## 레이팅 요약

<picture>
  <source media="(prefers-color-scheme: light)" srcset="https://ps-cards.seheon.kr/solvedac/summary/seheon99?color=light">
  <img alt="레이팅 요약 카드 예시" src="https://ps-cards.seheon.kr/solvedac/summary/seheon99">
</picture>

지금 레이팅이 어떻게 구성됐고, 다음 문제를 풀면 어떻게 달라지는지 보여줍니다.

- **다음 티어:** 다음 티어까지 필요한 점수와 현재 티어의 진행률
- **레이팅 구성:** 상위 100문제 난이도 합, CLASS 보너스, 해결한 문제 수에 따른 보너스와 각 항목의 상한
- **난이도별 예상 점수:** 상위 100문제 중 가장 쉬운 문제보다 높은 10개 난이도에서, 각각 한 문제를 더 풀었을 때 얻는 예상 점수. 현재 티어는 별도로 강조합니다.

‘다음 점수까지’에 필요한 문제 수는 보너스 계산 결과가 solved.ac에 표시된 값과 일치할 때만 표시합니다. 각 막대는 차례대로 차오릅니다.

```md
![레이팅 요약 카드](https://ps-cards.seheon.kr/solvedac/summary/HANDLE)
```

기본 크기는 720 × 200px이며, `size`로 높이를 200~1000px 사이에서 조절할 수 있습니다.

## LeetCode

<picture>
  <source media="(prefers-color-scheme: light)" srcset="https://ps-cards.seheon.kr/leetcode/seheon99?color=light">
  <img alt="LeetCode 카드 예시" src="https://ps-cards.seheon.kr/leetcode/seheon99">
</picture>

Easy, Medium, Hard별로 해결한 문제 수와 전체 문제 수를 비교합니다. 전체 해결 비율, 글로벌 순위, 콘테스트 레이팅도 함께 표시합니다. 도넛 차트는 Easy부터 Hard까지 순서대로 그려집니다.

```md
![LeetCode 카드](https://ps-cards.seheon.kr/leetcode/HANDLE)
```

기본 크기는 720 × 200px이며, `size`로 높이를 200~1000px 사이에서 조절할 수 있습니다.

## 카드 옵션

| 옵션 | 동작 |
| --- | --- |
| `color=dark` / `color=light` | 카드의 테마를 지정합니다. 기본값은 `dark`입니다. |
| `size={정수}` | 카드 높이(px)를 지정합니다. 너비는 같은 비율로 조절됩니다. 지원 범위는 카드별 설명을 참고하세요. |

GitHub에서 보는 사람의 테마에 맞추려면 아래처럼 `<picture>`를 사용하세요.

```html
<picture>
  <source media="(prefers-color-scheme: light)" srcset="https://ps-cards.seheon.kr/solvedac/profile/HANDLE?color=light">
  <img alt="solved.ac 프로필 카드" src="https://ps-cards.seheon.kr/solvedac/profile/HANDLE">
</picture>
```

시스템에서 모션 감소를 설정한 사용자에게는 애니메이션 없이 표시됩니다.

- solved.ac 핸들: 영문자, 숫자, 밑줄(`_`)을 사용한 1~64자
- LeetCode 사용자 이름: 영문자, 숫자, 밑줄(`_`), 하이픈(`-`) 사용 가능
- 형식이 올바르지 않으면 `400`, 해당 계정을 찾을 수 없으면 `404`를 반환합니다.

## 카드 요청 로그

운영에서는 표준 출력에 JSON을 한 줄씩 기록합니다. `NODE_ENV=development`에서만 `pino-pretty`를 사용합니다.

카드 요청을 처리하면 성공과 실패 모두 `card_request_completed`를 한 번 기록합니다. `route`는 `/solvedac/profile/:handle`과 같은 경로 패턴이며, 집계 이벤트에서 사용자 핸들, 원본 URL, 쿼리 문자열, API 응답 본문을 제외합니다.

- `status_code`는 응답 상태 코드, `total_ms`는 응답 전송이 끝날 때까지 걸린 시간입니다.
- `upstream_calls`는 실제 외부 호출의 `provider`, `operation`, `duration_ms`, `success`를 담습니다. API 데이터 캐시에서 모든 데이터를 가져오면 빈 배열입니다. 병렬 호출의 시간은 겹칠 수 있으므로 요청 지연은 `total_ms`로 확인합니다. 응답 뒤에도 실행 중인 호출은 최대 10초까지 기다리며, 그때까지 끝나지 않은 호출은 취소하고 실패로 기록합니다.
- `card_cache_hit`는 SVG 캐시 적중 시 `true`, 조회 실패 시 `false`, 조회를 건너뛰면 `null`입니다. `render_ms`는 렌더러가 실행됐을 때만 기록하며 캐시 읽기와 쓰기 시간은 제외합니다.

아래 LogQL 예시는 최근 1시간 동안 원본 서버에 도달해 완료된 카드 요청을 집계합니다. GitHub README 조회수와 순사용자 수는 별도 지표입니다. `service_name`은 Loki 수집 설정에 맞게 바꿉니다.

**전체 카드 요청 수**

```logql
sum(count_over_time({service_name="ps-cards"}
  | json card_event="event"
  | __error__="" | card_event="card_request_completed" [1h]))
```

**카드 종류별 요청 수**

```logql
sum by (card_route) (count_over_time({service_name="ps-cards"}
  | json card_event="event", card_route="route"
  | __error__="" | card_event="card_request_completed" [1h]))
```

## 원본 프로젝트와 라이선스

[Starcea](https://github.com/star0202)의 [solvedac-cards](https://github.com/star0202/solvedac-cards)를 바탕으로 만든 프로젝트입니다. MIT 라이선스를 따릅니다. 자세한 내용은 [LICENSE](LICENSE)를 참고하세요.
