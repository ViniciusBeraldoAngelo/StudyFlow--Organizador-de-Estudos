package com.studyflow.course.lesson;

import java.util.List;

/** What would be created, for the user to review before saving (HU01). Nothing is saved. */
public record PreviewResponse(List<String> titles, int skippedLines) {
}
