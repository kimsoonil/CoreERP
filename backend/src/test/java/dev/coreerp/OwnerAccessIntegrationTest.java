package dev.coreerp;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest(
    properties = {
      "app.admin-password=test-admin-password-123",
      "app.owner-only=true",
      "spring.profiles.active=test"
    })
@AutoConfigureMockMvc
class OwnerAccessIntegrationTest extends PostgresTestSupport {
  @Autowired MockMvc mvc;
  @Autowired CoreMapper db;
  @Autowired JdbcTemplate sql;
  @Autowired PasswordEncoder encoder;

  @BeforeEach
  void accounts() {
    assertTrue(sql.queryForObject("SELECT current_database()", String.class).endsWith("_test"));
    if (db.account("owner-outsider") == null) {
      long id = db.createUser("owner-outsider", encoder.encode("test-outsider-password-123"));
      db.userRole(id, "ADMIN");
    }
    sql.update(
        "UPDATE coreerp.users SET status='ACTIVE' WHERE username IN ('admin','owner-outsider')");
  }

  @Test
  void anonymousCannotReadErpOrSwagger() throws Exception {
    mvc.perform(get("/api/products")).andExpect(status().isUnauthorized());
    mvc.perform(get("/v3/api-docs")).andExpect(status().isUnauthorized());
    mvc.perform(get("/api/health")).andExpect(status().isOk());
  }

  @AfterEach
  void removeOnlyOwnedFixtureAccount() {
    sql.update(
        "DELETE FROM coreerp.user_roles WHERE user_id=(SELECT id FROM coreerp.users WHERE"
            + " username='owner-outsider')");
    sql.update("DELETE FROM coreerp.users WHERE username='owner-outsider'");
  }

  @Test
  void correctNonOwnerPasswordAndExistingAdminSessionAreRejected() throws Exception {
    mvc.perform(
            post("/api/auth/login")
                .with(csrf())
                .param("username", "owner-outsider")
                .param("password", "test-outsider-password-123"))
        .andExpect(status().isUnauthorized());
    mvc.perform(get("/api/products").with(user("owner-outsider").roles("ADMIN")))
        .andExpect(status().isUnauthorized());
  }

  @Test
  void ownerCanLoginAndLogoutWithCsrfButUnsafeWriteIsRejected() throws Exception {
    var result =
        mvc.perform(
                post("/api/auth/login")
                    .with(csrf())
                    .param("username", "admin")
                    .param("password", "test-admin-password-123"))
            .andExpect(status().isOk())
            .andReturn();
    var session = (MockHttpSession) result.getRequest().getSession(false);
    assertNotNull(session);
    mvc.perform(get("/api/auth/me").session(session))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.username").value("admin"));
    mvc.perform(
            post("/api/products").session(session).contentType("application/json").content("{}"))
        .andExpect(status().isForbidden());
    mvc.perform(post("/api/auth/logout").session(session).with(csrf()))
        .andExpect(status().isNoContent());
    assertTrue(session.isInvalid());
  }

  @Test
  void lockedOwnerIsStillRejected() throws Exception {
    sql.update("UPDATE coreerp.users SET status='LOCKED' WHERE username='admin'");
    try {
      mvc.perform(get("/api/products").with(user("admin").roles("ADMIN")))
          .andExpect(status().isUnauthorized());
    } finally {
      sql.update("UPDATE coreerp.users SET status='ACTIVE' WHERE username='admin'");
    }
  }

  @Test
  void enabledPolicyRequiresOwnerAndMatchesExactUsername() {
    assertThrows(IllegalArgumentException.class, () -> new OwnerAccess(true, " "));
    assertFalse(new OwnerAccess(true, "admin").allows("Admin"));
    assertTrue(new OwnerAccess(false, "admin").allows("sales"));
  }
}
