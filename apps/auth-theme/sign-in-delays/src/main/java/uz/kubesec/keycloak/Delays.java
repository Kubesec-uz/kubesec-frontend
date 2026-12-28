package uz.kubesec.keycloak;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.function.LongSupplier;

/**
 * Wrong tries by key, and how long the next one has to wait. In memory and bounded: the key unused
 * the longest makes room for a new one.
 *
 * <p>A try counts as wrong from {@link #begin} on, so tries sent at the same moment cannot all pass
 * before the first one is counted. {@link #confirm} or {@link #takeBack} follows; one that is taken back
 * leaves the wait as it was before.
 */
final class Delays {
    /**
     * @param free wrong tries before the first wait begins: the last of them starts it
     * @param first the first wait, in milliseconds; each further wrong try doubles it
     * @param longest where the doubling stops
     * @param forget how long after its last wrong try a key is forgotten
     */
    record Rule(int free, long first, long longest, long forget) {
        long waitAfter(int wrong) {
            if (wrong < free) return 0;
            int doublings = Math.min(wrong - free, 30);
            return Math.min(longest, first << doublings);
        }
    }

    private static final class Entry {
        int wrong;
        /** Of these, the ones whose outcome is not known yet. */
        int open;
        /** When the last confirmed one began. */
        long last;
        long notBefore;
    }

    private final Map<String, Entry> entries;
    private final LongSupplier clock;

    Delays(int capacity, LongSupplier clock) {
        this.clock = clock;
        this.entries = new LinkedHashMap<>(64, 0.75f, true) {
            private static final long serialVersionUID = 1L;

            @Override
            protected boolean removeEldestEntry(Map.Entry<String, Entry> eldest) {
                return size() > capacity;
            }
        };
    }

    /** Whether a try may go on now. It then counts as wrong until it is taken back. */
    synchronized boolean begin(String key, Rule rule) {
        long now = clock.getAsLong();
        Entry entry = entries.computeIfAbsent(key, k -> new Entry());
        if (now < entry.notBefore) return false;
        if (entry.open == 0 && now - entry.last > rule.forget()) entry.wrong = 0;
        entry.wrong++;
        entry.open++;
        entry.notBefore = now + rule.waitAfter(entry.wrong);
        return true;
    }

    /** The try that began at {@code began} was wrong. */
    synchronized void confirm(String key, long began) {
        Entry entry = entries.get(key);
        if (entry == null) return;
        entry.open = Math.max(0, entry.open - 1); // 0: cleared by a sign-in in between
        entry.last = Math.max(entry.last, began);
    }

    /** The try of an earlier {@link #begin} was not wrong, or came to nothing. */
    synchronized void takeBack(String key, Rule rule) {
        Entry entry = entries.get(key);
        if (entry == null) return;
        entry.open = Math.max(0, entry.open - 1); // 0: cleared by a sign-in in between
        entry.wrong--;
        if (entry.wrong <= 0) entries.remove(key);
        else entry.notBefore = entry.last + rule.waitAfter(entry.wrong);
    }

    synchronized void clear(String key) {
        entries.remove(key);
    }

    synchronized int size() {
        return entries.size();
    }
}
