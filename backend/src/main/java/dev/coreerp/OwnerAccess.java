package dev.coreerp;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/** Server-side access policy; a public login page does not grant ERP access. */
@Component
public record OwnerAccess(boolean enabled, String username) {
  public OwnerAccess(
      @Value("${app.owner-only:false}") boolean enabled,
      @Value("${app.owner-username:admin}") String username) {
    if (enabled && (username == null || username.isBlank()))
      throw new IllegalArgumentException("An owner username is required in owner-only mode");
    this.enabled = enabled;
    this.username = username;
  }

  public boolean allows(String name) {
    return !enabled || username.equals(name);
  }
}
