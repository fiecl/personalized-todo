package com.personalizedtodo.config;

import java.time.Clock;
import java.time.ZoneId;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class AppConfig {

    /**
     * One clock for the whole app so "today" is always evaluated in the configured timezone,
     * regardless of the container's own timezone.
     */
    @Bean
    public Clock clock(@Value("${app.timezone:Asia/Manila}") String timezone) {
        return Clock.system(ZoneId.of(timezone));
    }
}
