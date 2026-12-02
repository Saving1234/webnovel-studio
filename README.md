# webnovel-studio
This is an automated program for character creation and writing techniques tailored to various web novel genres.

웹소설 게시판과 집필 공간(작품·회차 관리, AI 원고 교정)을 제공하는 프로젝트입니다.

## 구성

| 폴더 | 내용 | 기술 |
|---|---|---|
| `novel-server/` | 백엔드 API 서버 | Java 21, Spring Boot 4, Spring Data JPA, Spring Security(JWT), Spring AI(Anthropic) |
| `react_ai/` | 프론트엔드 | React 19, Vite |
| `docs/` | API 명세, 기획 문서 | [API.md](docs/API.md), [SPEC.md](docs/SPEC.md) |

## 준비물

- **JDK 21**
- **Node.js** (Vite 8 이 지원하는 버전, LTS 권장)
- **PostgreSQL** DB (로컬 설치, Docker, Supabase 등 어느 것이든 가능)
- **Anthropic API 키** (AI 원고 교정 기능에 필요)

## 실행 방법

### 1. DB 준비

PostgreSQL 에 사용할 DB 를 하나 만듭니다. (PostgreSQL 은 DB 를 자동으로 만들지 않습니다)

```sql
CREATE DATABASE "novel-db" ENCODING 'UTF8';
```

테이블은 서버가 시작할 때 `novel-server/src/main/resources/db/schema.sql` 로 자동 생성됩니다. (여러 번 실행해도 안전)
Supabase 를 쓰는 경우 기본 DB 인 `postgres` 를 그대로 써도 됩니다.

### 2. 백엔드 환경 변수 설정

`novel-server/.env.example` 을 복사해 `novel-server/.env` 를 만들고 값을 채웁니다.

```powershell
cd novel-server
Copy-Item .env.example .env
```

| 키 | 필수 | 설명 |
|---|---|---|
| `DB_URL` | O | `jdbc:postgresql://<호스트>:<포트>/<DB이름>` 형식. URL 안에 사용자명/비밀번호를 넣지 않습니다 |
| `DB_USERNAME` | O | DB 사용자명 |
| `DB_PASSWORD` | O | DB 비밀번호 |
| `JWT_SECRET` | O | 로그인 토큰 서명 키. 32자 이상 임의 문자열 (생성 명령어는 `.env.example` 참고) |
| `ANTHROPIC_API_KEY` | O | Anthropic API 키 |
| `JWT_EXPIRATION` | | 로그인 유지 시간 (기본 `1h`) |
| `CORS_ALLOWED_ORIGINS` | | 프론트엔드 주소 (기본 `http://localhost:5174`) |
| `EPISODE_RULE_LOCATION` | | AI 교정 집필 규칙 파일 위치 (없으면 기본 규칙으로 동작) |

> OS 환경 변수나 IntelliJ 실행 설정(Environment variables)에 같은 이름의 값이 있으면 그 값이 `.env` 보다 우선합니다.
> 한 곳에만 두는 것을 권장합니다.

### 3. 백엔드 실행

```powershell
cd novel-server
.\gradlew bootRun
```

macOS / Linux 는 `./gradlew bootRun` 입니다. IntelliJ 에서는 `NovelServerApplication` 을 실행해도 됩니다.

- API 서버: http://localhost:8080
- Swagger UI: http://localhost:8080/swagger-ui.html

### 4. 프론트엔드 실행

```powershell
cd react_ai
Copy-Item .env.example .env
npm install
npm run dev
```

- 화면: http://localhost:5174
- 백엔드 주소가 다르면 `react_ai/.env` 의 `VITE_API_BASE_URL` 을 바꿉니다.

## 테스트

```powershell
cd novel-server
.\gradlew test
```

`NovelServerApplicationTests`(contextLoads) 는 실제 DB 에 접속하므로 `.env` 가 채워져 있어야 통과합니다.
나머지 단위 테스트는 DB 없이 동작합니다.

## 보안 주의

- `.env` 와 `application-local.yaml` 등 비밀 값이 들어간 파일은 `.gitignore` 로 제외되어 있습니다. 절대 커밋하지 마세요.
- `JWT_SECRET`, DB 비밀번호, API 키는 각자 새로 만들어 쓰고 공유하지 마세요.
- 값이 유출되었다고 의심되면 즉시 재발급하세요.
