package org.example.novelserver.episode.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.example.novelserver.episode.dto.EpisodeCreateRequest;
import org.example.novelserver.episode.dto.EpisodeResponse;
import org.example.novelserver.episode.dto.EpisodeSummaryResponse;
import org.example.novelserver.episode.dto.EpisodeUpdateRequest;
import org.example.novelserver.episode.service.EpisodeService;
import org.example.novelserver.global.security.LoginUser;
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
 * 회차 원고 API - 모두 토큰 필요, 작품의 작가 본인만 접근 가능
 */
@RestController
@RequestMapping("/api/novels/{novelId}/episodes")
@RequiredArgsConstructor
public class EpisodeController {

    private final EpisodeService episodeService;

    /** 회차 등록 */
    @PostMapping
    public ResponseEntity<EpisodeResponse> create(@PathVariable Long novelId,
                                                  LoginUser loginUser,
                                                  @Valid @RequestBody EpisodeCreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(episodeService.create(novelId, loginUser.id(), request));
    }

    /** 회차 목록 (본문 제외, 회차 번호순) */
    @GetMapping
    public ResponseEntity<List<EpisodeSummaryResponse>> getList(@PathVariable Long novelId, LoginUser loginUser) {
        return ResponseEntity.ok(episodeService.getList(novelId, loginUser.id()));
    }

    /** 회차 상세 (본문 포함) */
    @GetMapping("/{episodeId}")
    public ResponseEntity<EpisodeResponse> get(@PathVariable Long novelId,
                                               @PathVariable Long episodeId,
                                               LoginUser loginUser) {
        return ResponseEntity.ok(episodeService.get(novelId, episodeId, loginUser.id()));
    }

    /** 회차 수정 (바꿀 값만) */
    @PatchMapping("/{episodeId}")
    public ResponseEntity<EpisodeResponse> update(@PathVariable Long novelId,
                                                  @PathVariable Long episodeId,
                                                  LoginUser loginUser,
                                                  @Valid @RequestBody EpisodeUpdateRequest request) {
        return ResponseEntity.ok(episodeService.update(novelId, episodeId, loginUser.id(), request));
    }

    /** 회차 삭제 */
    @DeleteMapping("/{episodeId}")
    public ResponseEntity<Void> delete(@PathVariable Long novelId,
                                       @PathVariable Long episodeId,
                                       LoginUser loginUser) {
        episodeService.delete(novelId, episodeId, loginUser.id());
        return ResponseEntity.noContent().build();
    }
}
