package com.studyflow.course;

import com.studyflow.shared.error.ApiProblemException;
import org.springframework.http.HttpStatus;

/**
 * The course does not exist or belongs to someone else. Both cases get the same answer,
 * so the API never reveals that another user's course exists (RN10).
 */
public class CourseNotFoundException extends ApiProblemException {

    public CourseNotFoundException() {
        super(HttpStatus.NOT_FOUND, "Curso não encontrado", "Este curso não existe ou foi excluído.");
    }
}
