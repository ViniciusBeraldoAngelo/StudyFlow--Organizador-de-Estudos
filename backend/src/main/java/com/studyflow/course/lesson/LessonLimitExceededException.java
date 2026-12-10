package com.studyflow.course.lesson;

import com.studyflow.shared.error.ApiProblemException;
import org.springframework.http.HttpStatus;

public class LessonLimitExceededException extends ApiProblemException {

    public LessonLimitExceededException(int existing) {
        super(HttpStatus.BAD_REQUEST, "Limite de aulas",
                "Um curso pode ter até " + LessonService.MAX_LESSONS + " aulas, e este já tem " + existing + ".");
    }
}
