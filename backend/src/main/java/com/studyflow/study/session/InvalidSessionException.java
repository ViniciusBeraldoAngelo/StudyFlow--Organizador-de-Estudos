package com.studyflow.study.session;

import com.studyflow.shared.error.ApiProblemException;
import org.springframework.http.HttpStatus;

public class InvalidSessionException extends ApiProblemException {

    public InvalidSessionException(String title, String detail) {
        super(HttpStatus.BAD_REQUEST, title, detail);
    }
}
