package com.packpool.api.order;

public enum ArtworkValidationStatus {
    NOT_SUBMITTED,
    PENDING_VALIDATION,
    VALIDATION_FAILED,
    PENDING_FACTORY_REVIEW,
    APPROVED,
    REJECTED
}
