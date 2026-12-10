package com.studyflow.course;

import java.util.List;

/** Validation patterns and defaults shared by the course requests and the service. */
final class CourseRules {

    /** Empty, or an http(s) address without spaces. */
    static final String LINK = "^$|^https?://\\S+$";
    static final String LINK_MESSAGE = "Informe um link que comece com http:// ou https://.";

    static final String COLOR = "^#[0-9A-Fa-f]{6}$";
    static final String COLOR_MESSAGE = "Escolha uma cor no formato #RRGGBB.";

    /** Distinct hues with similar weight, used in turn for new courses without a color. */
    static final List<String> PALETTE = List.of("#2563EB", "#D97706", "#0D9488", "#7C3AED", "#DB2777", "#16A34A");

    private CourseRules() {
    }
}
