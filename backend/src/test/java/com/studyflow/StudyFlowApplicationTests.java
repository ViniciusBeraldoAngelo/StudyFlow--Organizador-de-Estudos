package com.studyflow;

import static org.assertj.core.api.Assertions.assertThat;

import com.studyflow.support.PostgresIntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

class StudyFlowApplicationTests extends PostgresIntegrationTest {

    @Test
    void healthEndpointReportsUpWithoutAuthentication() {
        ResponseEntity<String> response = api().get()
                .uri("/actuator/health")
                .retrieve()
                .toEntity(String.class);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(response.getBody()).contains("\"status\":\"UP\"");
    }
}
