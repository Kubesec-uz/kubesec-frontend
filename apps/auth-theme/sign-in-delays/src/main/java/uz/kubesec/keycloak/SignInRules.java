package uz.kubesec.keycloak;

import java.net.InetAddress;
import java.net.UnknownHostException;
import java.util.Arrays;
import java.util.function.LongSupplier;
import uz.kubesec.keycloak.Delays.Rule;

/**
 * Who waits after wrong passwords and wrong one-time codes (backend D-299). Knows nothing of Keycloak.
 *
 * <ul>
 *   <li>A wrong password makes only its own address wait, and only for that account. Nobody can
 *       lock an owner out from another address.
 *   <li>Many wrong passwords for one account within an hour, whatever the addresses: every address
 *       gets fewer free tries and longer waits, but never none.
 *   <li>A wrong one-time code makes the account wait, whatever the address: only somebody who has the
 *       password gets that far, so a stranger cannot cause it, and six digits need the stricter
 *       count.
 * </ul>
 */
final class SignInRules {
    private static final long SECOND = 1000;
    private static final long MINUTE = 60 * SECOND;
    private static final long HOUR = 60 * MINUTE;

    static final Rule PASSWORD = new Rule(5, 30 * SECOND, 5 * MINUTE, HOUR);
    static final Rule PASSWORD_UNDER_ATTACK = new Rule(2, MINUTE, 5 * MINUTE, HOUR);
    static final Rule CODE = new Rule(5, 30 * SECOND, 15 * MINUTE, 12 * HOUR);
    /** Wrong passwords for one account in an hour that make it an attack. One address reaches 20. */
    static final int ATTACK = 50;

    private static final int CAPACITY = 100_000;

    private final Delays passwords;
    private final Delays codes;
    private final Hourly attacks;
    private final LongSupplier clock;

    SignInRules(LongSupplier clock) {
        this.clock = clock;
        passwords = new Delays(CAPACITY, clock);
        codes = new Delays(CAPACITY, clock);
        attacks = new Hourly(CAPACITY, HOUR, clock);
    }

    /** One request's try. Exactly one of the ends follows; {@link #end} is safe after the others. */
    final class Try {
        private final Delays delays;
        private final String key;
        private final String account;
        private final Rule rule;
        final boolean allowed;
        private final long began = clock.getAsLong();
        private boolean open;

        private Try(Delays delays, String key, String account, Rule rule) {
            this.delays = delays;
            this.key = key;
            this.account = account;
            this.rule = rule;
            this.allowed = delays.begin(key, rule);
            this.open = allowed;
        }

        /** Wrong: it stays counted. True when this one makes it an attack on the account. */
        boolean wrong() {
            if (!open) return false;
            open = false;
            delays.confirm(key, began);
            return delays == passwords && attacks.add(account) == ATTACK;
        }

        /** The sign-in is complete: this key starts anew. */
        void right() {
            open = false;
            delays.clear(key);
        }

        /** The request is over; without a verdict the try does not count. */
        void end() {
            if (open) delays.takeBack(key, rule);
            open = false;
        }
    }

    Try password(String account, String address) {
        Rule rule = attacks.count(account) >= ATTACK ? PASSWORD_UNDER_ATTACK : PASSWORD;
        return new Try(passwords, account + ' ' + network(address), account, rule);
    }

    Try code(String account) {
        return new Try(codes, account, account, CODE);
    }

    /** What one subscriber gets: an IPv4 address, or the /64 of an IPv6 one (as in HAProxy). */
    static String network(String address) {
        if (address == null) return "?";
        if (address.indexOf(':') < 0) return address;
        try {
            // Only digits and colons get here, so nothing is looked up.
            byte[] bytes = InetAddress.getByName(address).getAddress();
            if (bytes.length == 4) return InetAddress.getByAddress(bytes).getHostAddress();
            return InetAddress.getByAddress(Arrays.copyOf(Arrays.copyOf(bytes, 8), 16)).getHostAddress();
        } catch (UnknownHostException e) {
            return address;
        }
    }
}
