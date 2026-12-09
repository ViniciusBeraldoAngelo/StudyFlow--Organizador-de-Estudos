package com.studyflow.config;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

/**
 * Settings under {@code studyflow.jwt}.
 *
 * @param secret     Base64-encoded HMAC-SHA256 key (at least 32 bytes once decoded)
 * @param expiration how long an access token stays valid
 */
@Validated
@ConfigurationProperties("studyflow.jwt")
public record JwtProperties(@NotBlank String secret, @NotNull Duration expiration) {
}
