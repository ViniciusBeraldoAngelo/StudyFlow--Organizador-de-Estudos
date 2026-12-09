package com.studyflow.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Settings under {@code studyflow.session-cookie}.
 *
 * @param secure whether the cookie is sent only over HTTPS. Keep {@code true} in production.
 */
@ConfigurationProperties("studyflow.session-cookie")
public record SessionCookieProperties(boolean secure) {
}
