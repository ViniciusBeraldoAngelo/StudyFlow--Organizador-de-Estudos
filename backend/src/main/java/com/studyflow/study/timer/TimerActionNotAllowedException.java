package com.studyflow.study.timer;

import com.studyflow.shared.error.ApiProblemException;
import org.springframework.http.HttpStatus;

/** An action that does not fit the timer's current mode or phase. */
public class TimerActionNotAllowedException extends ApiProblemException {

    public TimerActionNotAllowedException(String title, String detail) {
        super(HttpStatus.CONFLICT, title, detail);
    }
}
