package com.studyflow.course.lesson;

import com.studyflow.shared.error.ApiProblemException;
import org.springframework.http.HttpStatus;

public class InvalidLessonOrderException extends ApiProblemException {

    public InvalidLessonOrderException() {
        super(HttpStatus.BAD_REQUEST, "Ordem inválida",
                "A nova ordem precisa ter todas as aulas do curso, uma vez cada. Atualize a página e tente de novo.");
    }
}
