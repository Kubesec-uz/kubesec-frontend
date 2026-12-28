package uz.kubesec.keycloak;

import jakarta.ws.rs.core.UriInfo;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;
import java.util.Set;
import org.jboss.logging.Logger;
import org.keycloak.common.ClientConnection;
import org.keycloak.models.AbstractKeycloakTransaction;
import org.keycloak.models.KeycloakSession;
import org.keycloak.models.RealmModel;
import org.keycloak.models.UserModel;
import org.keycloak.models.credential.OTPCredentialModel;
import org.keycloak.models.credential.RecoveryAuthnCodesCredentialModel;
import org.keycloak.services.managers.AuthenticationManager;
import org.keycloak.services.managers.DefaultBruteForceProtector;
import org.keycloak.sessions.AuthenticationSessionModel;

/**
 * {@link SignInRules} in Keycloak's sign-in, one per request. The forms ask {@link
 * #isTemporarilyDisabled} before they look at a password or a code, several times per request, and
 * report the outcome afterwards. The base class sorts out which credentials count.
 */
final class SignInDelays extends DefaultBruteForceProtector {
    private static final Logger logger = Logger.getLogger(SignInDelays.class);
    private static final Set<String> CODES =
            Set.of(OTPCredentialModel.TYPE, RecoveryAuthnCodesCredentialModel.TYPE);

    private final KeycloakSession session;
    private final SignInRules rules;
    private final Map<String, SignInRules.Try> passwords = new HashMap<>();
    private final Map<String, SignInRules.Try> codes = new HashMap<>();
    private boolean endEnlisted;

    SignInDelays(KeycloakSession session, SignInRules rules) {
        super(session.getKeycloakSessionFactory());
        this.session = session;
        this.rules = rules;
    }

    @Override
    public boolean isTemporarilyDisabled(KeycloakSession session, RealmModel realm, UserModel user) {
        // Outside a sign-in (the administration console) nobody is locked: the waits are addresses'.
        AuthenticationSessionModel signIn = session.getContext().getAuthenticationSession();
        if (signIn == null) return false;
        String account = account(realm, user);
        if (!password(account, session.getContext().getConnection()).allowed) return true;
        // The password was right: now it is about the code.
        boolean known = "true".equals(signIn.getAuthNote(AuthenticationManager.PASSWORD_VALIDATED));
        return known && !code(account).allowed;
    }

    @Override
    protected void processLogin(
            RealmModel realm,
            UserModel user,
            ClientConnection connection,
            UriInfo uri,
            boolean success,
            Set<String> categories) {
        String account = account(realm, user);
        boolean withCode = categories != null && !Collections.disjoint(CODES, categories);
        if (success) {
            password(account, connection).right();
            if (withCode) code(account).right();
        } else if (withCode) {
            code(account).wrong();
        } else if (password(account, connection).wrong()) {
            logger.warnf(
                    "sign-in: %d wrong passwords within an hour for user %s from several addresses",
                    SignInRules.ATTACK, user.getId());
        }
    }

    private static String account(RealmModel realm, UserModel user) {
        return realm.getId() + ' ' + user.getId();
    }

    private SignInRules.Try password(String account, ClientConnection connection) {
        endWithRequest();
        return passwords.computeIfAbsent(account, a -> rules.password(a, connection.getRemoteAddr()));
    }

    private SignInRules.Try code(String account) {
        endWithRequest();
        return codes.computeIfAbsent(account, rules::code);
    }

    private void endWithRequest() {
        if (endEnlisted) return;
        endEnlisted = true;
        session.getTransactionManager().enlistAfterCompletion(new AbstractKeycloakTransaction() {
            @Override
            protected void commitImpl() {
                end();
            }

            @Override
            protected void rollbackImpl() {
                end();
            }
        });
    }

    private void end() {
        passwords.values().forEach(SignInRules.Try::end);
        codes.values().forEach(SignInRules.Try::end);
    }
}
