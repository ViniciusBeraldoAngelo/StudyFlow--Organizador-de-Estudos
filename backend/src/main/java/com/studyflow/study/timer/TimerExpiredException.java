package com.studyflow.study.timer;

import com.studyflow.shared.error.ApiProblemException;
import org.springframework.http.HttpStatus;

/** RN04: the question went unanswered and the session was already saved. */
public class TimerExpiredException extends ApiProblemException {

    public TimerExpiredException() {
        super(HttpStatus.CONFLICT, "Cronômetro encerrado",
                "Passaram 4 horas sem confirmação, então a sessão foi salva até o momento do aviso.");
    }
}
