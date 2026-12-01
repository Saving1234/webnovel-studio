# 웹소설 저장소 (webnovel-studio) — 작업 현황

> 기준일: 2026-12-01 · 기준 커밋: `4451d9c one day` + 커밋하지 않은 서버 변경 2건 (아래 §5)
>
> - 프론트엔드: `react_ai/` (React 19 + Vite 8, axios, 포트 **5174** 고정)
> - 서버: `novel-server/` (Spring Boot, Spring Security + JWT, JPA, Spring AI(Anthropic), Swagger)
> - 서버 측 연동 가이드 원문: [`novel-server/docs/react-integration-prompt.md`](../novel-server/docs/react-integration-prompt.md)

---

## 1. 목표 대비 진행 현황

| # | 목표 | 상태 | 구현 위치 / 비고 |
|---|---|---|---|
| 1 | **장르별 리포트** (캐릭터성·에피소드·전체 플롯·전개방식) | ✅ 완료 (더미 데이터) | `/genres`, `/genres/{id}` · `data/genreGuides.js`에 10개 장르(회귀·빙의·로판·현판·판타지·무협·로맨스·BL·게임판타지·딸깍). 서버 API는 없음 |
| 2 | **집필 공간** – 설정 정리 폴더 | ✅ 완료 (localStorage) | `/studio` · 기본 폴더: 브레인스토밍·캐릭터성·에피소드·전체 플롯·전개방식·원고, 폴더별 템플릿 제공 |
| 3 | 브레인스토밍 폴더 | ✅ 완료 | `/studio/brainstorm` |
| 4 | 사용자가 직접 폴더·파일 추가 | ✅ 완료 | 폴더 추가/이름변경/삭제, 파일 추가/수정/삭제 (`stores/studioStore.js`, 사용자별 `wn-studio:{userId}`) |
| 5 | 웹소설 출판사 느낌의 디자인 | ✅ 완료 | `webnovel.css`, `manuscript/manuscript.css`, 라이트/다크 테마(`wn-theme`) |
| 6 | **투고 링크** (투고하다, 장르별 출판사) | ✅ 완료 (정적 데이터) | `/publishers` · `data/publishers.js`에 출판사 20곳 + 장르 태그 + 투고하다 링크 (2026-11-27 확인분) |
| 7 | **공지사항** (출판사 이벤트·투고 공지) | ⚠️ 프론트만 | `/notice`, `/notice/{id}` · 서버에 공지 API가 없어 localStorage(`wn-notices`) + 더미 공지. 작성·삭제는 `role === 'ADMIN'`만 |
| 8 | 회원가입·로그인·로그아웃 | ✅ 서버 연동 | `/signup`, `/login` · 로그아웃은 토큰 삭제(서버 API 없음) |
| 9 | localStorage 저장 | ✅ 완료 | 세션(`wn-session`), 집필실, 원고 서식/임시저장, 공지, 연습장, 테마 |
| 10 | **JWT 토큰으로 서버 연동** | ✅ 완료 | `api/client.js`가 `Authorization: Bearer` 자동 첨부, 401 시 자동 로그아웃, 만료 시각에 자동 로그아웃, 탭 간 동기화 |
| 11 | 로그인 유효성 검사 | ✅ 완료 | `utils/validation.js` (서버 규칙과 동일: 이메일 ≤100, 비밀번호 8~64, 필명 2~30) + 서버 400 `errors` 필드별 표시 |
| 12 | **게시판** (공지 옆, 회원·운영자 모두 작성) | ✅ 서버 연동 | `/board`, `/board/{id}`, `/board/new`, `/board/{id}/edit` + 댓글. 삭제는 작성자 또는 ADMIN |
| 13 | **주소 분리** (폴더/파일마다 URL) | ✅ 완료 | History API 기반 자체 라우터(`hooks/usePath.js`). 미저장 글 이탈 방지(leave guard) 포함 |
| 14 | 기존 `components` 폴더의 .jsx 활용 | ✅ (위치 변경) | 컴포넌트는 `src/webnovel/components/`에 있음. `src/App.jsx`·`App.css`는 Vite 기본 템플릿 그대로이며 **사용되지 않음** (`main.jsx`는 `WebNovelApp`을 렌더링) |
| 15 | 더미 데이터 | ✅ 완료 | 장르 리포트, 출판사, 공지사항. 서버 기능이 생긴 영역(회원·게시판·작품·회차)은 더미 대신 실제 API 사용 |

### 목표 외에 추가로 구현된 것
- **내 작품 / 회차 관리** (`/novels/...`) — 서버 연동
- **원고 저장소** (`/manuscript/{novelId}/{episodeId}`) — 바인더·코르크보드·에디터. 폴더=작품, 문서=회차(서버), 서식·메모·임시저장은 localStorage
- **AI 원고 교정** — 제안 미리보기 → 항목별 수락 → 수락분만 저장 (`AiRevision.jsx`, `AiCoaching.jsx`)
- **연습장** (`/practice`) — 글꼴·크기·색 설정 + 자동 저장
- 저장한 문구 목록, 서버 상태 표시(`ApiStatus.jsx`), 404 페이지

### 빌드 상태 (2026-12-01 확인)
- `npm run build` ✅ 성공 · `npm run lint` (oxlint) ✅ 경고 없음
- 서버는 DB·환경 변수가 필요해 이번에 실행 확인하지 않음

---

## 2. 화면 주소 (프론트 라우트)

| 주소 | 화면 | 데이터 출처 | 로그인 |
|---|---|---|---|
| `/` | 홈 (최신 게시글 등) | 서버 `/api/posts` | |
| `/genres` · `/genres/{genreId}` | 장르 리포트 목록 · 상세 | 더미 | |
| `/studio` · `/studio/{folderId}` · `/studio/{folderId}/{fileId}` | 집필실 | localStorage | 필요 |
| `/manuscript` · `/manuscript/{novelId}` · `/manuscript/{novelId}/{episodeId}` | 원고 저장소 | 서버 + localStorage | 필요 |
| `/novels` · `/novels/new` · `/novels/{novelId}` · `/novels/{novelId}/episodes/new` · `/novels/{novelId}/episodes/{episodeId}` | 내 작품·회차 | 서버 | 필요 |
| `/publishers` | 투고 출판사 | 정적 데이터 | |
| `/notice` · `/notice/{id}` | 공지사항 | localStorage(더미) | 작성은 ADMIN |
| `/board` · `/board/new` · `/board/{id}` · `/board/{id}/edit` | 게시판 | 서버 | 작성은 필요 |
| `/login` · `/signup` | 로그인·회원가입 | 서버 | |
| `/practice` | 연습장 | localStorage | |

---

## 3. 서버 연동 엔드포인트

API 명세는 [API.md](./API.md)로 옮겼습니다. 엔드포인트 27개(회원 5, 게시판 6, 댓글 4, 작품 5, 회차 5, AI 교정 2)의 요청·응답 필드, 검증 규칙, Enum, 에러 코드가 들어 있습니다.

| 영역 | 경로 | 프론트 호출부 |
|---|---|---|
| 회원 | `/api/users` | `api/users.js` |
| 게시판 | `/api/posts` | `api/posts.js` |
| 댓글 | `/api/posts/{postId}/comments` | `api/comments.js` |
| 작품 | `/api/novels` | `api/novels.js` |
| 회차 | `/api/novels/{novelId}/episodes` | `api/episodes.js` |
| AI 교정 | `/api/novels/{novelId}/episodes/{episodeId}/ai` | `api/episodeAi.js` |

---

## 4. 서버 API가 없어 프론트에만 있는 데이터 (localStorage 키)

| 키 | 내용 | 서버화 시 필요한 것 |
|---|---|---|
| `wn-session` | accessToken, 만료 시각, 사용자 정보 | – (그대로 유지) |
| `wn-studio:{userId}` | 집필실 폴더·파일 | 폴더/파일 CRUD API |
| `wn-ms-local:{userId}` | 원고 서식·시놉시스·메모, 미저장 수정본, 미등록 새 문서 | (선택) 회차 메타데이터 필드 |
| `wn-notices` | 공지사항 (더미 시드) | 공지 CRUD API + ADMIN 권한 |
| `wn-theme` | 라이트/다크 테마 | – |
| `webnovel-practice-text`, `webnovel-practice-style` | 연습장 본문·서식 | – |
| `webnovel-saved-phrases` | 저장한 문구 | (선택) |

장르 리포트(`genreGuides.js`)와 출판사 목록(`publishers.js`)은 코드에 들어 있는 정적 데이터입니다.

`createStore`의 `set` 안에서 API를 호출하도록 바꾸면 화면 코드는 그대로 두고 서버로 옮길 수 있게 되어 있습니다.

---

## 5. 확인이 필요한 점 / 남은 작업

1. **DB를 MySQL에서 PostgreSQL로 옮겼습니다 (2026-12-01, 아직 커밋 전).** `build.gradle`, `application.yaml`, `db/schema.sql`을 PostgreSQL용으로 바꿨습니다. 테이블 구조는 그대로입니다. PostgreSQL은 DB를 자동으로 만들지 않으므로 처음 한 번 `CREATE DATABASE "novel-db";`를 실행해야 합니다. 실제 PostgreSQL에서 서버를 띄워 보는 확인은 아직 하지 않았습니다. `Episode.content` 엔티티의 `columnDefinition`은 `"TEXT"`로 바꿨습니다(`ddl-auto: validate` 유지). DB 접속 값은 환경 변수 또는 `novel-server/.env`(`.env.example` 참고)에서 읽습니다. 서버를 새로 시작하므로 브라우저 localStorage(§4)도 비우고 시작합니다.
2. **공지사항 서버 API가 없습니다.** 지금은 브라우저마다 따로 저장되므로, 운영자가 올린 공지를 다른 사용자가 볼 수 없습니다.
3. **집필실(설정 폴더·파일) 서버 API가 없습니다.** 다른 기기에서는 내용이 보이지 않습니다.
4. **ADMIN으로 지정하는 기능이 없습니다.** 운영자 계정을 만들려면 DB에서 `users.role`을 직접 `ADMIN`으로 바꿔야 합니다.
5. **게시글 검증 규칙이 프론트와 서버가 다릅니다.** 프론트(`validatePost`)는 제목 2~60자·본문 10~5,000자로 서버보다 엄격하고, 서버는 제목 ≤200자·본문 길이 제한 없음입니다. 어느 쪽에 맞출지 정해야 합니다.
6. **집필 규칙 파일 `prompts/episode/rule.md`가 없습니다.** 파일이 없으면 서버가 기본 규칙으로 진행하므로 에러는 나지 않지만, 필요하면 추가하거나 `EPISODE_RULE_LOCATION`으로 위치를 지정하면 됩니다.
7. **`src/App.jsx`와 `src/App.css`는 Vite 기본 템플릿이고 사용되지 않습니다.** 정리 대상입니다. `react_ai/README.md`도 템플릿 그대로입니다.
8. **출판사 투고 정보는 2026-11-27 기준입니다.** 투고 접수 여부가 자주 바뀌므로 주기적으로 갱신해야 합니다.
9. **장르 리포트는 정적 더미 데이터입니다.** "지금 시장에 맞는" 내용을 반영하려면 데이터를 갱신하는 방식(서버 API, 관리자 편집 등)을 정해야 합니다.

### 서버 실행에 필요한 환경 변수
`DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`(32바이트 이상), `ANTHROPIC_API_KEY` · 선택: `JWT_EXPIRATION`, `CORS_ALLOWED_ORIGINS`, `EPISODE_RULE_LOCATION`
