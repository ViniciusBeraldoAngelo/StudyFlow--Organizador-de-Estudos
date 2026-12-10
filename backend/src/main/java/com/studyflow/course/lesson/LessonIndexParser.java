package com.studyflow.course.lesson;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;

/**
 * Turns a pasted course index into lesson titles (HU01): one lesson per line, empty lines ignored,
 * extra spaces and list markers ("1.", "2)", "-", "•") removed. Titles such as
 * "Week 0 – Scratch" or "Lecture 3 – Optimization" stay exactly as written.
 */
public final class LessonIndexParser {

    public static final int MAX_TITLE_LENGTH = 300;

    private static final Pattern LIST_MARKER = Pattern.compile("^(?:[-*•·▪]|\\d{1,3}[.)])\\s+");
    private static final Pattern SPACES = Pattern.compile("\\s+");

    private LessonIndexParser() {
    }

    public static Result parse(String text) {
        if (text.isEmpty()) {
            return new Result(List.of(), 0);
        }
        List<String> titles = new ArrayList<>();
        int skipped = 0;
        for (String line : text.split("\\R", -1)) {
            String title = clean(line);
            if (title.isEmpty()) {
                skipped++;
            } else {
                titles.add(title);
            }
        }
        // A trailing line break is not an "empty line the user typed".
        if (text.endsWith("\n") && skipped > 0) {
            skipped--;
        }
        return new Result(titles, skipped);
    }

    static String clean(String line) {
        String title = SPACES.matcher(line.strip()).replaceAll(" ");
        title = LIST_MARKER.matcher(title).replaceFirst("");
        return title.length() > MAX_TITLE_LENGTH ? title.substring(0, MAX_TITLE_LENGTH).strip() : title;
    }

    /**
     * @param titles       lesson titles in the pasted order
     * @param skippedLines empty lines that were ignored
     */
    public record Result(List<String> titles, int skippedLines) {
    }
}
