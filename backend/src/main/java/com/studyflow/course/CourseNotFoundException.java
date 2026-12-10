package com.studyflow.course;

/**
 * The course does not exist or belongs to someone else. Both cases get the same answer,
 * so the API never reveals that another user's course exists (RN10).
 */
public class CourseNotFoundException extends RuntimeException {

    public CourseNotFoundException() {
        super("Este curso não existe ou foi excluído.");
    }
}
