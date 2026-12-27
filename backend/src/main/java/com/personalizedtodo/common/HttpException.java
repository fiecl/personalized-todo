package com.personalizedtodo.common;

import org.springframework.http.HttpStatus;

/** A business-rule failure that maps straight to an HTTP status (401, 403, 409 ...). */
public class HttpException extends RuntimeException {

    private final HttpStatus status;

    public HttpException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }

    public HttpStatus status() {
        return status;
    }
}
