package com.studyflow.study.session;

import com.studyflow.shared.error.ApiProblemException;
import org.springframework.http.HttpStatus;

public class SessionNotFoundException extends ApiProblemException {

    public SessionNotFoundException() {
        super(HttpStatus.NOT_FOUND, "Sessão não encontrada", "Esta sessão não existe ou foi excluída.");
    }
}
