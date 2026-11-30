package com.packpool.api.brand;

import com.packpool.api.common.persistence.AuditedEntity;
import com.packpool.api.user.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "brand_members")
public class BrandMember extends AuditedEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "brand_id", nullable = false)
    private Brand brand;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Enumerated(EnumType.STRING)
    @Column(name = "role", nullable = false)
    private BrandRole role;

    protected BrandMember() {
    }

    public BrandMember(Brand brand, User user, BrandRole role) {
        this.brand = brand;
        this.user = user;
        this.role = role;
    }

    public Brand getBrand() { return brand; }
    public User getUser() { return user; }
    public BrandRole getRole() { return role; }
    public void setRole(BrandRole role) { this.role = role; }
}
