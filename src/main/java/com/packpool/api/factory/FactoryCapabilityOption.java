package com.packpool.api.factory;

import com.packpool.api.common.persistence.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.util.Locale;

@Entity
@Table(name = "factory_capability_options")
public class FactoryCapabilityOption extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "capability_id", nullable = false)
    private FactoryCapability capability;

    @Enumerated(EnumType.STRING)
    @Column(name = "option_type", nullable = false)
    private CapabilityOptionType optionType;

    @Column(name = "option_value", nullable = false)
    private String optionValue;

    protected FactoryCapabilityOption() {
    }

    public FactoryCapabilityOption(FactoryCapability capability, CapabilityOptionType optionType, String optionValue) {
        this.capability = capability;
        this.optionType = optionType;
        this.optionValue = optionValue.trim().toUpperCase(Locale.ROOT);
    }

    public FactoryCapability getCapability() { return capability; }
    public CapabilityOptionType getOptionType() { return optionType; }
    public String getOptionValue() { return optionValue; }
}
