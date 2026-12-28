package uz.kubesec.keycloak;

import org.keycloak.Config;
import org.keycloak.common.util.Time;
import org.keycloak.models.KeycloakSession;
import org.keycloak.models.KeycloakSessionFactory;
import org.keycloak.services.managers.BruteForceProtector;
import org.keycloak.services.managers.BruteForceProtectorFactory;

/**
 * Takes the place of Keycloak's own brute-force protection in realms that have it switched on. Without
 * this JAR Keycloak's own is back, with the realm's failureFactor: a lock on the account.
 */
public final class SignInDelaysFactory implements BruteForceProtectorFactory {
    private final SignInRules rules = new SignInRules(Time::currentTimeMillis);

    @Override
    public BruteForceProtector create(KeycloakSession session) {
        return new SignInDelays(session, rules);
    }

    @Override
    public String getId() {
        return "kubesec-sign-in-delays";
    }

    /** Above Keycloak's own (0), which makes this one the default without a setting. */
    @Override
    public int order() {
        return 100;
    }

    @Override
    public void init(Config.Scope config) {}

    @Override
    public void postInit(KeycloakSessionFactory factory) {}

    @Override
    public void close() {}
}
