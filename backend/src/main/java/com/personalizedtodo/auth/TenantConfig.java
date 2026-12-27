package com.personalizedtodo.auth;

import org.hibernate.cfg.AvailableSettings;
import org.hibernate.context.spi.CurrentTenantIdentifierResolver;
import org.springframework.boot.autoconfigure.orm.jpa.HibernatePropertiesCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Per-user data isolation. Entities carry a {@code @TenantId user_id} column; Hibernate then
 * adds "and user_id = ?" to every query and fills the column on insert, so a service can never
 * see or touch another user's rows by accident. The tenant is simply the signed-in user's id.
 */
@Configuration
public class TenantConfig {

    /** Used while nobody is signed in (login / register); no tenant-scoped row has this owner. */
    private static final long NO_TENANT = -1L;

    @Bean
    public CurrentTenantIdentifierResolver<Long> tenantResolver() {
        return new CurrentTenantIdentifierResolver<>() {
            @Override
            public Long resolveCurrentTenantIdentifier() {
                Long id = CurrentUser.idOrNull();
                return id != null ? id : NO_TENANT;
            }

            @Override
            public boolean validateExistingCurrentSessions() {
                return false;
            }
        };
    }

    @Bean
    public HibernatePropertiesCustomizer tenantPropertiesCustomizer(CurrentTenantIdentifierResolver<Long> resolver) {
        return props -> props.put(AvailableSettings.MULTI_TENANT_IDENTIFIER_RESOLVER, resolver);
    }
}
