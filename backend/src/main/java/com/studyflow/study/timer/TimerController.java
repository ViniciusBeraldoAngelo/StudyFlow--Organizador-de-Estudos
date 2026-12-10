package com.studyflow.study.timer;

import com.studyflow.shared.security.CurrentUser;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** The signed-in user's timer. There is only one, so it needs no id in the path (RN02). */
@RestController
@RequestMapping("/api/v1/timer")
public class TimerController {

    private final TimerService timerService;

    public TimerController(TimerService timerService) {
        this.timerService = timerService;
    }

    @GetMapping
    public TimerStatusResponse status(@AuthenticationPrincipal Jwt token) {
        return timerService.status(CurrentUser.id(token));
    }

    @PostMapping
    public ResponseEntity<TimerResponse> start(@AuthenticationPrincipal Jwt token,
            @Valid @RequestBody StartTimerRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(timerService.start(CurrentUser.id(token), request));
    }

    @PostMapping("/pause")
    public TimerResponse pause(@AuthenticationPrincipal Jwt token) {
        return timerService.pause(CurrentUser.id(token));
    }

    @PostMapping("/resume")
    public TimerResponse resume(@AuthenticationPrincipal Jwt token) {
        return timerService.resume(CurrentUser.id(token));
    }

    @PostMapping("/confirm")
    public TimerResponse confirm(@AuthenticationPrincipal Jwt token) {
        return timerService.confirm(CurrentUser.id(token));
    }

    @PostMapping("/skip-break")
    public TimerResponse skipBreak(@AuthenticationPrincipal Jwt token) {
        return timerService.skipBreak(CurrentUser.id(token));
    }

    @PostMapping("/interrupt")
    public TimerResponse interrupt(@AuthenticationPrincipal Jwt token) {
        return timerService.interrupt(CurrentUser.id(token));
    }

    @PostMapping("/stop")
    public StopTimerResponse stop(@AuthenticationPrincipal Jwt token) {
        return timerService.stop(CurrentUser.id(token));
    }

    @DeleteMapping
    public ResponseEntity<Void> discard(@AuthenticationPrincipal Jwt token) {
        timerService.discard(CurrentUser.id(token));
        return ResponseEntity.noContent().build();
    }
}
