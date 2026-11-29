package org.example.novelserver.episode.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.example.novelserver.episode.dto.ai.ApplyEditsRequest;
import org.example.novelserver.episode.dto.ai.EpisodeAiRequest;
import org.example.novelserver.episode.dto.ai.EpisodeAiResponse;
import org.example.novelserver.episode.service.EpisodeAiService;
import org.example.novelserver.episode.service.EpisodeService;
import org.example.novelserver.global.security.LoginUser;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * 회차 원고 AI 교정 API (일반 회차 API 와 분리) - 토큰 필요, 작가 본인 원고만
 */
@RestController
@RequestMapping("/api/novels/{novelId}/episodes/{episodeId}/ai")
@RequiredArgsConstructor
public class EpisodeAiController {

    private final EpisodeAiService episodeAiService;
    private final EpisodeService episodeService;

    /**
     * 원고에서 AI 문체, 어색한 연결, 규칙 위반 등을 찾아 고칠 부분만 제안 (LLM 호출, 비용 발생)
     * 예: POST /api/novels/1/episodes/3/ai/revise
     *     { "instruction": "대사를 자연스럽게", "apply": false }
     * - apply=false(기본): 수정 항목 + 교정본 미리보기만 (원고는 그대로)
     * - apply=true       : 반영 가능한 수정 항목을 모두 원고에 저장
     */
    @PostMapping("/revise")
    public ResponseEntity<EpisodeAiResponse> revise(@PathVariable Long novelId,
                                                    @PathVariable Long episodeId,
                                                    LoginUser loginUser,
                                                    @Valid @RequestBody EpisodeAiRequest request) {
        return ResponseEntity.ok(episodeAiService.revise(novelId, episodeId, loginUser.id(), request));
    }

    /**
     * 미리보기에서 작가가 수락한 항목만 원고에 반영 (LLM 호출 없음, 비용 없음)
     * 예: POST /api/novels/1/episodes/3/ai/apply-edits
     *     { "edits": [ { "original": "...", "revised": "..." } ] }
     */
    @PostMapping("/apply-edits")
    public ResponseEntity<EpisodeAiResponse> applyEdits(@PathVariable Long novelId,
                                                        @PathVariable Long episodeId,
                                                        LoginUser loginUser,
                                                        @Valid @RequestBody ApplyEditsRequest request) {
        return ResponseEntity.ok(episodeService.applyEdits(novelId, episodeId, loginUser.id(), request));
    }
}
