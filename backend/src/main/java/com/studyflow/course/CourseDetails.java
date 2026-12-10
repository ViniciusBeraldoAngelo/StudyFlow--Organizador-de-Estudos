package com.studyflow.course;

import java.time.LocalDate;

/** The editable fields of a course, already cleaned up (trimmed, blanks as null, color upper case). */
public record CourseDetails(String name, String institution, String link, String color, LocalDate targetDate) {
}
