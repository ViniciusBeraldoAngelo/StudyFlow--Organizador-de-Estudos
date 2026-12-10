package com.studyflow.study.session;

import com.studyflow.shared.security.CurrentUser;
import jakarta.validation.Valid;
import java.net.URI;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/sessions")
public class StudySessionController {

    private final StudySessionService sessionService;

    public StudySessionController(StudySessionService sessionService) {
        this.sessionService = sessionService;
    }

    /** {@code ?from=2026-12-01&to=2026-12-07&courseId=…}, all optional; newest first. */
    @GetMapping
    public List<StudySessionResponse> list(@AuthenticationPrincipal Jwt token,
            @RequestParam(required = false) LocalDate from,
            @RequestParam(required = false) LocalDate to,
            @RequestParam(required = false) UUID courseId) {
        return sessionService.list(CurrentUser.id(token), from, to, courseId);
    }

    @PostMapping
    public ResponseEntity<StudySessionResponse> create(@AuthenticationPrincipal Jwt token,
            @Valid @RequestBody SessionRequest request) {
        StudySessionResponse created = sessionService.create(CurrentUser.id(token), request);
        return ResponseEntity.created(URI.create("/api/v1/sessions/" + created.id())).body(created);
    }

    @PutMapping("/{id}")
    public StudySessionResponse update(@AuthenticationPrincipal Jwt token, @PathVariable UUID id,
            @Valid @RequestBody SessionRequest request) {
        return sessionService.update(CurrentUser.id(token), id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@AuthenticationPrincipal Jwt token, @PathVariable UUID id) {
        sessionService.delete(CurrentUser.id(token), id);
        return ResponseEntity.noContent().build();
    }
}
