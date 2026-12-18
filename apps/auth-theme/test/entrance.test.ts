import { describe, expect, it } from "vitest";
import { entrance } from "../src/login/components/Layout";

describe("how the form column comes in", () => {
  it("rises when a page opens", () => {
    expect(entrance("login.ftl", undefined, null)).toBe("rise");
    expect(entrance("login-reset-password.ftl", "success", null)).toBe("rise");
  });

  it("slides in from the side of the tab that was chosen", () => {
    expect(entrance("register.ftl", undefined, "register")).toBe("from-right");
    expect(entrance("login.ftl", undefined, "login")).toBe("from-left");
    // A note for another page (the switch was left unfinished) does not count.
    expect(entrance("login.ftl", undefined, "register")).toBe("rise");
  });

  it("stays still when the server shows the same page again with an error", () => {
    expect(entrance("login.ftl", "error", null)).toBe("still");
    expect(entrance("register.ftl", "error", "register")).toBe("still");
  });
});
