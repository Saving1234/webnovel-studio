package org.example.novelserver.episode.service;

import org.example.novelserver.episode.dto.ai.AiEdit;
import org.example.novelserver.episode.dto.ai.EditResult;
import org.example.novelserver.episode.dto.ai.EditStatus;

import java.util.ArrayList;
import java.util.List;

/**
 * 원고에 수정 항목(원문 -> 수정문)을 반영하는 순수 로직 (DB, LLM 과 무관)
 *
 * 규칙
 * - 원문이 원고에 정확히 한 번 나올 때만 교체 (APPLIED)
 * - 찾지 못하면 NOT_FOUND, 여러 번 나오면 AMBIGUOUS 로 건너뜀 -> 엉뚱한 곳이 바뀌지 않음
 * - 앞 항목을 반영한 결과에 다음 항목을 이어서 반영 (겹치는 수정은 뒤 항목이 NOT_FOUND 가 됨)
 * - 원문 앞뒤 공백이 달라 못 찾으면, 공백을 제거한 원문으로 한 번 더 찾음
 */
public final class ManuscriptEditor {

    private ManuscriptEditor() {
    }

    public record Outcome(String content, List<EditResult> results) {

        public int appliedCount() {
            return (int) results.stream().filter(r -> r.status() == EditStatus.APPLIED).count();
        }

        public int skippedCount() {
            return results.size() - appliedCount();
        }
    }

    public static Outcome apply(String content, List<AiEdit> edits) {
        String current = content == null ? "" : content;
        List<EditResult> results = new ArrayList<>();

        for (AiEdit edit : edits == null ? List.<AiEdit>of() : edits) {
            String original = edit.original();
            String revised = edit.revised();

            if (original == null || original.isBlank()) {
                results.add(result(edit, EditStatus.NOT_FOUND));
                continue;
            }
            if (revised == null || original.equals(revised)) {
                results.add(result(edit, EditStatus.UNCHANGED));
                continue;
            }

            String target = original;
            String replacement = revised;
            int index = current.indexOf(target);
            if (index < 0 && !original.strip().equals(original)) {
                target = original.strip();
                replacement = revised.strip();
                index = current.indexOf(target);
            }

            if (index < 0) {
                results.add(result(edit, EditStatus.NOT_FOUND));
            } else if (current.indexOf(target, index + 1) >= 0) {
                results.add(result(edit, EditStatus.AMBIGUOUS));
            } else {
                current = current.substring(0, index) + replacement + current.substring(index + target.length());
                results.add(result(edit, EditStatus.APPLIED));
            }
        }
        return new Outcome(current, results);
    }

    private static EditResult result(AiEdit edit, EditStatus status) {
        return new EditResult(edit.type(), edit.original(), edit.revised(), edit.reason(), status);
    }
}
