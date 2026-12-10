package com.studyflow.course.lesson;

import com.studyflow.shared.error.ApiProblemException;
import org.springframework.http.HttpStatus;

public class LessonNotFoundException extends ApiProblemException {

    public LessonNotFoundException() {
        super(HttpStatus.NOT_FOUND, "Aula não encontrada", "Esta aula não existe ou foi excluída.");
    }
}
