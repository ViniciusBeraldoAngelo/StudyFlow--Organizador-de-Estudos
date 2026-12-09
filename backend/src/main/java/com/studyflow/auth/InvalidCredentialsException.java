package com.studyflow.auth;

/** Deliberately does not say whether the e-mail or the password was wrong. */
public class InvalidCredentialsException extends RuntimeException {

    public InvalidCredentialsException() {
        super("E-mail ou senha incorretos.");
    }
}
