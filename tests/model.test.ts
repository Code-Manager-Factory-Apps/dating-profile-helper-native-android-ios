import { describe, expect, it } from "vitest";
import { diagnose, draftOpeners, generateVariants, polishPrompt, scoreText } from "../src/model";

describe("built-in writing logic", () => {
  it("flags cliches and vague statements with useful advice", () => {
    const result = diagnose("Love to laugh, fluent in sarcasm, and I love adventures.");
    expect(result.flags.length).toBeGreaterThanOrEqual(2);
    expect(result.flags.join(" ")).toMatch(/replace|concrete example/i);
  });
  it("creates at least four fact-grounded tones and removes flagged cliches", () => {
    const variants = generateVariants({ bio: "Love to laugh and fluent in sarcasm.", interests: "weekend bouldering, making dumplings", traits: "curious", lookingFor: "kind conversation", dealbreakers: "", prompts: ["", "", ""], otherProfile: "" });
    expect(variants.length).toBeGreaterThanOrEqual(4);
    expect(variants.some((v) => v.text.includes("bouldering"))).toBe(true);
    expect(variants.every((v) => !/love to laugh|fluent in sarcasm/i.test(v.text))).toBe(true);
  });
  it("reacts to changed facts", () => {
    const a = generateVariants({ bio: "", interests: "bouldering", traits: "", lookingFor: "", dealbreakers: "", prompts: ["", "", ""], otherProfile: "" })[0];
    const b = generateVariants({ bio: "", interests: "pottery", traits: "", lookingFor: "", dealbreakers: "", prompts: ["", "", ""], otherProfile: "" })[0];
    expect(a.text).not.toBe(b.text);
  });
  it("drafts openers that quote details from a pasted profile", () => {
    const profile = "I spend Sundays baking sourdough. Last year I hiked Mount Katahdin. I also like films.";
    const openers = draftOpeners(profile);
    expect(openers.length).toBeGreaterThan(0);
    expect(openers.every((line) => /sourdough|Katahdin|films/i.test(line))).toBe(true);
  });
  it("offers prompt polish grounded in the supplied answer", () => {
    expect(polishPrompt("My ideal Sunday is pottery class and a long walk.")).toEqual([
      "My ideal Sunday is pottery class and a long walk. What's your answer?",
      "My ideal Sunday is pottery class and a long walk. Tell me what you would add.",
    ]);
  });
  it("changes the scorecard with text edits", () => {
    expect(scoreText("I like stuff.")).not.toEqual(scoreText("Sunday bouldering at the old quarry? Bring your best route recommendation."));
    expect(scoreText("Hey").curious).toBeLessThan(scoreText("What is your favorite trail?").curious);
  });
});
