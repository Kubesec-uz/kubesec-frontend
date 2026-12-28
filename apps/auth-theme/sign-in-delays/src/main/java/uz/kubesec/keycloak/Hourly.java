package uz.kubesec.keycloak;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.function.LongSupplier;

/** Counts by key within a period that starts with a key's first count. Bounded like {@link Delays}. */
final class Hourly {
    private static final class Count {
        long from;
        int number;
    }

    private final Map<String, Count> counts;
    private final long period;
    private final LongSupplier clock;

    Hourly(int capacity, long period, LongSupplier clock) {
        this.period = period;
        this.clock = clock;
        this.counts = new LinkedHashMap<>(64, 0.75f, true) {
            private static final long serialVersionUID = 1L;

            @Override
            protected boolean removeEldestEntry(Map.Entry<String, Count> eldest) {
                return size() > capacity;
            }
        };
    }

    synchronized int add(String key) {
        Count count = counts.computeIfAbsent(key, k -> new Count());
        long now = clock.getAsLong();
        if (now - count.from > period) {
            count.from = now;
            count.number = 0;
        }
        return ++count.number;
    }

    synchronized int count(String key) {
        Count count = counts.get(key);
        return count == null || clock.getAsLong() - count.from > period ? 0 : count.number;
    }
}
