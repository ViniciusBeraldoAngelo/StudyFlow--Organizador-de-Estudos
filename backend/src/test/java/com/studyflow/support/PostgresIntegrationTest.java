package com.studyflow.support;

import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.SpringBootTest.WebEnvironment;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.web.client.RestClient;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;
import org.testcontainers.utility.DockerImageName;

/**
 * Base for tests that boot the whole application against a real PostgreSQL,
 * so Flyway migrations and the Hibernate schema check run exactly as in production.
 *
 * <p>One container is shared by every test class (started once, removed by Testcontainers
 * when the JVM exits), which also lets Spring reuse a single application context.
 * Skipped automatically on machines without Docker; always runs in CI.
 */
@SpringBootTest(webEnvironment = WebEnvironment.RANDOM_PORT)
@Testcontainers(disabledWithoutDocker = true)
public abstract class PostgresIntegrationTest {

    @ServiceConnection
    static final PostgreSQLContainer POSTGRES = new PostgreSQLContainer(DockerImageName.parse("postgres:17-alpine"));

    static {
        POSTGRES.start();
    }

    @LocalServerPort
    private int port;

    /**
     * HTTP client pointed at the running app, acting like the web app: it sends the
     * {@code X-Requested-With} header and never throws on 4xx/5xx, so tests can assert on errors.
     */
    protected RestClient api() {
        return RestClient.builder()
                .baseUrl("http://localhost:" + port)
                .defaultHeader("X-Requested-With", "XMLHttpRequest")
                .defaultStatusHandler(status -> true, (request, response) -> { })
                .build();
    }

    /** Like {@link #api()}, but without the app header: what a request forged by another site looks like. */
    protected RestClient apiWithoutAppHeader() {
        return RestClient.builder()
                .baseUrl("http://localhost:" + port)
                .defaultStatusHandler(status -> true, (request, response) -> { })
                .build();
    }
}
