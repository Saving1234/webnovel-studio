package org.example.novelserver.episode.service;

import org.example.novelserver.episode.dto.ai.AiEdit;
import org.example.novelserver.episode.dto.ai.EditResult;
import org.example.novelserver.episode.dto.ai.EditStatus;
import org.example.novelserver.episode.dto.ai.EditType;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class ManuscriptEditorTest {

    private static AiEdit edit(String original, String revised) {
        return new AiEdit(EditType.EXPRESSION, original, revised, "이유");
    }

    @Test
    void 원문을_찾아_교체한다() {
        var outcome = ManuscriptEditor.apply(
                "그는 문을 열었다. 그리고 그는 매우 슬펐다.",
                List.of(edit("그리고 그는 매우 슬펐다.", "목이 메었다.")));

        assertThat(outcome.content()).isEqualTo("그는 문을 열었다. 목이 메었다.");
        assertThat(outcome.results()).extracting(EditResult::status).containsExactly(EditStatus.APPLIED);
        assertThat(outcome.appliedCount()).isEqualTo(1);
    }

    @Test
    void 원문이_없으면_NOT_FOUND_로_건너뛰고_원고는_그대로() {
        String content = "그는 문을 열었다.";
        var outcome = ManuscriptEditor.apply(content, List.of(edit("그녀는 창을 닫았다.", "x")));

        assertThat(outcome.content()).isEqualTo(content);
        assertThat(outcome.results().getFirst().status()).isEqualTo(EditStatus.NOT_FOUND);
        assertThat(outcome.skippedCount()).isEqualTo(1);
    }

    @Test
    void 원문이_여러_번_나오면_AMBIGUOUS_로_건너뛴다() {
        String content = "그는 웃었다. 그녀도 웃었다. 그는 웃었다.";
        var outcome = ManuscriptEditor.apply(content, List.of(edit("그는 웃었다.", "그가 피식 웃었다.")));

        assertThat(outcome.content()).isEqualTo(content);
        assertThat(outcome.results().getFirst().status()).isEqualTo(EditStatus.AMBIGUOUS);
    }

    @Test
    void 여러_항목을_순서대로_반영하고_겹치는_뒤_항목은_건너뛴다() {
        var outcome = ManuscriptEditor.apply(
                "하늘이 맑았다. 바람이 불었다. 그는 걸었다.",
                List.of(
                        edit("바람이 불었다.", "바람이 스쳤다."),
                        edit("바람이 불었다. 그는", "x"),     // 앞 수정으로 이미 바뀐 부분
                        edit("하늘이 맑았다.", "하늘은 맑았다."),
                        edit("그는 걸었다.", "그는 걸었다."))); // 변경 없음

        assertThat(outcome.content()).isEqualTo("하늘은 맑았다. 바람이 스쳤다. 그는 걸었다.");
        assertThat(outcome.results()).extracting(EditResult::status).containsExactly(
                EditStatus.APPLIED, EditStatus.NOT_FOUND, EditStatus.APPLIED, EditStatus.UNCHANGED);
        assertThat(outcome.appliedCount()).isEqualTo(2);
        assertThat(outcome.skippedCount()).isEqualTo(2);
    }

    @Test
    void 빈_수정문이면_문장을_삭제한다() {
        var outcome = ManuscriptEditor.apply("그는 걸었다. 정말로 걸었다.", List.of(edit(" 정말로 걸었다.", "")));

        assertThat(outcome.content()).isEqualTo("그는 걸었다.");
        assertThat(outcome.results().getFirst().status()).isEqualTo(EditStatus.APPLIED);
    }

    @Test
    void 앞뒤_공백만_다른_원문도_찾는다() {
        var outcome = ManuscriptEditor.apply("그는 걸었다.\n별이 졌다.", List.of(edit("  별이 졌다. ", "별이 저물었다.")));

        assertThat(outcome.content()).isEqualTo("그는 걸었다.\n별이 저물었다.");
    }

    @Test
    void null_원문이나_null_목록도_안전하게_처리한다() {
        assertThat(ManuscriptEditor.apply("원고", null).content()).isEqualTo("원고");
        var outcome = ManuscriptEditor.apply("원고", List.of(new AiEdit(null, null, "x", null)));
        assertThat(outcome.results().getFirst().status()).isEqualTo(EditStatus.NOT_FOUND);
    }
}
