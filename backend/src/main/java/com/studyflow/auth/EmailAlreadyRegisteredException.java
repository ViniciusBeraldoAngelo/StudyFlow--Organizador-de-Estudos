package com.studyflow.auth;

public class EmailAlreadyRegisteredException extends RuntimeException {

    public EmailAlreadyRegisteredException() {
        super("Este e-mail já está cadastrado. Entre com sua senha ou use outro e-mail.");
    }
}
