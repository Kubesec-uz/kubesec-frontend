package uz.kubesec.keycloak;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Test;

class SignInRulesTest {
    private static final String OWNER = "198.51.100.7";
    private static final String STRANGER = "203.0.113.9";

    private long now = 1_800_000_000_000L;
    private final SignInRules rules = new SignInRules(() -> now);

    private boolean wrongPassword(String address) {
        SignInRules.Try attempt = rules.password("aziza", address);
        if (attempt.allowed) attempt.wrong();
        attempt.end();
        return attempt.allowed;
    }

    private boolean rightPassword(String address) {
        SignInRules.Try attempt = rules.password("aziza", address);
        if (attempt.allowed) attempt.right();
        attempt.end();
        return attempt.allowed;
    }

    private boolean wrongCode() {
        SignInRules.Try attempt = rules.code("aziza");
        if (attempt.allowed) attempt.wrong();
        attempt.end();
        return attempt.allowed;
    }

    @Test
    void theWaitGrowsForTheAddressAndStopsAtFiveMinutes() {
        for (int i = 0; i < 5; i++) assertTrue(wrongPassword(STRANGER));
        for (int seconds : new int[] {30, 60, 120, 240, 300, 300, 300}) {
            now += seconds * 1000L - 1;
            assertFalse(rightPassword(STRANGER), "let through before " + seconds + " s");
            now += 1;
            assertTrue(wrongPassword(STRANGER), "still refused after " + seconds + " s");
        }
    }

    @Test
    void refusedTriesDoNotProlongTheWait() {
        for (int i = 0; i < 5; i++) wrongPassword(STRANGER);
        for (int i = 0; i < 29; i++) {
            now += 1000;
            assertFalse(wrongPassword(STRANGER));
        }
        now += 1000;
        assertTrue(rightPassword(STRANGER));
    }

    @Test
    void aStrangerNeverKeepsTheOwnerOut() {
        // A day of guessing as fast as the waits allow, from a hundred addresses.
        for (int minute = 0; minute < 24 * 60; minute++) {
            for (int host = 0; host < 100; host++) wrongPassword("203.0.113." + host);
            assertTrue(rightPassword(OWNER), "minute " + minute);
            now += 60_000;
        }
    }

    @Test
    void anAttackFromManyAddressesLeavesEachFewerTries() {
        int host = 0;
        for (int i = 0; i < SignInRules.ATTACK; i++) assertTrue(wrongPassword("203.0.113." + host++));
        assertTrue(wrongPassword(OWNER));
        assertTrue(wrongPassword(OWNER));
        assertFalse(rightPassword(OWNER), "a third try at once");
        now += 60_000;
        assertTrue(rightPassword(OWNER), "after a minute");
        now += 60 * 60_000 + 1;
        for (int i = 0; i < 4; i++) assertTrue(wrongPassword(OWNER));
        assertTrue(rightPassword(OWNER), "an hour later it is as before");
    }

    @Test
    void aSignInStartsTheCountAnew() {
        for (int round = 0; round < 3; round++) {
            for (int i = 0; i < 4; i++) assertTrue(wrongPassword(OWNER));
            assertTrue(rightPassword(OWNER));
        }
    }

    @Test
    void anHourWithoutWrongTriesIsForgotten() {
        for (int i = 0; i < 5; i++) wrongPassword(OWNER);
        now += 60 * 60_000 + 1;
        for (int i = 0; i < 4; i++) assertTrue(wrongPassword(OWNER));
        assertTrue(rightPassword(OWNER));
    }

    @Test
    void codesWaitForTheWholeAccountUpToFifteenMinutes() {
        for (int i = 0; i < 5; i++) assertTrue(wrongCode());
        for (int seconds : new int[] {30, 60, 120, 240, 480, 900, 900}) {
            now += seconds * 1000L - 1;
            assertFalse(wrongCode(), "let through before " + seconds + " s");
            now += 1;
            assertTrue(wrongCode(), "still refused after " + seconds + " s");
        }
        assertTrue(rightPassword(OWNER), "codes do not touch the password step");
    }

    @Test
    void triesAtTheSameMomentShareTheCount() {
        List<SignInRules.Try> open = new ArrayList<>();
        for (int i = 0; i < 20; i++) open.add(rules.password("aziza", STRANGER));
        assertEquals(5, open.stream().filter(attempt -> attempt.allowed).count());
        open.forEach(SignInRules.Try::end); // none was wrong
        for (int i = 0; i < 4; i++) assertTrue(wrongPassword(STRANGER));
        assertTrue(rightPassword(STRANGER));
    }

    @Test
    void aTryWithoutAVerdictDoesNotCount() {
        for (int i = 0; i < 50; i++) rules.password("aziza", OWNER).end();
        for (int i = 0; i < 50; i++) rules.code("aziza").end();
        assertTrue(rightPassword(OWNER));
        assertTrue(wrongCode());
    }

    @Test
    void aTryWithoutAVerdictDoesNotStartTheWaitAgain() {
        // The step before the code: the right password also asks whether the account waits for a code.
        for (int i = 0; i < 5; i++) wrongCode();
        now += 30_000;
        rules.code("aziza").end();
        SignInRules.Try attempt = rules.code("aziza");
        assertTrue(attempt.allowed);
        attempt.right();
        for (int i = 0; i < 5; i++) wrongPassword(OWNER);
        now += 30_000;
        rules.password("aziza", OWNER).end();
        assertTrue(rightPassword(OWNER));
    }

    @Test
    void openTriesAreNotForgotten() {
        for (int i = 0; i < 5; i++) assertTrue(rules.password("aziza", STRANGER).allowed);
        assertFalse(rules.password("aziza", STRANGER).allowed);
    }

    @Test
    void accountsAreApart() {
        for (int i = 0; i < 6; i++) wrongPassword(STRANGER);
        assertTrue(rules.password("bobur", STRANGER).allowed);
    }

    @Test
    void anIpv6SubscriberIsOneAddress() {
        assertEquals(SignInRules.network("2001:db8:1:2::1"), SignInRules.network("2001:db8:1:2:ffff::9"));
        assertFalse(SignInRules.network("2001:db8:1:2::1").equals(SignInRules.network("2001:db8:1:3::1")));
        assertEquals("192.0.2.1", SignInRules.network("::ffff:192.0.2.1"));
        assertEquals("192.0.2.1", SignInRules.network("192.0.2.1"));
    }

    @Test
    void theMemoryIsBounded() {
        Delays delays = new Delays(3, () -> now);
        for (int i = 0; i < 5; i++) delays.begin("a", SignInRules.CODE);
        assertFalse(delays.begin("a", SignInRules.CODE));
        for (String key : List.of("b", "c", "d")) delays.begin(key, SignInRules.CODE);
        assertEquals(3, delays.size());
        assertTrue(delays.begin("a", SignInRules.CODE), "the oldest made room");
    }
}
