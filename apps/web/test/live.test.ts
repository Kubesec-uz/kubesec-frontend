import { describe, expect, it } from "vitest";
import {
  endsAt,
  groupByDay,
  onAir,
  parseJoinError,
  phaseOf,
  recordingEmbed,
  secondsUntil,
} from "../lib/live";

const NOW = Date.parse("2026-12-16T10:00:00Z"); // 15:00 in Tashkent

describe("player phase", () => {
  const at = (state: Parameters<typeof phaseOf>[0]["state"], startsAt: string) =>
    phaseOf({ state, startsAt }, NOW);

  it("counts down before the start and waits for the teacher after it", () => {
    expect(at("scheduled", "2026-12-16T11:00:00Z")).toBe("scheduled");
    expect(at("scheduled", "2026-12-16T10:00:00Z")).toBe("waiting");
    expect(at("scheduled", "2026-12-16T09:00:00Z")).toBe("waiting");
  });

  it("follows the lesson's own state otherwise", () => {
    expect(at("live", "2026-12-16T09:00:00Z")).toBe("live");
    expect(at("ended", "2026-12-16T09:00:00Z")).toBe("preparing");
    expect(at("recording_ready", "2026-12-16T09:00:00Z")).toBe("recording");
    expect(at("cancelled", "2026-12-17T09:00:00Z")).toBe("cancelled");
  });

  it("counts the seconds to the start", () => {
    expect(secondsUntil("2026-12-16T10:01:30Z", NOW)).toBe(90);
    expect(secondsUntil("2026-12-16T09:00:00Z", NOW)).toBe(0);
    expect(endsAt({ startsAt: "2026-12-16T10:00:00Z", durationMin: 90 })).toBe(NOW + 90 * 60_000);
  });
});

describe("schedule days", () => {
  it("groups by the day in Tashkent, not in UTC", () => {
    const groups = groupByDay(
      [
        { startsAt: "2026-12-17T19:30:00Z" }, // 00:30 on the 18th in Tashkent
        { startsAt: "2026-12-16T12:00:00Z" },
        { startsAt: "2026-12-16T07:00:00Z" },
        { startsAt: "2026-12-17T05:00:00Z" },
      ],
      new Date(NOW),
    );
    expect(groups.map(({ day, relative, items }) => [day, relative, items.length])).toEqual([
      ["2026-12-16", "today", 2],
      ["2026-12-17", "tomorrow", 1],
      ["2026-12-18", null, 1],
    ]);
    expect(groups[0]!.items[0]!.startsAt).toBe("2026-12-16T07:00:00Z");
  });
});

describe("recordings", () => {
  it("embeds YouTube recordings only", () => {
    const embed = "https://www.youtube-nocookie.com/embed/abcDEF12345";
    expect(recordingEmbed("https://www.youtube.com/watch?v=abcDEF12345")).toBe(embed);
    expect(recordingEmbed("https://youtu.be/abcDEF12345")).toBe(embed);
    expect(recordingEmbed("https://www.youtube.com/embed/abcDEF12345")).toBe(embed);
    expect(recordingEmbed("https://bbb.example/playback/x")).toBeNull();
    expect(recordingEmbed("https://evil.test/watch?v=abcDEF12345")).toBeNull();
    expect(recordingEmbed("not a url")).toBeNull();
    expect(recordingEmbed(null)).toBeNull();
  });

  it("finds the lesson on air", () => {
    expect(onAir([])).toBeNull();
  });
});

describe("join link errors", () => {
  it("accepts only the reasons the API sends", () => {
    expect(parseJoinError("expired")).toBe("expired");
    expect(parseJoinError("unavailable")).toBe("unavailable");
    expect(parseJoinError("nope")).toBeNull();
    expect(parseJoinError(["expired", "denied"])).toBeNull();
    expect(parseJoinError(undefined)).toBeNull();
  });
});
