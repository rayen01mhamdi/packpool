package com.packpool.api.pool;

public enum PoolStatus {
    OPEN,
    PENDING_FACTORY_APPROVAL,
    READY_TO_LOCK,
    LOCKED,
    IN_PRODUCTION,
    COMPLETED,
    EXPIRED,
    CANCELLED
}
