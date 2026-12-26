export type Tone = "Witty" | "Warm" | "Direct" | "Quirky" | "Confident";
export type Length = "Short" | "Full";
export interface Profile {
  bio: string;
  interests: string;
  traits: string;
  lookingFor: string;
  dealbreakers: string;
  prompts: [string, string, string];
  otherProfile: string;
}
export interface Variant { id: string; tone: Tone; length: Length; text: string; favorite: boolean; createdAt: string }
export interface AppState { profile: Profile; variants: Variant[]; lastRefresh: string | null }
export const emptyProfile = (): Profile => ({ bio: "", interests: "", traits: "", lookingFor: "", dealbreakers: "", prompts: ["", "", ""], otherProfile: "" });
export const initialState = (): AppState => ({ profile: emptyProfile(), variants: [], lastRefresh: null });

const clichés = ["partner in crime", "love to laugh", "fluent in sarcasm", "work hard play hard", "just ask", "looking for my other half", "live laugh love"];
const vague = ["i love adventures", "i love to travel", "i like having fun", "i enjoy good food", "i love music"];
const specifics = (text: string): number => {
  const words = text.match(/\b(?:[A-Z][a-z]+|\d+|[a-z]+(?:ing|ies|s))\b/g) ?? [];
  return new Set(words.map((w) => w.toLowerCase())).size;
};
export interface Diagnosis { flags: string[]; specificCount: number }
export function diagnose(bio: string): Diagnosis {
  const lower = bio.toLowerCase();
  const flags: string[] = [];
  for (const phrase of clichés) if (lower.includes(phrase)) flags.push(`Try replacing “${phrase}” with a detail only you could share.`);
  for (const phrase of vague) if (lower.includes(phrase)) flags.push("Add a concrete example to make this interest feel personal.");
  const words = bio.trim().split(/\s+/).filter(Boolean).length;
  if (words < 12 && words > 0) flags.push("This is quite short. Add one or two details someone can ask you about.");
  if (words > 120) flags.push("This is long for a bio. Keep the strongest details and trim the rest.");
  if (bio.trim() && !/[?]|\b(ask|recommend|choose|tell me|what's your)\b/i.test(bio)) flags.push("Add a small question or invitation to give someone an easy opener.");
  if (!bio.trim()) flags.push("Start with a detail, routine, or small opinion that sounds like you.");
  return { flags: [...new Set(flags)], specificCount: specifics(bio) };
}

function cleanCliches(text: string): string {
  let clean = text;
  for (const phrase of [...clichés, ...vague]) clean = clean.replace(new RegExp(phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "ig"), "").replace(/\s{2,}/g, " ");
  return clean.replace(/([,;:])\s*([.!?])/g, "$2").replace(/\s+([,.!?])/g, "$1").trim();
}
function facts(profile: Profile): string[] {
  return [profile.interests, profile.traits, profile.lookingFor]
    .flatMap((s) => s.split(/[\n,;]+/)).map((s) => s.trim()).filter(Boolean);
}
export function generateVariants(profile: Profile): Variant[] {
  const factList = facts(profile);
  const source = cleanCliches(profile.bio).replace(/\s+/g, " ").trim();
  const base = source && source.length > 10 ? source : factList.join(" · ");
  if (!base) return [];
  const hook = factList[0] ?? "a good conversation";
  const lines: Record<Tone, string> = {
    Witty: `${base}${base.endsWith(".") ? "" : "."} Current debate: ${hook} deserves a spot in everyone's week. What would you add?`,
    Warm: `${base}${base.endsWith(".") ? "" : "."} I make room for the small things that turn an ordinary day into a good one. What does that for you?`,
    Direct: `${base}${base.endsWith(".") ? "" : "."} Here for clear communication and meeting someone who enjoys ${hook}. What's your version of a great day?`,
    Quirky: `${base}${base.endsWith(".") ? "" : "."} A strong case can be made for ${hook}. Bring your evidence and I'll bring a follow-up question.`,
    Confident: `${base}${base.endsWith(".") ? "" : "."} I know what I enjoy and I'm happy to share it. Tell me what you could talk about for hours.`,
  };
  const tones: Tone[] = ["Witty", "Warm", "Direct", "Quirky", "Confident"];
  return tones.flatMap((tone) => (["Short", "Full"] as const).map((length) => {
    const text = lines[tone];
    const shortened = length === "Short" && text.length > 180 ? `${base.slice(0, 115).replace(/[,. ]+$/, "")}… ${hook}. What would you add?` : text;
    return { id: `${tone.toLowerCase()}-${length.toLowerCase()}`, tone, length, text: cleanCliches(shortened), favorite: false, createdAt: new Date().toISOString() };
  }));
}

export function draftOpeners(profileText: string): string[] {
  const candidates = profileText.split(/[.!?\n]+/).map((s) => s.trim()).filter((s) => s.length >= 12 && s.length <= 110);
  const details = candidates.filter((s) => /\b[A-Z][a-z]+\b|\d|\b(pasta|hiking|climbing|dog|cat|coffee|book|film|museum|mountain|beach|jazz|garden|travel|bake|run|yoga|sunday)\b/i.test(s));
  return [...new Set(details)].slice(0, 5).map((detail) => {
    const clipped = detail.replace(/\s+/g, " ").replace(/[.!?]+$/, "");
    return `You mentioned “${clipped}” — how did you get into that?`;
  });
}

export function polishPrompt(answer: string): string[] {
  const source = cleanCliches(answer.replace(/\s+/g, " ").trim());
  if (!source) return [];
  return [
    `${source}${/[.!?]$/.test(source) ? "" : "."} What's your answer?`,
    `${source}${/[.!?]$/.test(source) ? "" : "."} Tell me what you would add.`,
  ];
}

export interface Score { specific: number; curious: number; authentic: number; concise: number }
export function scoreText(text: string): Score {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const q = /\?|\b(ask me|tell me|what's your)\b/i.test(text);
  return {
    specific: Math.min(5, Math.floor(specifics(text) / 4)),
    curious: q ? 5 : 1,
    authentic: text.trim() ? Math.min(5, 2 + Math.floor(specifics(text) / 8)) : 0,
    concise: words.length === 0 ? 0 : words.length <= 65 ? 5 : words.length <= 110 ? 3 : 1,
  };
}
