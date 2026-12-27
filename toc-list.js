/* 한장목차 목록. 장을 더하거나 이름 · 쪽수를 고칠 때는 이 파일만 고침.
   부 = g0~g4 한장목차 · cl 수업노트(강사 필기노트) · DATA 한 줄 = [부, 이름, id, 쪽수, 표시(t 강사 반영 · b 교재 기준 · x 튜터 보강), 한 줄 설명, [덧붙는 쪽 이름, id]] · MAP = id → 파일 이름 ·
   TREE = 가지표(tree.html#…) · ESS = 액기스(ex.html#…) */
const MAP = {"ub": "ub", "ut": "ut", "uj": "uj", "ux": "ux", "us": "us", "up": "up", "uq": "uq", "u00": "u00", "AzzSQpb6AQEMgihPMKvFJy": "u01", "2Bq1zuZiNnswU3EWUnWx48": "u02", "W424D3fLkZPm3SAEvF9WHm": "u03", "6YzupJvDmPekQKqCzG7ktL": "u04", "HhZqBMFsDCFXnT2hrKXfsL": "u05", "XSReU34VW7X9MphPXq9wGn": "u06", "PNhtE7CwPnrdx8gR9Ybtod": "u07", "3sajSZmWtyYg4cUmys5c15": "u07b", "Y25NHRKKYaZD4iiT2cFR1S": "u08", "SiTh8rXq8vCDX6v3BsPnhp": "u09", "36omAEnperurQ9q84uvHhi": "u10", "RdH3JPKDqUkGk2ZUU5AzHy": "u11", "Bq9jD7Ne4cGXmzsnxJHDNx": "u12", "XjY9YZLtvyycrau7FgxQQT": "u13", "GepSo9MUpgnwB4MQ9k1KDq": "u14", "J4untCFruLxXWFXMjA4ykU": "u15", "FPbF8hcbtpfusunfi5o4Qe": "u16", "VjRR8U3ykdXhTSyriLxbac": "u17", "u18": "u18", "u19": "u19"};
const A = id => id.indexOf('.html')>-1 ? id : MAP[id] ? MAP[id] + '.html' : 'https://claude.ai/artifact/' + id;
const DATA = [
  ['g0','영어의 기본 구조','ub','도식 수정본 · 백지 도식화용','t','구와 절 · 품사 · 절 3종 · 동사 · 시제 · 준동사 · 가정법 — 줄 누르면 설명'],
  ['g0','꿀팁 노트','ut','날짜별 · 대화 중 정리','x','전치사 + that절 ✕ · There be 수 일치 · seem to · 4·5형식 판정 — 줄 누르면 설명'],
  ['g0','문제 세트','ux','굿노트 랜덤02–03 · 문제별 바로가기','x','구문 6 · 퀴즈 6 — 누르면 그 장의 그 칸으로 이동'],
  ['g0','구문 예문','uv.html','토익+ 751–900 · 단어 번호순 · 50개씩','x','번호 · 단어 · 문장 → 버튼 누르면 그 장의 그 줄로'],
  ['g0','습득 지도','um.html','칸별 ⚪ · 🔴 · 🟡 · 🟢 · 근거 있을 때만 표시','x','칸 이름 누르면 그 장의 그 칸으로 · 🔴 · ⚪만 걸러 보기'],
  ['cl','이진희 필기노트','uj','기초반 11/10–12/10 · 날짜별','t','다음 수업 시작점 · ⭐ 시험 포인트 · 부정사 · 동사 001–030 — 다음 수업 따라가기용'],
  ['cl','이수민 필기노트','us','선행반 9/7–10/28 · 파트별','t','성분 → 비교 16파트 · ⭐ 출제 포인트 · 교재 정정 · 풀이 원칙'],
  ['g0','인칭과 동사 변화','up','문법 6 · 11 · PRESTART · 9/7','t','수 일치 · 3단 변화 · 헷갈리는 짝 · 자타 (생기초 실수 0)'],
  ['g0','품사 · 성분','u00','문법 4–5 · 구문 6–7 · 9/7 · 9/9','t','성분 → 품사 · 전명구 · 명형부 역할 (0번 기초)'],
  ['g0','의문문 · 문장의 종류','uq','문법 20 · 88 · 10/21–10/26','t','의문사 3종 · 직접 / 간접의문문 · 부가의문문 · 명령 · 감탄 · 부정'],
  ['g1','문장 형식','AzzSQpb6AQEMgihPMKvFJy','문법 4–11 · 구문 6–16','t','성분 · 1–5형식 · 덩어리 묶기'],
  ['g1','시제','2Bq1zuZiNnswU3EWUnWx48','문법 12–17 · 구문 20–26','t','12시제 격자 · 완료 4용법'],
  ['g1','부정사','W424D3fLkZPm3SAEvF9WHm','문법 18–26 · 구문 27–30','t','3용법 · be to · 원형부정사'],
  ['g1','동명사','6YzupJvDmPekQKqCzG7ktL','문법 28–33 · 구문 31–33','t','Ving 한눈에 · 자리 4 · to V vs Ving · 의미상 주어 · 관용'],
  ['g1','분사','HhZqBMFsDCFXnT2hrKXfsL','문법 34–40 · 구문 34–36','t','분사 · 분사구문'],
  ['g1','수동태','XSReU34VW7X9MphPXq9wGn','문법 42–45 · 구문 37–39','t','동사 나무 · 쓰는 이유 3 · 4·5형식 · that절 · 구동사'],
  ['g1','조동사','PNhtE7CwPnrdx8gR9Ybtod','문법 46–51 · 구문 40–43','t','기능 · 서법 도식', ['연습판(조동사 도식)','3sajSZmWtyYg4cUmys5c15']],
  ['g1','가정법','Y25NHRKKYaZD4iiT2cFR1S','문법 52–57 · 구문 44–46','t','칠판판 · 미래 3종 · 도치 · without'],
  ['g2','명사','SiTh8rXq8vCDX6v3BsPnhp','문법 58–61','t','가산 · 불가산 · 보통명사화'],
  ['g2','관사 · 전치사','36omAEnperurQ9q84uvHhi','문법 61–66','t','관사 도식 · 시간 · 장소 · 방향'],
  ['g2','대명사','RdH3JPKDqUkGk2ZUU5AzHy','문법 68–71','t','인칭 · it · 지시 · 부정 · 수 일치'],
  ['g2','형용사','Bq9jD7Ne4cGXmzsnxJHDNx','문법 72–78','t','종류 · 수량 · 위치 · 어순 · It is ~'],
  ['g2','부사','XjY9YZLtvyycrau7FgxQQT','문법 80–84','t','생김새 · 위치 · 순서 · 헷갈리는 짝'],
  ['g3','접속사','GepSo9MUpgnwB4MQ9k1KDq','문법 86–91','t','등위 · 상관 · 명사절 · 부사절'],
  ['g3','관계사','J4untCFruLxXWFXMjA4ykU','문법 92–96','t','빈자리 판정 · that · what · 관계부사'],
  ['g3','명사절 · 형용사절 · 부사절','FPbF8hcbtpfusunfi5o4Qe','구문 50–58','t','자리로 절 가르기 · 세 얼굴'],
  ['g3','비교구문','VjRR8U3ykdXhTSyriLxbac','문법 98–102 · 구문 60–64','t','원급 · 비교급 · 최상급 · no more than'],
  ['g4','특수구문','u18','교재 밖 · 종합','x','도치 · 강조 · 생략 · 삽입 · 동격 · 병렬'],
  ['g4','일치와 화법','u19','교재 밖 · 종합','x','수 일치 종합 · There 구문 · 시제 일치 · 화법 전환']
];
const TREE = {ub:'k', up:'p', u00:'0', uq:'q', AzzSQpb6AQEMgihPMKvFJy:'1', '2Bq1zuZiNnswU3EWUnWx48':'2', W424D3fLkZPm3SAEvF9WHm:'3', '6YzupJvDmPekQKqCzG7ktL':'4', HhZqBMFsDCFXnT2hrKXfsL:'5', XSReU34VW7X9MphPXq9wGn:'6', 'PNhtE7CwPnrdx8gR9Ybtod':'7', 'Y25NHRKKYaZD4iiT2cFR1S':'8', 'SiTh8rXq8vCDX6v3BsPnhp':'9', '36omAEnperurQ9q84uvHhi':'10', 'RdH3JPKDqUkGk2ZUU5AzHy':'11', 'Bq9jD7Ne4cGXmzsnxJHDNx':'12', 'XjY9YZLtvyycrau7FgxQQT':'13', 'GepSo9MUpgnwB4MQ9k1KDq':'14', 'J4untCFruLxXWFXMjA4ykU':'15', 'FPbF8hcbtpfusunfi5o4Qe':'16', 'VjRR8U3ykdXhTSyriLxbac':'17', 'u18':'18', 'u19':'19'};
const ESS = {'2Bq1zuZiNnswU3EWUnWx48':'2', XSReU34VW7X9MphPXq9wGn:'6', J4untCFruLxXWFXMjA4ykU:'15', u18:'18', u19:'19', '6YzupJvDmPekQKqCzG7ktL':'4', HhZqBMFsDCFXnT2hrKXfsL:'5', Y25NHRKKYaZD4iiT2cFR1S:'8', GepSo9MUpgnwB4MQ9k1KDq:'14', VjRR8U3ykdXhTSyriLxbac:'17', AzzSQpb6AQEMgihPMKvFJy:'1', W424D3fLkZPm3SAEvF9WHm:'3', PNhtE7CwPnrdx8gR9Ybtod:'7', '36omAEnperurQ9q84uvHhi':'10', RdH3JPKDqUkGk2ZUU5AzHy:'11', u00:'0', SiTh8rXq8vCDX6v3BsPnhp:'9', Bq9jD7Ne4cGXmzsnxJHDNx:'12', XjY9YZLtvyycrau7FgxQQT:'13', FPbF8hcbtpfusunfi5o4Qe:'16'};
