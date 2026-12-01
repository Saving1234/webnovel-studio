# Frontend Project Rules (React)

> 이 문서의 경로는 모두 프론트엔드 루트(`react_ai/`) 기준입니다.
> 프로젝트 진행 현황: `../docs/SPEC.md` · API 명세: `../docs/API.md`

## 1. 프로젝트 개요 및 기술 스택

- **서비스:** 웹소설 작가(지망생·기성 작가)를 위한 집필 및 AI 퇴고 웹 애플리케이션 "웹소설 저장소"
  - 장르 리포트, 집필실(설정 폴더·파일), 원고 저장소(작품·회차), AI 원고 교정, 투고 출판사 링크, 공지사항, 게시판, 회원(JWT)
- **저장소 구성:** `webnovel-studio/` 아래에 `react_ai/`(프론트), `novel-server/`(서버), `docs/`(SPEC.md, API.md)

### 프론트엔드 (`react_ai/`)

| 구분 | 사용 기술 | 비고 |
|---|---|---|
| Core | React 19, **JavaScript(JSX)** | TypeScript 없음. 타입은 JSDoc으로 적습니다 (`src/api/types.js`) |
| Build | Vite 8 (`@vitejs/plugin-react`) | 개발 서버 포트 **5174 고정**. 서버 CORS가 이 주소만 허용합니다 |
| Routing | **자체 라우터** (History API) | React Router 없음. `src/webnovel/hooks/usePath.js`, `components/Link.jsx`, `WebNovelApp.jsx`의 `route()` |
| State | React Context + `useSyncExternalStore` | 인증은 `auth/AuthProvider.jsx`, localStorage 저장소는 `lib/createStore.js`. `zustand`는 설치되어 있지만 사용하지 않습니다 |
| HTTP Client | Axios | 공통 인스턴스: **`src/api/client.js`** |
| Styling | 전역 CSS + CSS 변수(디자인 토큰) | `src/webnovel/webnovel.css`, `src/webnovel/manuscript/manuscript.css`. 라이트/다크 테마 |
| Font | Google Fonts | Nanum Myeongjo(`--serif`), Noto Sans KR(`--sans`), `index.html`에서 불러옵니다 |
| Lint | oxlint (`.oxlintrc.json`) | 테스트 프레임워크는 없습니다 |

### 서버 (`novel-server/`, 참고용)

| 구분 | 사용 기술 |
|---|---|
| Language / Framework | Java 21, Spring Boot 4.2 |
| 인증 | Spring Security + OAuth2 Resource Server, JWT(HS256), 기본 유효 1시간, 리프레시 토큰 없음 |
| DB | PostgreSQL(Supabase), Spring Data JPA, `db/schema.sql`로 스키마 생성(`ddl-auto: validate`) |
| AI | Spring AI 2.1 + Anthropic(`claude-sonnet-5-5`), 원고 교정 API |
| 문서 | springdoc(Swagger UI `http://localhost:8080/swagger-ui.html`) |
| 기타 | Lombok, JUnit. 환경 변수는 `novel-server/.env`(`.env.example` 참고) |

### 실행 명령

```bash
# 프론트 (react_ai/)
npm run dev      # http://localhost:5174
npm run build    # 작업 후 반드시 확인
npm run lint     # 작업 후 반드시 확인

# 서버 (novel-server/) — .env 필요
./gradlew bootRun   # http://localhost:8080
```

## 2. 디렉토리 구조 (파일 생성 시 준수)

```
src/
├── main.jsx                 # 진입점: AuthProvider > WebNovelApp
├── api/                     # 서버 API 호출 (도메인별 1파일)
│   ├── client.js            # 공통 axios 인스턴스, ApiError, 토큰 주입, 401 처리
│   ├── session.js           # JWT 세션 저장(localStorage 'wn-session'), 만료 시 자동 로그아웃
│   ├── types.js             # 서버 DTO 타입(JSDoc), Enum 한글 라벨
│   └── users.js · posts.js · comments.js · novels.js · episodes.js · episodeAi.js
└── webnovel/
    ├── WebNovelApp.jsx      # 주소 → 화면 매핑(route), 페이지 제목(TITLES)
    ├── webnovel.css         # 전역 스타일 + 디자인 토큰
    ├── auth/                # AuthProvider, useAuth
    ├── components/          # 재사용 UI (Header, Footer, Link, Modal, FormField, Pagination, RequireLogin, Comments ...)
    ├── pages/               # 라우트 단위 페이지 (Home, Guide, GenreDetail, Studio, Board, Notice, Publishers, Login, Signup ...)
    ├── novels/              # 내 작품·회차 화면, AI 교정(AiRevision)
    ├── manuscript/          # 원고 저장소(Binder, Corkboard, Editor, AiCoaching) + manuscript.css + store.js
    ├── stores/              # localStorage 저장소 (studioStore: 집필실, contentStores: 공지사항)
    ├── data/                # 정적·더미 데이터 (genreGuides, publishers, seedNotices)
    ├── hooks/               # usePath, useRequest, useSubmit, useTheme, useMediaQuery, useSavedPhrases
    ├── lib/                 # createStore, storage(안전한 localStorage 읽기/쓰기), format(날짜·글자 수)
    ├── utils/               # validation(입력값 검사), matchGenres
    └── assets/
```

- 새 페이지는 `pages/`(또는 도메인 폴더 `novels/`, `manuscript/`)에, 재사용 UI는 `components/`에 만듭니다.
- **이미 있는 컴포넌트를 먼저 찾아 쓰거나 고쳐 쓰고**, 비슷한 컴포넌트를 새로 만들지 않습니다.
- `src/App.jsx`, `src/App.css`, `src/index.css`는 Vite 기본 템플릿이며 사용하지 않습니다. 여기에 코드를 추가하지 않습니다.

## 3. 라우팅 규칙

- 폴더·파일·게시글마다 **고유한 URL**을 갖게 합니다. 새로고침이나 링크 공유를 해도 같은 화면이 열려야 합니다.
  - 예: `/studio/{folderId}/{fileId}`, `/manuscript/{novelId}/{episodeId}`, `/board/{id}/edit`
- 새 화면은 `WebNovelApp.jsx`의 `route()`와 `TITLES`에 추가합니다. 맞지 않는 주소는 `NotFoundPage`로 보냅니다.
- 화면 안의 이동은 `<Link to>` 또는 `navigate(path, { replace })`를 씁니다. `<a href>`로 페이지를 새로 불러오거나 `window.location`을 직접 바꾸지 않습니다.
- 쿼리는 `useQuery(name)`으로 읽습니다. 로그인 후 돌아갈 주소(`?next=`)는 `safeNext()`로 검사합니다.
- 저장하지 않은 글이 있는 화면은 `setLeaveGuard()`로 이탈 확인을 등록하고, 화면을 떠날 때 해제합니다.
- 로그인이 필요한 화면은 `<RequireLogin>`(운영자 전용은 `admin`)으로 감쌉니다.

## 4. 디자인 토큰 및 스타일링 규칙 (필수)

- 화면 분위기는 **웹소설 출판사** 느낌을 유지합니다: 종이색 배경, 버건디 포인트, 명조 제목.
- 색상·글꼴·모서리·그림자는 반드시 기존 토큰(`var(--...)`)만 사용합니다.
  - 공통 토큰(`webnovel.css`): `--paper`, `--paper-deep`, `--card`, `--field`, `--field-line`, `--ink`, `--ink-soft`, `--line`, `--rule`, `--burgundy`(배경용), `--burgundy-deep`, `--burgundy-soft`, `--accent`(글자·테두리용), `--gold`, `--danger`, `--error-bg`, `--pinned`, `--footer`, `--pen-red/yellow/blue/green`, `--serif`, `--sans`, `--radius`, `--shadow`
  - 원고 저장소 전용 토큰(`manuscript.css`): `--ms-*`
- 임의의 Hex 색상(`#ffffff` 등)이나 매직 넘버를 새로 하드코딩하지 않습니다. (버건디 버튼 위의 `#fff` 글자색 등 기존 예외를 늘리지 않습니다.)
- **토큰은 라이트(`:root`)와 다크(`:root[data-theme='dark']`) 두 곳 모두에 정의해야 합니다.** 테마 전환은 `hooks/useTheme.js`가 담당합니다.
- 기존 토큰에 없는 값이 꼭 필요하면 임의로 추가하지 말고, 개발자에게 먼저 보고하고 승인을 받습니다.
- 스타일은 해당 CSS 파일에 클래스로 작성합니다. 인라인 `style`은 사용자 서식(원고 글꼴·크기·색)처럼 값이 동적인 경우에만 씁니다.
- 외부 디자인 시안(Stitch 등)을 참고할 때는 HTML/CSS를 그대로 복사하지 않습니다. 레이아웃 구조만 참고하고 기존 컴포넌트와 토큰으로 다시 구현합니다.
- 모바일 폭에서도 깨지지 않게 합니다. 화면 크기 분기가 필요하면 `useMediaQuery`를 씁니다.

## 5. 백엔드 API 연동 및 인증(JWT) 규칙

- 모든 엔드포인트, HTTP 메서드, Request/Response 필드는 **`../docs/API.md`** 를 기준으로 작성합니다. 명세에 없는 엔드포인트나 필드를 추측해서 만들지 않습니다. 필요하면 "서버에 없음"이라고 보고합니다.
- API 호출은 반드시 공통 인스턴스 **`src/api/client.js`의 `client`** 를 쓰고, 도메인별 파일(`src/api/*.js`)에 함수로 만듭니다. 컴포넌트에서 axios나 fetch를 직접 호출하지 않습니다.
- **요청에 `userId`를 넣지 않습니다.** 서버가 토큰으로 사용자를 구분합니다.
- 토큰 주입과 `401` 처리는 `client.js` 인터셉터가 맡습니다. 401이 오면 세션을 지우고, `RequireLogin`이 `/login?next=...`로 보냅니다. 개별 페이지에서 같은 처리를 다시 만들지 않습니다.
- 세션(토큰·사용자)은 `api/session.js`와 `useAuth()`로만 다룹니다. 토큰을 localStorage에서 직접 읽거나 쓰지 않습니다.
- 조회는 `useRequest(load, key)`, 저장·삭제는 `useSubmit()`의 `run()`을 씁니다. `useSubmit`은 진행 중 중복 요청을 막아 줍니다.
- 에러는 `ApiError { status, code, message, errors }` 하나로 다룹니다. `errors`(필드별 메시지)는 각 입력칸 아래에, `message`는 폼 상단에 보여 줍니다.
- 입력값 검사는 `utils/validation.js`에 두고, 규칙은 서버 검증과 같게 맞춥니다(서버가 한 번 더 검사합니다).
- 서버 날짜(`createdAt` 등)는 시간대가 없는 KST 문자열입니다. `new Date()`로 바꾸지 말고 `lib/format.js`의 `formatServerDate`, `formatServerDateTime`을 씁니다.
- 게시글 상세(`GET /api/posts/{id}`)는 호출할 때마다 조회수가 오릅니다. `posts.getPost()`를 그대로 사용합니다(중복 요청 방지 포함).
- 서버 API가 없는 기능(집필실, 공지사항)은 `lib/createStore.js`로 만든 localStorage 저장소를 씁니다. 사용자별 데이터는 키에 `userId`를 붙입니다(`wn-studio:{userId}`). localStorage 접근은 `lib/storage.js`처럼 try/catch로 감쌉니다.
- 정적·더미 데이터는 `data/`에 둡니다. 서버 API가 생긴 영역에는 더미 데이터를 쓰지 않습니다.

## 6. 핵심 도메인(웹소설 집필 & AI 퇴고) UI/UX 원칙

- **원고 유실 방지:** 저장하지 않은 수정본은 임시 저장(`manuscript/store.js`의 draft)하고, 화면을 떠날 때 확인합니다(`setLeaveGuard`).
- **AI 퇴고 호출:** 응답에 수십 초에서 수 분이 걸리고 비용이 듭니다. 호출 중에는 로딩 상태를 표시하고 버튼을 막아 중복 요청을 방지합니다. 타임아웃은 `episodeAi.js`의 값(6분)을 따릅니다.
- **결과 반영:** AI 결과로 원본을 바로 덮어쓰지 않습니다. `revise`(`apply: false`)로 제안을 받아 원문과 비교해 보여 주고, 작가가 수락한 항목만 `apply-edits`로 저장합니다. `NOT_FOUND`, `AMBIGUOUS` 항목은 이유와 함께 표시합니다.
- **작가 본인 데이터:** 작품·회차는 본인 것만 접근할 수 있습니다. 남의 작품(403)이나 없는 작품·회차(404)는 `novels/DeniedRedirect.jsx`로 내 작품 목록(`/novels?denied=1`)에 보내 안내합니다.
- **권한 표시:** 게시글·댓글의 수정은 작성자만, 삭제는 작성자 또는 ADMIN만 할 수 있습니다. 공지사항 작성·삭제는 ADMIN만 할 수 있습니다. 권한이 없으면 버튼을 숨깁니다.
- 글자 수는 `countChars()`(공백 포함·제외)로 셉니다.

## 7. 코드 스타일

- 기존 코드 형식을 따릅니다: 세미콜론 없음, 작은따옴표, 2칸 들여쓰기, import 경로에 확장자(`.js`, `.jsx`) 붙이기.
- 컴포넌트는 `function` 선언 + `export default`, 훅·유틸은 named export를 씁니다. 컴포넌트 파일은 `.jsx`, 로직 파일은 `.js`입니다.
- 화면 문구와 주석은 한국어로 씁니다. 주석은 "~합니다" 체로, *왜* 그렇게 했는지를 짧게 적습니다.
- 접근성: 버튼은 `<button type="button">`, 입력칸에는 라벨(`FormField`), 현재 메뉴에는 `aria-current`를 씁니다.

## 8. 절대 금지 사항 (Guardrails)

- 개발자의 명시적 지시 없이 `package.json`에 새 외부 라이브러리를 설치하지 않습니다. (React Router, 상태 관리 라이브러리, CSS 프레임워크 포함)
- 이미 완성되어 정상 작동 중인 인증 로직(`api/client.js`, `api/session.js`, `auth/`), 라우터(`hooks/usePath.js`, `WebNovelApp.jsx`), 공통 레이아웃(`Header`, `Footer`), 디자인 토큰을 임의로 수정하거나 리팩토링하지 않습니다. 새 라우트를 추가하는 것은 허용합니다.
- 새 기능을 추가할 때는 비슷한 기존 페이지·컴포넌트를 먼저 읽고 같은 패턴으로 작성합니다.
- 프론트 작업 중 서버 코드(`novel-server/`)를 고치지 않습니다. 서버 변경이 필요하면 먼저 보고합니다. API가 바뀌면 `docs/API.md`도 함께 고칩니다.
- localStorage 키 이름(`wn-session`, `wn-studio:{userId}`, `wn-ms-local:{userId}`, `wn-notices` 등)을 바꾸지 않습니다. 바꾸면 저장된 사용자 데이터를 읽지 못합니다.
- 작업을 마치면 `npm run build`와 `npm run lint`가 통과하는지 확인합니다.
