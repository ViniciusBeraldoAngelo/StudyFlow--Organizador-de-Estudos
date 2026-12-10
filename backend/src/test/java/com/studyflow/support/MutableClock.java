package com.studyflow.support;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;

/** A clock tests can move forward, to check rules that depend on time passing (RN03, RN04). */
public final class MutableClock extends Clock {

    private volatile Instant now;

    public MutableClock() {
        reset();
    }

    /** Back to the real current time (in microseconds, the database precision). */
    public void reset() {
        now = Instant.now().truncatedTo(ChronoUnit.MICROS);
    }

    /** Jumps to a given moment (kept in microseconds, the database precision). */
    public void setTo(Instant instant) {
        now = instant.truncatedTo(ChronoUnit.MICROS);
    }

    public void advance(Duration duration) {
        now = now.plus(duration);
    }

    @Override
    public Instant instant() {
        return now;
    }

    @Override
    public ZoneId getZone() {
        return ZoneOffset.UTC;
    }

    @Override
    public Clock withZone(ZoneId zone) {
        return Clock.fixed(now, zone);
    }
}
