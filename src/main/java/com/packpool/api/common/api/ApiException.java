package com.packpool.api.common.api;

public class ApiException extends RuntimeException {

    private final String code;

    public ApiException(String code, String message) {
        super(message);
        this.code = code;
    }

    public String getCode() {
        return code;
    }

    public static ApiException badRequest(String message) {
        return new ApiException("BAD_REQUEST", message);
    }

    public static ApiException forbidden(String message) {
        return new ApiException("FORBIDDEN", message);
    }

    public static ApiException notFound(String resource) {
        return new ApiException("NOT_FOUND", resource + " was not found");
    }
}
