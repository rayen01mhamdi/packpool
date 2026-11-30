package com.packpool.api.persistence;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.flyway.FlywayMigrationStrategy;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;

/**
 * Wipes and re-migrates the TEST database before the Spring context starts.
 * Refuses to run unless the JDBC URL clearly points at a *_test database.
 */
@TestConfiguration
public class CleanDatabaseTestConfig {

    @Bean
    FlywayMigrationStrategy cleanThenMigrate(@Value("${spring.datasource.url}") String url) {
        return flyway -> {
            if (!url.contains("_test")) {
                throw new IllegalStateException("Refusing to clean a non-test database: " + url);
            }
            flyway.clean();
            flyway.migrate();
        };
    }
}
