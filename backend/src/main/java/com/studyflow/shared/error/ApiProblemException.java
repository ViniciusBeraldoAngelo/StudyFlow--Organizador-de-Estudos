package com.studyflow.shared.error;

import org.springframework.http.HttpStatus;

/**
 * A business error the user should see: it becomes a problem detail with this status, title and
 * message. Domain exceptions extend it, so the exception handler needs no new code per error.
 */
public abstract class ApiProblemException extends RuntimeException {

    private final HttpStatus status;
    private final String title;

    protected ApiProblemException(HttpStatus status, String title, String detail) {
        super(detail);
        this.status = status;
        this.title = title;
    }

    public HttpStatus getStatus() {
        return status;
    }

    public String getTitle() {
        return title;
    }
}
