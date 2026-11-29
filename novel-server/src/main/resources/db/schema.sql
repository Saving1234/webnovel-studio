-- =====================================================================
--  novel-db 스키마 (MySQL 8.x, InnoDB, utf8mb4)
--  - 제2정규형: 모든 테이블이 단일 대리키(id)를 PK로 사용 -> 부분 함수 종속 없음
--  - 제3정규형: 다른 테이블에서 얻을 수 있는 값(작성자 닉네임, 회차의 작가,
--               본문에서 계산되는 글자 수 등)은 저장하지 않음 -> 이행 종속 없음
--
--  애플리케이션 실행 시 spring.sql.init 으로 자동 실행됩니다.
--  (DB 자체는 JDBC URL 의 createDatabaseIfNotExist=true 로 생성)
--
--  IntelliJ / Workbench 등에서 직접 실행할 경우 아래 두 줄을 먼저 실행하세요.
--    CREATE DATABASE IF NOT EXISTS `novel-db` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
--    USE `novel-db`;
-- =====================================================================

-- 제거된 테이블 (집필 규칙 기능 삭제)
DROP TABLE IF EXISTS writing_rules;

-- ---------------------------------------------------------------------
-- 1. users : 유저
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id          BIGINT       NOT NULL AUTO_INCREMENT COMMENT '유저 ID',
    email       VARCHAR(100) NOT NULL COMMENT '로그인 이메일',
    password    VARCHAR(255) NOT NULL COMMENT 'BCrypt 암호화 비밀번호',
    nickname    VARCHAR(30)  NOT NULL COMMENT '닉네임',
    role        VARCHAR(20)  NOT NULL DEFAULT 'USER' COMMENT '권한 (USER, ADMIN)',
    created_at  DATETIME(6)  NOT NULL COMMENT '생성 일시',
    updated_at  DATETIME(6)  NOT NULL COMMENT '수정 일시',
    PRIMARY KEY (id),
    CONSTRAINT uk_users_email    UNIQUE (email),
    CONSTRAINT uk_users_nickname UNIQUE (nickname)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci COMMENT = '유저';

-- ---------------------------------------------------------------------
-- 2. posts : 게시판 (users 1 : N posts)
--    작성자 닉네임은 users 에서 조회하므로 저장하지 않음 (3NF)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS posts (
    id          BIGINT       NOT NULL AUTO_INCREMENT COMMENT '게시글 ID',
    user_id     BIGINT       NOT NULL COMMENT '작성자 ID',
    title       VARCHAR(200) NOT NULL COMMENT '제목',
    content     TEXT         NOT NULL COMMENT '본문',
    view_count  INT          NOT NULL DEFAULT 0 COMMENT '조회수',
    created_at  DATETIME(6)  NOT NULL COMMENT '생성 일시',
    updated_at  DATETIME(6)  NOT NULL COMMENT '수정 일시',
    PRIMARY KEY (id),
    INDEX idx_posts_user_id (user_id),
    CONSTRAINT fk_posts_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci COMMENT = '게시판';

-- ---------------------------------------------------------------------
-- 3. novels : 집필 저장소 - 작품 (users 1 : N novels)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS novels (
    id          BIGINT       NOT NULL AUTO_INCREMENT COMMENT '작품 ID',
    user_id     BIGINT       NOT NULL COMMENT '작가 ID',
    title       VARCHAR(200) NOT NULL COMMENT '작품 제목',
    genre       VARCHAR(30)  NOT NULL COMMENT '장르',
    synopsis    TEXT         NULL COMMENT '시놉시스',
    status      VARCHAR(20)  NOT NULL DEFAULT 'ONGOING' COMMENT '연재 상태 (ONGOING, COMPLETED, HIATUS)',
    created_at  DATETIME(6)  NOT NULL COMMENT '생성 일시',
    updated_at  DATETIME(6)  NOT NULL COMMENT '수정 일시',
    PRIMARY KEY (id),
    INDEX idx_novels_user_id (user_id),
    CONSTRAINT fk_novels_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci COMMENT = '집필 저장소 - 작품';

-- ---------------------------------------------------------------------
-- 4. episodes : 집필 저장소 - 회차 원고 (novels 1 : N episodes)
--    작가 ID 는 novel 을 통해 알 수 있으므로 저장하지 않음 (3NF)
--    글자 수는 content 에서 계산되는 값이므로 저장하지 않음 (3NF)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS episodes (
    id          BIGINT       NOT NULL AUTO_INCREMENT COMMENT '회차 ID',
    novel_id    BIGINT       NOT NULL COMMENT '작품 ID',
    episode_no  INT          NOT NULL COMMENT '회차 번호',
    title       VARCHAR(200) NOT NULL COMMENT '회차 제목',
    content     MEDIUMTEXT   NOT NULL COMMENT '원고 본문',
    created_at  DATETIME(6)  NOT NULL COMMENT '생성 일시',
    updated_at  DATETIME(6)  NOT NULL COMMENT '수정 일시',
    PRIMARY KEY (id),
    CONSTRAINT uk_episodes_novel_episode_no UNIQUE (novel_id, episode_no),
    CONSTRAINT fk_episodes_novel FOREIGN KEY (novel_id) REFERENCES novels (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci COMMENT = '집필 저장소 - 회차 원고';

-- ---------------------------------------------------------------------
-- 5. comments : 게시글 댓글 (posts 1 : N comments, users 1 : N comments)
--    작성자 닉네임은 users 에서 조회하므로 저장하지 않음 (3NF)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS comments (
    id          BIGINT        NOT NULL AUTO_INCREMENT COMMENT '댓글 ID',
    post_id     BIGINT        NOT NULL COMMENT '게시글 ID',
    user_id     BIGINT        NOT NULL COMMENT '작성자 ID',
    content     VARCHAR(1000) NOT NULL COMMENT '댓글 내용',
    created_at  DATETIME(6)   NOT NULL COMMENT '생성 일시',
    updated_at  DATETIME(6)   NOT NULL COMMENT '수정 일시',
    PRIMARY KEY (id),
    INDEX idx_comments_post_id (post_id),
    INDEX idx_comments_user_id (user_id),
    CONSTRAINT fk_comments_post FOREIGN KEY (post_id) REFERENCES posts (id) ON DELETE CASCADE,
    CONSTRAINT fk_comments_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci COMMENT = '게시글 댓글';
