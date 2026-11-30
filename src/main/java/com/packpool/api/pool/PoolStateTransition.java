package com.packpool.api.pool;

import com.packpool.api.common.persistence.BaseEntity;
import com.packpool.api.user.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

/** Append-only record of a pool state change. */
@Entity
@Table(name = "pool_state_transitions")
public class PoolStateTransition extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "pool_id", nullable = false, updatable = false)
    private PoolBatch pool;

    @Enumerated(EnumType.STRING)
    @Column(name = "from_status", updatable = false)
    private PoolStatus fromStatus;

    @Enumerated(EnumType.STRING)
    @Column(name = "to_status", nullable = false, updatable = false)
    private PoolStatus toStatus;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "actor_user_id", updatable = false)
    private User actor;

    @Column(name = "reason", updatable = false)
    private String reason;

    protected PoolStateTransition() {
    }

    public PoolStateTransition(PoolBatch pool, PoolStatus fromStatus, PoolStatus toStatus, User actor, String reason) {
        this.pool = pool;
        this.fromStatus = fromStatus;
        this.toStatus = toStatus;
        this.actor = actor;
        this.reason = reason;
    }

    public PoolBatch getPool() { return pool; }
    public PoolStatus getFromStatus() { return fromStatus; }
    public PoolStatus getToStatus() { return toStatus; }
    public User getActor() { return actor; }
    public String getReason() { return reason; }
}
