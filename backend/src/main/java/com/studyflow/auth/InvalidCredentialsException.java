package com.studyflow.auth;

import com.studyflow.shared.error.ApiProblemException;
import org.springframework.http.HttpStatus;

/** Deliberately does not say whether the e-mail or the password was wrong. */
public class InvalidCredentialsException extends ApiProblemException {

    public InvalidCredentialsException() {
        super(HttpStatus.UNAUTHORIZED, "Não foi possível entrar", "E-mail ou senha incorretos.");
    }
}
