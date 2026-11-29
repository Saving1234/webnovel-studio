# React ↔ Spring 서버 연동 프롬프트

> 아래 내용을 React 프로젝트의 AI 코딩 도구(또는 개발자)에게 그대로 전달하세요.

---

너는 React(Vite, `http://localhost:5174`) 프론트엔드를 이미 만들어진 Spring Boot REST API 서버에 연동하는 작업을 한다.
아래 명세가 서버의 실제 동작이다. 명세에 없는 엔드포인트나 필드를 지어내지 말고, 필요하면 "서버에 없음"이라고 알려라.

## 1. 기본 정보

| 항목 | 값 |
|---|---|
| API 기본 주소 | `http://localhost:8080` (환경 변수 `VITE_API_BASE_URL` 로 관리) |
| 공통 경로 | 모든 API 는 `/api/...` |
| 요청/응답 형식 | JSON (`Content-Type: application/json`) |
| CORS | 서버가 `http://localhost:5174` 를 허용함 (GET, POST, PATCH, DELETE, 헤더 `Authorization`, `Content-Type`). 프록시 없이 직접 호출 가능 |
| 인증 | **JWT (Bearer 토큰).** 로그인으로 받은 `accessToken` 을 매 요청 헤더에 넣는다 |
| API 문서 | Swagger UI `http://localhost:8080/swagger-ui.html` (우측 상단 Authorize 에 토큰 입력), OpenAPI JSON `http://localhost:8080/v3/api-docs/novel-server` |

### 1-1. 인증 (JWT)
1. `POST /api/users/login` 성공 응답:
   ```json
   { "accessToken": "eyJhbGciOi...", "tokenType": "Bearer", "expiresIn": 3600, "user": { "id": 1, "email": "...", "nickname": "...", "role": "USER", "createdAt": "...", "updatedAt": "..." } }
   ```
2. `accessToken` 과 `user` 를 저장한다 (예: Context + localStorage). `expiresIn` 은 초 단위 유효 시간(기본 1시간)이다.
3. 인증이 필요한 요청에는 헤더 `Authorization: Bearer {accessToken}` 를 넣는다. **요청 본문이나 쿼리에 `userId` 를 넣지 않는다.** 서버가 토큰으로 사용자를 판단한다.
4. 응답이 `401` 이면:
   - `code: "TOKEN_EXPIRED"` → "로그인이 만료되었습니다" 안내 후 저장한 토큰을 지우고 로그인 화면으로 이동 (돌아올 경로 기억)
   - `code: "UNAUTHORIZED"` → 토큰이 없거나 잘못됨. 마찬가지로 로그인 화면으로 이동
5. 로그아웃은 서버 API 없이 저장한 토큰과 사용자 정보를 지운다.
6. 리프레시 토큰은 없다. 만료되면 다시 로그인한다.
7. 쿠키를 쓰지 않으므로 `credentials: 'include'` 는 필요 없다.

### 1-2. 접근 권한 요약

| 대상 | 토큰 없이 | 토큰 필요 |
|---|---|---|
| 회원가입, 로그인 | ✅ | |
| 게시글 목록·상세, 댓글 목록 | ✅ | |
| 게시글·댓글 작성 / 수정·삭제 | | ✅ 작성자 본인 (삭제는 관리자도 가능) |
| 내 정보 조회·수정·탈퇴 | | ✅ |
| 작품·회차·AI 교정 (집필 공간) | | ✅ **작가 본인 작품만** (조회 포함, 관리자도 남의 작품은 접근 불가) |

## 2. 공통 규칙

### 2-1. 수정(PATCH)은 부분 수정
- 바꿀 필드만 보낸다. `null` 이거나 빠진 필드는 변경되지 않는다.

### 2-2. 삭제(DELETE)
- 성공 시 `204 No Content` (본문 없음 → `response.json()` 호출하지 말 것)

### 2-3. 페이지 번호 방식 목록 → `PageResponse<T>`
```json
{ "content": [ ... ], "size": 20, "number": 1, "totalElements": 35, "totalPages": 2 }
```
- 쿼리: `page`(1부터 시작), `size`(기본 20, **최대 100** — 넘기면 100으로 잘림), `sort`(`필드,asc|desc`, 여러 개면 `sort` 를 반복)
- `number` 도 1부터 시작한다. 범위를 벗어난 page 는 에러가 아니라 빈 `content` 를 돌려준다.
- 허용되지 않은 `sort` 필드는 `400 INVALID_SORT`.

### 2-4. 무한 스크롤 목록 → `CursorResponse<T>`
```json
{ "content": [ ... ], "size": 20, "hasNext": true, "nextCursor": 81 }
```
- 첫 요청은 `lastId` 없이, 다음 요청은 `lastId={직전 응답의 nextCursor}`.
- `hasNext` 가 `false` 면 더 불러오지 않는다 (`nextCursor` 는 `null`).

### 2-5. 날짜 형식
- `createdAt`, `updatedAt` 은 시간대 없는 서버 시간(KST) 문자열: `"2026-11-28T16:59:33.419828"`
- 화면 표시 시 한국 시간으로 그대로 해석한다 (UTC 로 변환하지 말 것).

### 2-6. 에러 응답
서버가 처리한 에러는 아래 형식이다.
```json
{ "code": "INVALID_INPUT", "message": "입력값이 올바르지 않습니다.", "errors": { "email": "올바른 형식의 이메일 주소여야 합니다" } }
```
- `message` 는 사용자에게 그대로 보여줘도 되는 한국어 문장이다.
- `errors` 는 필드별 검증 메시지(입력 폼 아래에 표시). 없으면 `{}`.
- 존재하지 않는 경로(404)나 지원하지 않는 메서드(405)는 Spring 기본 형식(`{timestamp, status, error, path}`)일 수 있으니, `code` 가 없으면 `status` 로 처리한다.

| HTTP | code | 의미 / 화면 처리 |
|---|---|---|
| 400 | `INVALID_INPUT` | 입력 검증 실패, 필수 파라미터 누락, 경로 숫자 형식 오류 → `errors` 를 필드에 표시 |
| 400 | `INVALID_JSON` | JSON 문법 오류 또는 enum 에 없는 값 |
| 400 | `INVALID_SORT` | 허용되지 않은 정렬 필드 |
| 401 | `UNAUTHORIZED` | 토큰 없음/잘못됨 → 로그인 화면 |
| 401 | `TOKEN_EXPIRED` | 토큰 만료 → 토큰 삭제 후 로그인 화면 |
| 401 | `INVALID_CREDENTIALS` | 로그인 실패 (이메일 또는 비밀번호 틀림 — 어느 쪽인지 구분하지 않음) |
| 403 | `FORBIDDEN` | 내 것이 아님 (수정/삭제, 남의 작품·회차 접근) |
| 404 | `USER_NOT_FOUND` `POST_NOT_FOUND` `NOVEL_NOT_FOUND` `EPISODE_NOT_FOUND` `COMMENT_NOT_FOUND` | 대상 없음 (탈퇴한 계정의 토큰으로 요청하면 `USER_NOT_FOUND`) |
| 409 | `DUPLICATE_EMAIL` `DUPLICATE_NICKNAME` `DUPLICATE_EPISODE_NO` | 중복 |
| 502 | `AI_CALL_FAILED` | AI 응답 실패 → "잠시 후 다시 시도" + 재시도 버튼 |
| 500 | `AI_RULE_READ_FAILED` | 서버 설정 문제 |

## 3. Enum 값

| 이름 | 값 |
|---|---|
| `Genre` | `FANTASY`(판타지), `MODERN_FANTASY`(현대 판타지), `ROMANCE`(로맨스), `ROMANCE_FANTASY`(로맨스 판타지), `MARTIAL_ARTS`(무협), `SF`, `MYSTERY`(미스터리/추리), `HORROR`(공포), `LIGHT_NOVEL`(라이트노벨), `ETC`(기타) |
| `NovelStatus` | `ONGOING`(연재 중), `COMPLETED`(완결), `HIATUS`(휴재) |
| `Role` | `USER`, `ADMIN` |
| `EditType` (AI 수정 종류) | `RULE`(집필 규칙 위반), `AI_STYLE`(AI 같은 문체), `FLOW`(어색한 연결), `EXPRESSION`(부자연스러운 표현), `SPELLING`(맞춤법) |
| `EditStatus` (AI 수정 반영 결과) | `APPLIED`(반영됨/반영 가능), `NOT_FOUND`(원문을 못 찾음), `AMBIGUOUS`(같은 문장이 여러 번 있어 건너뜀), `UNCHANGED`(변경 없음) |

## 4. API 명세 — 유저 · 게시판 · 댓글

> 🔓 = 토큰 없이 호출 가능, 🔒 = `Authorization: Bearer` 필요
> 작품(novel)·회차(episode)·AI 교정은 맨 아래 **6장** 에 정리되어 있다.

### 4-1. 유저 `/api/users`

| | 메서드 | URL | 기능 | 요청 | 응답 |
|---|---|---|---|---|---|
| 🔓 | POST | `/api/users` | 회원가입 | `{ email, password, nickname }` | `201` `UserResponse` |
| 🔓 | POST | `/api/users/login` | 로그인 → 토큰 발급 | `{ email, password }` | `200` `LoginResponse` / 실패 `401 INVALID_CREDENTIALS` |
| 🔒 | GET | `/api/users/me` | 내 정보 | - | `200` `UserResponse` |
| 🔒 | PATCH | `/api/users/me` | 내 닉네임/비밀번호 변경 | `{ nickname?, password? }` | `200` `UserResponse` |
| 🔒 | DELETE | `/api/users/me` | 회원 탈퇴 (게시글·댓글·작품·회차 모두 함께 삭제) | - | `204` |

- 검증: `email` 이메일 형식·최대 100자, `password` 8~64자, `nickname` 2~30자
- 중복: `409 DUPLICATE_EMAIL`, `409 DUPLICATE_NICKNAME`
- `UserResponse`: `{ id, email, nickname, role, createdAt, updatedAt }` (비밀번호는 응답에 없음)
- `LoginResponse`: `{ accessToken, tokenType: "Bearer", expiresIn, user: UserResponse }`
- 회원가입은 토큰을 주지 않는다. 가입 후 바로 로그인 API 를 호출해 토큰을 받는다.
- 다른 사람의 유저 정보를 조회하는 API 는 없다.

### 4-2. 게시판 `/api/posts`

| | 메서드 | URL | 기능 | 요청 | 응답 |
|---|---|---|---|---|---|
| 🔒 | POST | `/api/posts` | 글 작성 | `{ title, content }` | `201` `PostResponse` |
| 🔓 | GET | `/api/posts?page=1&size=20&sort=id,desc` | 글 목록 (페이지 번호) | 쿼리 | `200` `PageResponse<PostSummaryResponse>` |
| 🔓 | GET | `/api/posts/scroll?lastId=&size=20` | 글 목록 (무한 스크롤, 최신순) | 쿼리 | `200` `CursorResponse<PostSummaryResponse>` |
| 🔓 | GET | `/api/posts/{postId}` | 글 상세 (**호출할 때마다 조회수 +1**) | - | `200` `PostResponse` |
| 🔒 | PATCH | `/api/posts/{postId}` | 글 수정 (작성자만) | `{ title?, content? }` | `200` `PostResponse` |
| 🔒 | DELETE | `/api/posts/{postId}` | 글 삭제 (작성자 또는 관리자, 댓글도 삭제) | - | `204` |

- 정렬 가능 필드: `id`, `title`, `viewCount`, `createdAt`, `updatedAt` (기본 `id,desc`)
- 검증: `title` 최대 200자, `content` 필수
- `PostSummaryResponse`: `{ id, nickname, title, viewCount, createdAt }` (목록용, 본문 없음)
- `PostResponse`: `{ id, userId, nickname, title, content, viewCount, createdAt, updatedAt }`
- ⚠️ 상세 조회가 조회수를 올리므로, React StrictMode 개발 환경에서 effect 가 두 번 실행되면 조회수가 2 오른다. React Query 등으로 중복 호출을 막거나, 개발 환경의 현상임을 감안한다.

### 4-3. 댓글 `/api/posts/{postId}/comments`

| | 메서드 | URL | 기능 | 요청 | 응답 |
|---|---|---|---|---|---|
| 🔒 | POST | `/api/posts/{postId}/comments` | 댓글 작성 | `{ content }` | `201` `CommentResponse` |
| 🔓 | GET | `/api/posts/{postId}/comments?page=1&size=20` | 댓글 목록 (기본 오래된 순) | 쿼리 | `200` `PageResponse<CommentResponse>` |
| 🔒 | PATCH | `/api/posts/{postId}/comments/{commentId}` | 댓글 수정 (작성자만) | `{ content }` | `200` `CommentResponse` |
| 🔒 | DELETE | `/api/posts/{postId}/comments/{commentId}` | 댓글 삭제 (작성자 또는 관리자) | - | `204` |

- 정렬 가능 필드: `id`, `createdAt`, `updatedAt` (기본 `id,asc`)
- 검증: `content` 필수, 최대 1000자
- `CommentResponse`: `{ id, postId, userId, nickname, content, createdAt, updatedAt }`

## 5. 구현 요청 사항

1. **API 모듈 분리**: `src/api/` 에 `client`(기본 주소, JSON 처리, 토큰 헤더, 에러 변환), 그리고 `users`, `posts`, `comments`, `novels`, `episodes`, `episodeAi` 모듈을 만든다.
2. **토큰 헤더**: `client` 가 저장된 `accessToken` 이 있으면 모든 요청에 `Authorization: Bearer {token}` 을 자동으로 붙인다.
3. **에러 변환**: 응답이 2xx 가 아니면 `{ status, code, message, errors }` 형태의 에러 객체로 throw 한다. `204` 는 본문을 읽지 않는다. `401`(`UNAUTHORIZED` / `TOKEN_EXPIRED`)은 한 곳에서 처리해 토큰을 지우고 로그인 화면으로 보낸다.
4. **타입 정의**: Response/Request/Enum 을 TypeScript 타입으로 정의한다 (TS 프로젝트가 아니면 JSDoc). OpenAPI JSON 으로 자동 생성해도 된다.
5. **인증 상태**: 로그인/회원가입 화면, `AuthContext`(토큰 + 사용자, localStorage 동기화), 로그인 필요한 페이지를 감싸는 보호 라우트(로그인 안 했으면 로그인 화면으로)를 만든다. 앱 시작 시 저장된 토큰이 있으면 `GET /api/users/me` 로 유효한지 확인한다.
6. **목록 화면**: 게시판은 `PageResponse` 로 페이지네이션(1부터), 또는 `/scroll` 로 무한 스크롤. 댓글은 `PageResponse`.
7. **권한 UI**: 수정/삭제 버튼은 응답의 `userId` 가 현재 사용자 `id` 와 같을 때만 보여준다 (관리자는 삭제 버튼만 추가로 보임). 서버도 403 으로 막지만 UI 에서도 숨긴다.
8. **환경 변수**: `.env` 에 `VITE_API_BASE_URL=http://localhost:8080`.
9. 명세와 서버 응답이 다르면 추측해서 맞추지 말고, Swagger(`/swagger-ui.html`)에서 실제 응답을 확인한 뒤 알려라.

---

## 6. 작품(novel) · 회차(episode) API 상세 — 집필 공간

### 6-0. 개념
- **작품(novel)**: 작가의 작품 정보(제목, 장르, 시놉시스, 연재 상태). 원고를 담는 폴더 역할.
- **회차(episode)**: 실제 원고를 쓰는 곳. 작품 안에 1화, 2화 … 로 쌓인다. **AI 교정도 회차 단위로 동작한다.**
- 집필 공간은 **비공개**다. 모든 API 가 🔒 토큰 필요이고, **작가 본인 작품만** 조회·수정할 수 있다. 남의 작품 id 로 접근하면 `403 FORBIDDEN` (관리자도 동일).
- 요청에 `userId` 를 넣지 않는다. 작가는 토큰으로 판단한다.

### 6-1. 작품 `/api/novels`

| 메서드 | URL | 기능 | 요청 | 응답 |
|---|---|---|---|---|
| POST | `/api/novels` | 작품 등록 | `{ title, genre, synopsis?, status? }` | `201` `NovelResponse` |
| GET | `/api/novels` | **내** 작품 목록 (최신순, 페이징 없음) | - | `200` `NovelResponse[]` |
| GET | `/api/novels/{novelId}` | 작품 상세 | - | `200` `NovelResponse` |
| PATCH | `/api/novels/{novelId}` | 작품 수정 (바꿀 값만) | `{ title?, genre?, synopsis?, status? }` | `200` `NovelResponse` |
| DELETE | `/api/novels/{novelId}` | 작품 삭제 (**모든 회차도 함께 삭제**) | - | `204` |

- 검증: `title` 필수·최대 200자, `genre` 필수(`Genre` enum)
- `status` 를 생략하면 `ONGOING`
- `NovelResponse`: `{ id, userId, nickname, title, genre, synopsis, status, createdAt, updatedAt }`
- 에러: 없는 작품 `404 NOVEL_NOT_FOUND`, 남의 작품 `403 FORBIDDEN`, 잘못된 genre/status 값 `400 INVALID_JSON`

### 6-2. 회차 원고 `/api/novels/{novelId}/episodes`

| 메서드 | URL | 기능 | 요청 | 응답 |
|---|---|---|---|---|
| POST | `/api/novels/{novelId}/episodes` | 회차 등록 | `{ episodeNo, title, content }` | `201` `EpisodeResponse` |
| GET | `/api/novels/{novelId}/episodes` | 회차 목록 (회차 번호순, **본문 제외**) | - | `200` `EpisodeSummaryResponse[]` |
| GET | `/api/novels/{novelId}/episodes/{episodeId}` | 회차 상세 (본문 포함) | - | `200` `EpisodeResponse` |
| PATCH | `/api/novels/{novelId}/episodes/{episodeId}` | 회차 수정 = 원고 저장 (바꿀 값만) | `{ episodeNo?, title?, content? }` | `200` `EpisodeResponse` |
| DELETE | `/api/novels/{novelId}/episodes/{episodeId}` | 회차 삭제 | - | `204` |

- 검증: `episodeNo` 필수·1 이상, `title` 필수·최대 200자, `content` 필수
- 같은 작품 안에서 `episodeNo` 가 겹치면 `409 DUPLICATE_EPISODE_NO` (회차 번호를 바꿀 때도 동일)
- `EpisodeSummaryResponse`: `{ id, episodeNo, title, createdAt, updatedAt }` — 목록이 가볍도록 본문이 없다
- `EpisodeResponse`: `{ id, novelId, episodeNo, title, content, charCount, createdAt, updatedAt }` — `charCount` 는 공백 제외 글자 수(서버 계산)
- 에러: 없는 회차 또는 다른 작품의 회차 id `404 EPISODE_NOT_FOUND`, 남의 작품 `403 FORBIDDEN`
- 새 회차 등록 시 다음 번호는 목록의 마지막 `episodeNo + 1` 로 제안한다.

### 6-3. 회차 AI 교정 `/api/novels/{novelId}/episodes/{episodeId}/ai`

| 메서드 | URL | 기능 | 요청 | 응답 |
|---|---|---|---|---|
| POST | `/api/novels/{novelId}/episodes/{episodeId}/ai/revise` | AI 가 원고에서 고칠 부분(AI 같은 문체, 어색한 연결, 규칙 위반, 맞춤법 등)을 찾아 제안 (**LLM 호출, 비용 발생, 수십 초~수 분 소요**) | `{ instruction?, apply? }` | `200` `EpisodeAiResponse` |
| POST | `/api/novels/{novelId}/episodes/{episodeId}/ai/apply-edits` | 작가가 수락한 수정 항목만 원고에 저장 (LLM 호출 없음, 즉시, 비용 없음) | `{ edits: [{ original, revised }] }` | `200` `EpisodeAiResponse` |

- `revise` 요청
  - `instruction`: 작가 추가 요청(선택, 최대 1000자). 예) "대사를 더 자연스럽게"
  - `apply`: 기본 `false` = 미리보기만(원고 저장 안 함). `true` = 반영 가능한 항목을 바로 저장
  - 남의 원고면 `403` (이 경우 AI 는 호출되지 않아 비용도 없음)
  - 고칠 곳이 없으면 `edits` 가 빈 배열이고 `summary` 에 이유가 온다 (에러 아님)
- `apply-edits` 요청: `edits` 1~200개, `original` 공백 불가, `revised` 는 빈 문자열 가능(= 해당 문장 삭제)
- `EpisodeAiResponse`
  ```ts
  {
    novelId: number; episodeId: number; episodeNo: number;
    applied: boolean;          // 원고에 실제로 저장됐는지
    summary: string | null;    // AI 총평 (apply-edits 응답에서는 null)
    appliedCount: number;      // 반영된(또는 반영 가능한) 항목 수
    skippedCount: number;      // 건너뛴 항목 수
    edits: { type: EditType | null; original: string; revised: string; reason: string | null; status: EditStatus }[];
    originalContent: string;   // 교정 전 원고
    revisedContent: string;    // APPLIED 항목을 모두 반영한 원고 (미리보기)
  }
  ```

### 6-4. 권장 화면 구성과 흐름

```
[내 작품 목록]  GET /api/novels
   └ 작품 만들기 (모달)  POST /api/novels
   └ 작품 클릭
[작품 상세 + 회차 목록]  GET /api/novels/{id}  +  GET /api/novels/{id}/episodes
   └ 작품 정보 수정/삭제  PATCH / DELETE /api/novels/{id}   (삭제 시 "모든 회차가 삭제됩니다" 확인창)
   └ 새 회차  POST /api/novels/{id}/episodes   (episodeNo 기본값 = 마지막 번호 + 1)
   └ 회차 클릭
[원고 편집기]  GET /api/novels/{id}/episodes/{episodeId}
   └ 저장  PATCH .../episodes/{episodeId}  { content }   (글자 수는 응답 charCount 로 갱신)
   └ AI 교정 패널
        1. (저장 안 한 변경이 있으면 먼저 PATCH 로 저장 — 서버는 DB 에 저장된 원고로 교정함)
        2. POST .../ai/revise { instruction?, apply: false }  — 로딩 표시, 버튼 중복 클릭 방지, 타임아웃 최소 5분
        3. summary 를 상단에, edits 를 카드 목록으로: type 배지, original → revised (취소선/강조), reason
        4. status 가 APPLIED 인 항목만 체크박스로 선택 가능. NOT_FOUND / AMBIGUOUS / UNCHANGED 는 비활성 + 안내 문구
        5. "선택 항목 반영" → POST .../ai/apply-edits { edits: [{ original, revised }] }
           → 응답 revisedContent 로 편집기 내용 갱신 (이미 서버에 저장됨)
        6. originalContent / revisedContent 로 전체 비교(diff) 보기를 제공해도 된다
        7. 502 AI_CALL_FAILED → "AI 응답을 받지 못했습니다" + 재시도 버튼 (원고는 바뀌지 않음)
```

- 구현 요청
  1. `src/api/novels`, `src/api/episodes`, `src/api/episodeAi` 모듈로 위 URL 을 함수로 감싼다. 예) `novelsApi.list()`, `episodesApi.update(novelId, episodeId, body)`, `episodeAiApi.revise(novelId, episodeId, { instruction, apply })`, `episodeAiApi.applyEdits(novelId, episodeId, edits)`
  2. 집필 공간 라우트(`/novels/**`)는 전부 보호 라우트로 감싼다.
  3. `403`(남의 작품)이나 `404`(없는 작품/회차)면 "접근할 수 없는 작품입니다" 안내 후 내 작품 목록으로 보낸다.
  4. 원고 편집기는 저장하지 않은 변경이 있을 때 페이지 이탈 경고를 띄운다.
