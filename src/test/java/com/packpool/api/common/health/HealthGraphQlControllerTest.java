package com.packpool.api.common.health;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.graphql.GraphQlTest;
import org.springframework.graphql.test.tester.GraphQlTester;

@GraphQlTest(HealthGraphQlController.class)
class HealthGraphQlControllerTest {

    @Autowired
    private GraphQlTester graphQlTester;

    @Test
    void healthQueryReturnsRunningMessage() {
        graphQlTester
                .document("query { health }")
                .execute()
                .path("health")
                .entity(String.class)
                .isEqualTo("PackPool API is running");
    }
}
