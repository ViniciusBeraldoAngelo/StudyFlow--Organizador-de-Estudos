package com.studyflow.study.timer;

import com.studyflow.shared.error.ApiProblemException;
import org.springframework.http.HttpStatus;

public class NoActiveTimerException extends ApiProblemException {

    public NoActiveTimerException() {
        super(HttpStatus.NOT_FOUND, "Nenhum cronômetro em andamento", "Inicie uma sessão de estudo primeiro.");
    }
}
