package com.studyflow.demo;

import static org.assertj.core.api.Assertions.assertThat;

import com.studyflow.auth.LoginRequest;
import com.studyflow.dashboard.DashboardResponse;
import com.studyflow.dashboard.PaceStatus;
import com.studyflow.support.PostgresIntegrationTest;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.test.context.TestPropertySource;

/** The local demo account: it can sign in, the dashboard has data, and a restart does not duplicate it. */
@TestPropertySource(properties = "studyflow.demo.enabled=true")
class DemoDataTests extends PostgresIntegrationTest {

    @Autowired
    DemoData demoData;

    @Test
    void theDemoAccountSignsInAndHasADashboardToShow() {
        String cookie = signIn();

        DashboardResponse dashboard = api().get()
                .uri("/api/v1/dashboard")
                .header(HttpHeaders.COOKIE, cookie)
                .retrieve()
                .body(DashboardResponse.class);

        assertThat(dashboard.courses()).extracting(DashboardResponse.ActiveCourse::name).containsExactly(
                "CS50's Introduction to Computer Science",
                "CS50's Introduction to Artificial Intelligence with Python",
                "Conceitos Básicos de Redes");
        assertThat(dashboard.courses()).extracting(DashboardResponse.ActiveCourse::pace)
                .containsExactly(PaceStatus.ON_TRACK, PaceStatus.BEHIND, PaceStatus.NO_LESSONS);
        assertThat(dashboard.streak().days()).isEqualTo(5);
        assertThat(dashboard.streak().todayCounts()).isFalse();
    }

    @Test
    void runningAgainChangesNothing() {
        demoData.run(null);

        List<?> courses = api().get()
                .uri("/api/v1/courses")
                .header(HttpHeaders.COOKIE, signIn())
                .retrieve()
                .body(List.class);
        assertThat(courses).hasSize(4);
    }

    private String signIn() {
        ResponseEntity<Map> login = api().post()
                .uri("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .body(new LoginRequest(DemoData.EMAIL, DemoData.PASSWORD))
                .retrieve()
                .toEntity(Map.class);
        assertThat(login.getStatusCode()).isEqualTo(HttpStatus.OK);
        String setCookie = login.getHeaders().getFirst(HttpHeaders.SET_COOKIE);
        return setCookie.substring(0, setCookie.indexOf(';'));
    }
}
