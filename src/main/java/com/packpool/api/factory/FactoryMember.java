package com.packpool.api.factory;

import com.packpool.api.common.persistence.BaseEntity;
import com.packpool.api.user.User;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "factory_members")
public class FactoryMember extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "factory_id", nullable = false)
    private Factory factory;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    protected FactoryMember() {
    }

    public FactoryMember(Factory factory, User user) {
        this.factory = factory;
        this.user = user;
    }

    public Factory getFactory() { return factory; }
    public User getUser() { return user; }
}
