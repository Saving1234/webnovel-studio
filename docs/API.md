# 웹소설 저장소 API 명세

> 기준일: 2026-12-01 · 서버: `novel-server/` (Spring Boot) · 프론트 호출부: `react_ai/src/api/`
>
> 프로젝트 진행 현황은 [SPEC.md](./SPEC.md)를 참고하세요. 실행 중인 서버의 Swagger UI(`http://localhost:8080/swagger-ui.html`)가 가장 정확한 최신 명세입니다.

## 목차

1. [공통 규칙](#1-공통-규칙)
2. [회원 `/api/users`](#2-회원-apiusers)
3. [게시판 `/api/posts`](#3-게시판-apiposts)
4. [댓글 `/api/posts/{postId}/comments`](#4-댓글-apipostspostidcomments)
5. [작품 `/api/novels`](#5-작품-apinovels)
6. [회차 `/api/novels/{novelId}/episodes`](#6-회차-apinovelsnovelidepisodes)
7. [AI 원고 교정 `/api/novels/{novelId}/episodes/{episodeId}/ai`](#7-ai-원고-교정)
8. [응답 객체](#8-응답-객체)
9. [Enum](#9-enum)
10. [에러 코드](#10-에러-코드)

### 엔드포인트 한눈에 보기

| 메서드 | 경로 | 인증 | 설명 |
|---|---|:---:|---|
| POST | `/api/users` | | 회원가입 |
| POST | `/api/users/login` | | 로그인 (토큰 발급) |
| GET | `/api/users/me` | 🔒 | 내 정보 |
| PATCH | `/api/users/me` | 🔒 | 내 정보 수정 |
| DELETE | `/api/users/me` | 🔒 | 회원 탈퇴 |
| GET | `/api/posts` | | 게시글 목록 (페이지) |
| GET | `/api/posts/scroll` | | 게시글 목록 (무한 스크롤) |
| GET | `/api/posts/{postId}` | | 게시글 상세 (조회수 +1) |
| POST | `/api/posts` | 🔒 | 게시글 작성 |
| PATCH | `/api/posts/{postId}` | 🔒 작성자 | 게시글 수정 |
| DELETE | `/api/posts/{postId}` | 🔒 작성자·ADMIN | 게시글 삭제 |
| GET | `/api/posts/{postId}/comments` | | 댓글 목록 |
| POST | `/api/posts/{postId}/comments` | 🔒 | 댓글 작성 |
| PATCH | `/api/posts/{postId}/comments/{commentId}` | 🔒 작성자 | 댓글 수정 |
| DELETE | `/api/posts/{postId}/comments/{commentId}` | 🔒 작성자·ADMIN | 댓글 삭제 |
| GET | `/api/novels` | 🔒 | 내 작품 목록 |
| GET | `/api/novels/{novelId}` | 🔒 본인 | 작품 상세 |
| POST | `/api/novels` | 🔒 | 작품 등록 |
| PATCH | `/api/novels/{novelId}` | 🔒 본인 | 작품 수정 |
| DELETE | `/api/novels/{novelId}` | 🔒 본인 | 작품 삭제 |
| GET | `/api/novels/{novelId}/episodes` | 🔒 본인 | 회차 목록 |
| GET | `/api/novels/{novelId}/episodes/{episodeId}` | 🔒 본인 | 회차 상세 |
| POST | `/api/novels/{novelId}/episodes` | 🔒 본인 | 회차 등록 |
| PATCH | `/api/novels/{novelId}/episodes/{episodeId}` | 🔒 본인 | 회차 수정 |
| DELETE | `/api/novels/{novelId}/episodes/{episodeId}` | 🔒 본인 | 회차 삭제 |
| POST | `/api/novels/{novelId}/episodes/{episodeId}/ai/revise` | 🔒 본인 | AI 교정 제안 (LLM 호출, 비용 발생) |
| POST | `/api/novels/{novelId}/episodes/{episodeId}/ai/apply-edits` | 🔒 본인 | 수락한 교정만 저장 |

🔒 = `Authorization: Bearer {accessToken}` 필요. "본인"은 작품의 작가 본인만 접근할 수 있다는 뜻이며, ADMIN도 남의 작품에는 접근할 수 없습니다.

---

## 1. 공통 규칙

| 항목 | 내용 |
|---|---|
| 기본 주소 | `http://localhost:8080` (프론트 환경 변수 `VITE_API_BASE_URL`) |
| 형식 | 요청·응답 모두 JSON (`Content-Type: application/json`) |
| CORS | `http://localhost:5174` 허용 (서버 환경 변수 `CORS_ALLOWED_ORIGINS`로 변경) |
| 시간 | `createdAt`, `updatedAt`은 시간대 없는 문자열 (예: `"2026-12-01T17:30:12.123456"`, KST 기준) |

### 1-1. 인증 (JWT)

- `POST /api/users/login`으로 받은 `accessToken`을 `Authorization: Bearer {accessToken}` 헤더에 넣습니다.
- 사용자는 토큰으로 구분하므로 **요청 본문이나 쿼리에 `userId`를 넣지 않습니다.**
- 토큰 유효 시간은 기본 1시간(`expiresIn`, 초 단위)입니다. 리프레시 토큰은 없으므로 만료되면 다시 로그인합니다.
- 로그아웃 API는 없습니다. 클라이언트가 저장한 토큰을 지웁니다.

### 1-2. 수정과 삭제

- `PATCH`는 부분 수정입니다. 보낸 필드만 바뀌고, 빠지거나 `null`인 필드는 그대로입니다.
- `DELETE`는 성공하면 `204 No Content`이며 본문이 없습니다.

### 1-3. 페이지 목록 → [`PageResponse<T>`](#pageresponset)

| 쿼리 | 기본값 | 설명 |
|---|---|---|
| `page` | `1` | **1부터 시작** |
| `size` | `20` | 최대 100 (넘으면 100으로 잘림) |
| `sort` | API별 | `필드,asc` 또는 `필드,desc`. 여러 개면 `sort`를 반복 (`?sort=viewCount,desc&sort=id,desc`) |

- 범위를 벗어난 `page`는 에러가 아니라 빈 `content`를 돌려줍니다.
- 정렬할 수 없는 필드를 보내면 `400 INVALID_SORT`입니다.

### 1-4. 에러 응답

```json
{
  "code": "INVALID_INPUT",
  "message": "입력값이 올바르지 않습니다.",
  "errors": { "email": "올바른 형식의 이메일 주소여야 합니다" }
}
```

- `errors`는 입력값 검증 실패(`INVALID_INPUT`)일 때 `필드명: 메시지` 형태로 채워지고, 그 밖에는 빈 객체입니다.
- 없는 경로(404)나 지원하지 않는 메서드(405)는 Spring 기본 에러 형식이라 `code`가 없습니다.
- 코드 목록은 [10. 에러 코드](#10-에러-코드)를 보세요.

---

## 2. 회원 `/api/users`

프론트: `react_ai/src/api/users.js`

### POST `/api/users` — 회원가입

인증 필요 없음. 응답에 토큰이 없으므로 가입 후 로그인을 따로 호출합니다.

| 필드 | 타입 | 필수 | 규칙 |
|---|---|:---:|---|
| `email` | string | ✓ | 이메일 형식, 최대 100자, 중복 불가 |
| `password` | string | ✓ | 8~64자 |
| `nickname` | string | ✓ | 2~30자, 중복 불가 |

```json
{ "email": "writer@example.com", "password": "password123", "nickname": "달빛작가" }
```

- `201 Created` → [`UserResponse`](#userresponse)
- `409 DUPLICATE_EMAIL`, `409 DUPLICATE_NICKNAME`, `400 INVALID_INPUT`

### POST `/api/users/login` — 로그인

인증 필요 없음.

| 필드 | 타입 | 필수 |
|---|---|:---:|
| `email` | string | ✓ |
| `password` | string | ✓ |

- `200 OK` → [`LoginResponse`](#loginresponse)

  ```json
  {
    "accessToken": "eyJhbGciOiJIUzI1NiJ9...",
    "tokenType": "Bearer",
    "expiresIn": 3600,
    "user": { "id": 1, "email": "writer@example.com", "nickname": "달빛작가", "role": "USER", "createdAt": "...", "updatedAt": "..." }
  }
  ```
- `401 INVALID_CREDENTIALS`: 이메일 또는 비밀번호가 틀림

### GET `/api/users/me` — 내 정보 🔒

- `200 OK` → [`UserResponse`](#userresponse)

### PATCH `/api/users/me` — 내 정보 수정 🔒

| 필드 | 타입 | 필수 | 규칙 |
|---|---|:---:|---|
| `nickname` | string | | 2~30자, 중복 불가 |
| `password` | string | | 8~64자 |

- `200 OK` → [`UserResponse`](#userresponse)
- `409 DUPLICATE_NICKNAME`

### DELETE `/api/users/me` — 회원 탈퇴 🔒

본인의 게시글·댓글·작품·회차가 모두 함께 삭제됩니다.

- `204 No Content`

---

## 3. 게시판 `/api/posts`

프론트: `react_ai/src/api/posts.js`

### GET `/api/posts` — 목록 (페이지)

인증 필요 없음. 쿼리는 [1-3](#1-3-페이지-목록--pageresponset)을 따릅니다.

- 기본 정렬: `id,desc` (최신순)
- 정렬 가능 필드: `id`, `title`, `viewCount`, `createdAt`, `updatedAt`
- `200 OK` → [`PageResponse`](#pageresponset)`<`[`PostSummaryResponse`](#postsummaryresponse)`>`

```
GET /api/posts?page=1&size=20&sort=createdAt,desc
```

### GET `/api/posts/scroll` — 목록 (무한 스크롤)

인증 필요 없음. 항상 최신순입니다.

| 쿼리 | 기본값 | 설명 |
|---|---|---|
| `lastId` | 없음 | 첫 요청에는 보내지 않고, 다음부터 직전 응답의 `nextCursor`를 넣습니다 |
| `size` | `20` | 1~100 |

- `200 OK` → [`CursorResponse`](#cursorresponset)`<`[`PostSummaryResponse`](#postsummaryresponse)`>`
- `hasNext`가 `false`면 `nextCursor`는 `null`입니다.

### GET `/api/posts/{postId}` — 상세

인증 필요 없음. **호출할 때마다 조회수가 1씩 오릅니다.** (프론트는 같은 글에 대해 동시에 나가는 중복 요청을 하나로 합칩니다.)

- `200 OK` → [`PostResponse`](#postresponse)
- `404 POST_NOT_FOUND`

### POST `/api/posts` — 작성 🔒

| 필드 | 타입 | 필수 | 규칙 |
|---|---|:---:|---|
| `title` | string | ✓ | 최대 200자 |
| `content` | string | ✓ | 공백 불가 |

- `201 Created` → [`PostResponse`](#postresponse)

### PATCH `/api/posts/{postId}` — 수정 🔒 작성자만

| 필드 | 타입 | 필수 | 규칙 |
|---|---|:---:|---|
| `title` | string | | 최대 200자 |
| `content` | string | | |

- `200 OK` → [`PostResponse`](#postresponse)
- `403 FORBIDDEN`, `404 POST_NOT_FOUND`

### DELETE `/api/posts/{postId}` — 삭제 🔒 작성자 또는 ADMIN

댓글도 함께 삭제됩니다.

- `204 No Content`
- `403 FORBIDDEN`, `404 POST_NOT_FOUND`

---

## 4. 댓글 `/api/posts/{postId}/comments`

프론트: `react_ai/src/api/comments.js`

### GET `/api/posts/{postId}/comments` — 목록

인증 필요 없음. 쿼리는 [1-3](#1-3-페이지-목록--pageresponset)을 따릅니다.

- 기본 정렬: `id,asc` (오래된 순)
- 정렬 가능 필드: `id`, `createdAt`, `updatedAt`
- `200 OK` → [`PageResponse`](#pageresponset)`<`[`CommentResponse`](#commentresponse)`>`

### POST `/api/posts/{postId}/comments` — 작성 🔒

| 필드 | 타입 | 필수 | 규칙 |
|---|---|:---:|---|
| `content` | string | ✓ | 최대 1000자 |

- `201 Created` → [`CommentResponse`](#commentresponse)
- `404 POST_NOT_FOUND`

### PATCH `/api/posts/{postId}/comments/{commentId}` — 수정 🔒 작성자만

| 필드 | 타입 | 필수 | 규칙 |
|---|---|:---:|---|
| `content` | string | ✓ | 최대 1000자 |

- `200 OK` → [`CommentResponse`](#commentresponse)
- `403 FORBIDDEN`, `404 COMMENT_NOT_FOUND`

### DELETE `/api/posts/{postId}/comments/{commentId}` — 삭제 🔒 작성자 또는 ADMIN

- `204 No Content`
- `403 FORBIDDEN`, `404 COMMENT_NOT_FOUND`

---

## 5. 작품 `/api/novels`

프론트: `react_ai/src/api/novels.js` · 모두 🔒, **작가 본인 작품만** (남의 작품은 `403 FORBIDDEN`)

### GET `/api/novels` — 내 작품 목록

- `200 OK` → [`NovelResponse`](#novelresponse)`[]` (최신순, 페이지 없음)

### GET `/api/novels/{novelId}` — 작품 상세

- `200 OK` → [`NovelResponse`](#novelresponse)
- `403 FORBIDDEN`, `404 NOVEL_NOT_FOUND`

### POST `/api/novels` — 작품 등록

| 필드 | 타입 | 필수 | 규칙 |
|---|---|:---:|---|
| `title` | string | ✓ | 최대 200자 |
| `genre` | [Genre](#genre) | ✓ | |
| `synopsis` | string | | |
| `status` | [NovelStatus](#novelstatus) | | 기본 `ONGOING` |

```json
{ "title": "회귀한 검성의 서재", "genre": "FANTASY", "synopsis": "...", "status": "ONGOING" }
```

- `201 Created` → [`NovelResponse`](#novelresponse)
- `400 INVALID_JSON`: `genre`·`status`에 없는 값을 보낸 경우

### PATCH `/api/novels/{novelId}` — 작품 수정

`title`(최대 200자), `genre`, `synopsis`, `status` 중 바꿀 필드만 보냅니다.

- `200 OK` → [`NovelResponse`](#novelresponse)

### DELETE `/api/novels/{novelId}` — 작품 삭제

모든 회차가 함께 삭제됩니다.

- `204 No Content`

---

## 6. 회차 `/api/novels/{novelId}/episodes`

프론트: `react_ai/src/api/episodes.js` · 모두 🔒, **작가 본인 작품만**

### GET `/api/novels/{novelId}/episodes` — 회차 목록

본문은 빠져 있습니다.

- `200 OK` → [`EpisodeSummaryResponse`](#episodesummaryresponse)`[]` (회차 번호순, 페이지 없음)

### GET `/api/novels/{novelId}/episodes/{episodeId}` — 회차 상세

- `200 OK` → [`EpisodeResponse`](#episoderesponse) (본문 + 공백 제외 글자 수 `charCount`)
- `404 EPISODE_NOT_FOUND`

### POST `/api/novels/{novelId}/episodes` — 회차 등록

| 필드 | 타입 | 필수 | 규칙 |
|---|---|:---:|---|
| `episodeNo` | number | ✓ | 양의 정수, 같은 작품 안에서 중복 불가 |
| `title` | string | ✓ | 최대 200자 |
| `content` | string | ✓ | 공백 불가, 길이 제한 없음 |

- `201 Created` → [`EpisodeResponse`](#episoderesponse)
- `409 DUPLICATE_EPISODE_NO`

### PATCH `/api/novels/{novelId}/episodes/{episodeId}` — 회차 수정

`episodeNo`(양수), `title`(최대 200자), `content` 중 바꿀 필드만 보냅니다.

- `200 OK` → [`EpisodeResponse`](#episoderesponse)
- `409 DUPLICATE_EPISODE_NO`: 다른 회차가 쓰는 번호로 바꾸려는 경우

### DELETE `/api/novels/{novelId}/episodes/{episodeId}` — 회차 삭제

- `204 No Content`

---

## 7. AI 원고 교정

경로: `/api/novels/{novelId}/episodes/{episodeId}/ai` · 프론트: `react_ai/src/api/episodeAi.js` · 모두 🔒, **작가 본인 작품만**

권장 흐름: `revise`(`apply: false`)로 제안을 받음 → 작가가 항목별로 수락 → 수락한 항목만 `apply-edits`로 저장.

### POST `.../ai/revise` — 교정 제안

**LLM을 호출하므로 비용이 들고, 응답에 수십 초에서 수 분이 걸립니다.** 서버 타임아웃은 5분이고, 프론트는 요청 타임아웃을 6분으로 둡니다.

| 필드 | 타입 | 필수 | 규칙 |
|---|---|:---:|---|
| `instruction` | string | | 추가 요청 (예: "대사를 자연스럽게"), 최대 1000자 |
| `apply` | boolean | | 기본 `false`. `false`면 미리보기만 하고 원고는 그대로 둡니다. `true`면 반영 가능한 항목을 모두 원고에 저장합니다 |

```json
{ "instruction": "대사를 자연스럽게", "apply": false }
```

- `200 OK` → [`EpisodeAiResponse`](#episodeairesponse)
- `502 AI_CALL_FAILED`, `500 AI_RULE_READ_FAILED`

### POST `.../ai/apply-edits` — 수락한 교정 저장

LLM을 호출하지 않습니다.

| 필드 | 타입 | 필수 | 규칙 |
|---|---|:---:|---|
| `edits` | array | ✓ | 1~200개 |
| `edits[].original` | string | ✓ | 원고에 있는 원래 문장 (공백 불가) |
| `edits[].revised` | string | ✓ | 바꿀 문장 (빈 문자열이면 삭제) |

```json
{ "edits": [ { "original": "그는 천천히 걸었다.", "revised": "그는 느릿하게 걸음을 옮겼다." } ] }
```

- `200 OK` → [`EpisodeAiResponse`](#episodeairesponse) (`applied: true`)
- 원고에서 `original`을 찾지 못했거나 여러 번 나오는 항목은 저장하지 않고, 해당 항목의 `status`로 알려줍니다.

---

## 8. 응답 객체

### UserResponse

| 필드 | 타입 | 설명 |
|---|---|---|
| `id` | number | |
| `email` | string | |
| `nickname` | string | |
| `role` | [Role](#role) | |
| `createdAt` | string | |
| `updatedAt` | string | |

### LoginResponse

| 필드 | 타입 | 설명 |
|---|---|---|
| `accessToken` | string | JWT |
| `tokenType` | string | 항상 `"Bearer"` |
| `expiresIn` | number | 유효 시간 (초) |
| `user` | [UserResponse](#userresponse) | |

### PostSummaryResponse

| 필드 | 타입 |
|---|---|
| `id` | number |
| `nickname` | string |
| `title` | string |
| `viewCount` | number |
| `createdAt` | string |

### PostResponse

| 필드 | 타입 |
|---|---|
| `id` | number |
| `userId` | number |
| `nickname` | string |
| `title` | string |
| `content` | string |
| `viewCount` | number |
| `createdAt` | string |
| `updatedAt` | string |

### CommentResponse

| 필드 | 타입 |
|---|---|
| `id` | number |
| `postId` | number |
| `userId` | number |
| `nickname` | string |
| `content` | string |
| `createdAt` | string |
| `updatedAt` | string |

### NovelResponse

| 필드 | 타입 |
|---|---|
| `id` | number |
| `userId` | number |
| `nickname` | string |
| `title` | string |
| `genre` | [Genre](#genre) |
| `synopsis` | string \| null |
| `status` | [NovelStatus](#novelstatus) |
| `createdAt` | string |
| `updatedAt` | string |

### EpisodeSummaryResponse

| 필드 | 타입 |
|---|---|
| `id` | number |
| `episodeNo` | number |
| `title` | string |
| `createdAt` | string |
| `updatedAt` | string |

### EpisodeResponse

| 필드 | 타입 | 설명 |
|---|---|---|
| `id` | number | |
| `novelId` | number | |
| `episodeNo` | number | |
| `title` | string | |
| `content` | string | 원고 본문 |
| `charCount` | number | 공백(줄바꿈 포함)을 뺀 글자 수 |
| `createdAt` | string | |
| `updatedAt` | string | |

### EpisodeAiResponse

| 필드 | 타입 | 설명 |
|---|---|---|
| `novelId` | number | |
| `episodeId` | number | |
| `episodeNo` | number | |
| `applied` | boolean | 원고에 저장했는지 |
| `summary` | string \| null | AI가 남긴 총평 |
| `appliedCount` | number | 반영된(반영 가능한) 항목 수 |
| `skippedCount` | number | 건너뛴 항목 수 |
| `edits` | EditResult[] | 아래 표 |
| `originalContent` | string | 교정 전 원고 |
| `revisedContent` | string | 반영 가능한 항목을 적용한 원고 |

`EditResult`

| 필드 | 타입 | 설명 |
|---|---|---|
| `type` | [EditType](#edittype) \| null | 수정 이유 분류 |
| `original` | string | 원래 문장 |
| `revised` | string | 바꿀 문장 |
| `reason` | string \| null | 수정 이유 |
| `status` | [EditStatus](#editstatus) | 반영 결과 |

### PageResponse\<T\>

| 필드 | 타입 | 설명 |
|---|---|---|
| `content` | T[] | |
| `size` | number | 페이지 크기 |
| `number` | number | 현재 페이지 (**1부터**) |
| `totalElements` | number | 전체 개수 |
| `totalPages` | number | 전체 페이지 수 |

### CursorResponse\<T\>

| 필드 | 타입 | 설명 |
|---|---|---|
| `content` | T[] | |
| `size` | number | 요청한 크기 |
| `hasNext` | boolean | 다음 페이지가 있는지 |
| `nextCursor` | number \| null | 다음 요청의 `lastId` (`hasNext`가 `false`면 `null`) |

---

## 9. Enum

### Role
`USER`, `ADMIN` (ADMIN 지정 API는 없으며 DB에서 직접 바꿉니다)

### Genre

| 값 | 화면 표시 |
|---|---|
| `FANTASY` | 판타지 |
| `MODERN_FANTASY` | 현대 판타지 |
| `ROMANCE` | 로맨스 |
| `ROMANCE_FANTASY` | 로맨스 판타지 |
| `MARTIAL_ARTS` | 무협 |
| `SF` | SF |
| `MYSTERY` | 미스터리/추리 |
| `HORROR` | 공포 |
| `LIGHT_NOVEL` | 라이트노벨 |
| `ETC` | 기타 |

### NovelStatus

| 값 | 화면 표시 |
|---|---|
| `ONGOING` | 연재 중 |
| `COMPLETED` | 완결 |
| `HIATUS` | 휴재 |

### EditType

| 값 | 화면 표시 |
|---|---|
| `RULE` | 집필 규칙 위반 |
| `AI_STYLE` | AI 같은 문체 |
| `FLOW` | 어색한 연결 |
| `EXPRESSION` | 부자연스러운 표현 |
| `SPELLING` | 맞춤법 |

### EditStatus

| 값 | 의미 |
|---|---|
| `APPLIED` | 반영됨 (미리보기에서는 반영 가능) |
| `NOT_FOUND` | 원고에서 `original`을 찾지 못함 |
| `AMBIGUOUS` | 같은 문장이 여러 번 있어 건너뜀 |
| `UNCHANGED` | 바뀌는 내용이 없음 |

---

## 10. 에러 코드

| HTTP | code | 메시지 | 발생 상황 |
|---|---|---|---|
| 400 | `INVALID_INPUT` | 입력값이 올바르지 않습니다. | 검증 실패 (`errors`에 필드별 메시지) |
| 400 | `INVALID_JSON` | 요청 본문(JSON) 형식이 올바르지 않거나, 허용되지 않은 값이 있습니다. | JSON 문법 오류, 없는 Enum 값 |
| 400 | `INVALID_SORT` | 정렬할 수 없는 항목입니다. | 허용되지 않은 `sort` 필드 |
| 401 | `UNAUTHORIZED` | 로그인이 필요합니다. | 토큰이 없거나 잘못됨 |
| 401 | `TOKEN_EXPIRED` | 로그인이 만료되었습니다. 다시 로그인해 주세요. | 토큰 만료 |
| 401 | `INVALID_CREDENTIALS` | 이메일 또는 비밀번호가 올바르지 않습니다. | 로그인 실패 |
| 403 | `FORBIDDEN` | 권한이 없습니다. | 남의 글·댓글 수정/삭제, 남의 작품 접근 |
| 404 | `USER_NOT_FOUND` | 유저를 찾을 수 없습니다. | |
| 404 | `POST_NOT_FOUND` | 게시글을 찾을 수 없습니다. | |
| 404 | `COMMENT_NOT_FOUND` | 댓글을 찾을 수 없습니다. | |
| 404 | `NOVEL_NOT_FOUND` | 작품을 찾을 수 없습니다. | |
| 404 | `EPISODE_NOT_FOUND` | 회차를 찾을 수 없습니다. | |
| 409 | `DUPLICATE_EMAIL` | 이미 사용 중인 이메일입니다. | 회원가입 |
| 409 | `DUPLICATE_NICKNAME` | 이미 사용 중인 닉네임입니다. | 회원가입, 닉네임 변경 |
| 409 | `DUPLICATE_EPISODE_NO` | 이미 존재하는 회차 번호입니다. | 회차 등록·번호 변경 |
| 500 | `AI_RULE_READ_FAILED` | 집필 규칙 파일을 읽지 못했습니다. | 규칙 파일은 있는데 읽기 실패 |
| 502 | `AI_CALL_FAILED` | AI 응답을 받지 못했습니다. 잠시 후 다시 시도해 주세요. | LLM 호출 실패 |

### 프론트에서만 쓰는 에러 코드

`react_ai/src/api/client.js`는 서버 응답이 없을 때 `status: 0`과 함께 아래 코드를 씁니다. 서버가 보내는 값이 아닙니다.

| code | 상황 |
|---|---|
| `NETWORK_ERROR` | 서버에 연결할 수 없음 |
| `TIMEOUT` | 응답 시간 초과 (기본 15초, AI 교정 6분) |

토큰을 보낸 요청이 401을 받으면 프론트는 저장한 세션을 지우고 로그아웃 처리합니다.
