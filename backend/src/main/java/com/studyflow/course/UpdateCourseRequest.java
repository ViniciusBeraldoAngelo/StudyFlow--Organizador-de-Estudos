package com.studyflow.course;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

/**
 * Body of {@code PUT /api/v1/courses/{id}}: replaces the course details. The status changes
 * through its own endpoint, where the rules about active courses will apply (RN01).
 *
 * @param color {@code #RRGGBB}; when missing, the current color is kept
 */
public record UpdateCourseRequest(
        @NotBlank(message = "Informe o nome do curso.")
        @Size(max = 200, message = "O nome pode ter no máximo 200 caracteres.")
        String name,

        @Size(max = 120, message = "A instituição pode ter no máximo 120 caracteres.")
        String institution,

        @Size(max = 500, message = "O link pode ter no máximo 500 caracteres.")
        @Pattern(regexp = CourseRules.LINK, message = CourseRules.LINK_MESSAGE)
        String link,

        @Pattern(regexp = CourseRules.COLOR, message = CourseRules.COLOR_MESSAGE)
        String color,

        LocalDate targetDate) {
}
