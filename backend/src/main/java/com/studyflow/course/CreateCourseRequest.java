package com.studyflow.course;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

/**
 * Body of {@code POST /api/v1/courses}. Only the name is required.
 *
 * @param color  {@code #RRGGBB}; when missing, the next color of the palette is used
 * @param status initial status; {@code QUEUED} when missing
 */
public record CreateCourseRequest(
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

        LocalDate targetDate,

        CourseStatus status) {
}
