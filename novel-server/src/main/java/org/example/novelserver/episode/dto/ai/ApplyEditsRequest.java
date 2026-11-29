package org.example.novelserver.episode.dto.ai;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

/**
 * 작가가 수락한 수정 항목만 원고에 반영 (LLM 을 다시 부르지 않으므로 비용 없음, 작가 확인은 JWT 토큰으로)
 * - edits: AI 교정 응답의 edits 중 수락한 항목의 original / revised
 */
public record ApplyEditsRequest(
        @NotEmpty @Size(max = 200) List<@Valid Item> edits
) {
    public record Item(
            @NotBlank String original,
            @NotNull String revised
    ) {
    }
}
