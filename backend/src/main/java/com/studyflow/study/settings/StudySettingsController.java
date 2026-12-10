package com.studyflow.study.settings;

import com.studyflow.shared.security.CurrentUser;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/settings/study")
public class StudySettingsController {

    private final StudySettingsService settingsService;

    public StudySettingsController(StudySettingsService settingsService) {
        this.settingsService = settingsService;
    }

    @GetMapping
    public StudySettingsResponse get(@AuthenticationPrincipal Jwt token) {
        return StudySettingsResponse.from(settingsService.of(CurrentUser.id(token)));
    }

    @PutMapping
    public StudySettingsResponse update(@AuthenticationPrincipal Jwt token,
            @Valid @RequestBody StudySettingsRequest request) {
        return settingsService.update(CurrentUser.id(token), request);
    }
}
