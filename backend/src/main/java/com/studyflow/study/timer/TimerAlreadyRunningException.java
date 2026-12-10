package com.studyflow.study.timer;

import com.studyflow.shared.error.ApiProblemException;
import org.springframework.http.HttpStatus;

/** RN02. */
public class TimerAlreadyRunningException extends ApiProblemException {

    public TimerAlreadyRunningException() {
        super(HttpStatus.CONFLICT, "Cronômetro em andamento", "Pare o cronômetro atual antes de iniciar outro.");
    }
}
