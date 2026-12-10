package com.studyflow.study.session;

import com.studyflow.shared.error.ApiProblemException;
import org.springframework.http.HttpStatus;

/** Two sessions at the same time would count the same hour twice. */
public class SessionOverlapException extends ApiProblemException {

    public SessionOverlapException() {
        super(HttpStatus.CONFLICT, "Horário ocupado",
                "Já existe uma sessão nesse horário. Ajuste o início ou a duração.");
    }
}
