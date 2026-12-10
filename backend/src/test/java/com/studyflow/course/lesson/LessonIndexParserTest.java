package com.studyflow.course.lesson;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

/** HU01: one lesson per line, empty lines ignored, extra spaces removed. */
class LessonIndexParserTest {

    @Test
    void keepsOneLessonPerLineInOrder() {
        LessonIndexParser.Result result = LessonIndexParser.parse("Lecture 0 – Search\nLecture 1 – Knowledge\nLecture 2 – Uncertainty");

        assertThat(result.titles()).containsExactly("Lecture 0 – Search", "Lecture 1 – Knowledge", "Lecture 2 – Uncertainty");
        assertThat(result.skippedLines()).isZero();
    }

    @Test
    void ignoresEmptyLinesAndCountsThem() {
        LessonIndexParser.Result result = LessonIndexParser.parse("Week 0\n\n   \nWeek 1\n");

        assertThat(result.titles()).containsExactly("Week 0", "Week 1");
        assertThat(result.skippedLines()).isEqualTo(2);
    }

    @Test
    void trimsAndCollapsesSpacesAndTabs() {
        assertThat(LessonIndexParser.parse("  Week 4 \t–   Memory  ").titles()).containsExactly("Week 4 – Memory");
    }

    @Test
    void removesListMarkersButKeepsNumbersThatArePartOfTheTitle() {
        LessonIndexParser.Result result = LessonIndexParser.parse("1. Introdução\n2) Camada física\n- Endereçamento IP\n• Sub-redes\nWeek 0 – Scratch\n2001 em revisão");

        assertThat(result.titles()).containsExactly(
                "Introdução", "Camada física", "Endereçamento IP", "Sub-redes", "Week 0 – Scratch", "2001 em revisão");
    }

    @Test
    void acceptsWindowsLineBreaks() {
        assertThat(LessonIndexParser.parse("Aula 1\r\nAula 2\r\n").titles()).containsExactly("Aula 1", "Aula 2");
    }

    @Test
    void cutsTitlesLongerThanTheLimit() {
        String longTitle = "a".repeat(LessonIndexParser.MAX_TITLE_LENGTH + 20);

        assertThat(LessonIndexParser.parse(longTitle).titles().getFirst()).hasSize(LessonIndexParser.MAX_TITLE_LENGTH);
    }

    @Test
    void emptyTextGivesNoLessons() {
        LessonIndexParser.Result result = LessonIndexParser.parse("");

        assertThat(result.titles()).isEmpty();
        assertThat(result.skippedLines()).isZero();
    }
}
