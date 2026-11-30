package com.packpool.api.common.health;

import org.springframework.graphql.data.method.annotation.QueryMapping;
import org.springframework.stereotype.Controller;

@Controller
public class HealthGraphQlController {

    private static final String HEALTH_MESSAGE = "PackPool API is running";

    @QueryMapping
    public String health() {
        return HEALTH_MESSAGE;
    }
}
