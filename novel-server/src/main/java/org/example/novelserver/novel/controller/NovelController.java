package org.example.novelserver.novel.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.example.novelserver.global.security.LoginUser;
import org.example.novelserver.novel.dto.NovelCreateRequest;
import org.example.novelserver.novel.dto.NovelResponse;
import org.example.novelserver.novel.dto.NovelUpdateRequest;
import org.example.novelserver.novel.service.NovelService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * 작품(집필 공간) API - 모두 토큰 필요, 작가 본인 작품만 접근 가능
 */
@RestController
@RequestMapping("/api/novels")
@RequiredArgsConstructor
public class NovelController {

    private final NovelService novelService;

    /** 작품 등록 */
    @PostMapping
    public ResponseEntity<NovelResponse> create(LoginUser loginUser,
                                                @Valid @RequestBody NovelCreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(novelService.create(loginUser.id(), request));
    }

    /** 내 작품 목록 (최신순) */
    @GetMapping
    public ResponseEntity<List<NovelResponse>> getMyList(LoginUser loginUser) {
        return ResponseEntity.ok(novelService.getMyList(loginUser.id()));
    }

    /** 작품 상세 */
    @GetMapping("/{novelId}")
    public ResponseEntity<NovelResponse> get(@PathVariable Long novelId, LoginUser loginUser) {
        return ResponseEntity.ok(novelService.get(novelId, loginUser.id()));
    }

    /** 작품 수정 (바꿀 값만) */
    @PatchMapping("/{novelId}")
    public ResponseEntity<NovelResponse> update(@PathVariable Long novelId,
                                                LoginUser loginUser,
                                                @Valid @RequestBody NovelUpdateRequest request) {
        return ResponseEntity.ok(novelService.update(novelId, loginUser.id(), request));
    }

    /** 작품 삭제 (회차도 함께 삭제) */
    @DeleteMapping("/{novelId}")
    public ResponseEntity<Void> delete(@PathVariable Long novelId, LoginUser loginUser) {
        novelService.delete(novelId, loginUser.id());
        return ResponseEntity.noContent().build();
    }
}
