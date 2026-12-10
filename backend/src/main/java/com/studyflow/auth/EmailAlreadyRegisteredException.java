package com.studyflow.auth;

import com.studyflow.shared.error.ApiProblemException;
import org.springframework.http.HttpStatus;

public class EmailAlreadyRegisteredException extends ApiProblemException {

    public EmailAlreadyRegisteredException() {
        super(HttpStatus.CONFLICT, "E-mail já cadastrado",
                "Este e-mail já está cadastrado. Entre com sua senha ou use outro e-mail.");
    }
}
