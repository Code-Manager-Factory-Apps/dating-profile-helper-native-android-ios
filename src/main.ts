import { AppState, Profile, diagnose, draftOpeners, generateVariants, initialState, polishPrompt, scoreText } from "./model";
import { ResilientStorageAdapter } from "./storage";
import "./style.css";

const root = document.querySelector<HTMLDivElement>("#root")!;
const storage = new ResilientStorageAdapter();
let state: AppState = initialState();
let errorMessage = "";
let saveTimer = 0;
const node = <K extends keyof HTMLElementTagNameMap>(tag: K, text = "", className = "") => {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (className) el.className = className;
  return el;
};
const append = (parent: HTMLElement, ...children: (HTMLElement | Text)[]) => { parent.append(...children); return parent; };
const text = (value: string) => document.createTextNode(value);
function saveLater() {
  window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => { void storage.save(state).catch(() => { errorMessage = "Couldn't save right now. Your current edits are still on screen."; updateStatus(); }); }, 250);
  updateStatus("Saving on this device…");
}
function updateStatus(message = "Saved privately on this device") {
  const el = document.querySelector<HTMLElement>("#status"); if (el) el.textContent = errorMessage || message;
}
function heading(kicker: string, title: string) {
  const box = node("div"); append(box, append(node("div"), append(node("div", kicker, "eyebrow")), node("h2", title)));
  return box;
}
function area(label: string, key: keyof Profile, placeholder: string, value: string, wide = false) {
  const wrap = node("label", "", `field${wide ? " wide" : ""}`);
  append(wrap, node("span", label));
  const input = node("textarea"); input.dataset.field = key; input.placeholder = placeholder; input.value = value; wrap.append(input);
  return wrap;
}
function button(label: string, cls: string, dataKey: string, value: string) {
  const b = node("button", label, cls); b.type = "button"; b.dataset[dataKey] = value; return b;
}
function cardSection(kicker: string, title: string) {
  const section = node("section", "", "panel");
  const top = node("div", "", "section-heading"); append(top, heading(kicker, title)); section.append(top); return { section, top };
}
function render() {
  const p = state.profile;
  const diagnosis = diagnose(p.bio);
  const variants = generateVariants(p);
  const score = scoreText(p.bio);
  const page = node("div");
  const header = node("header", "", "topbar");
  const brand = node("a", "good company", "wordmark"); brand.href = "#"; brand.setAttribute("aria-label", "Good Company home");
  brand.prepend(node("span", "g", "brand-mark"));
  append(header, brand, node("div", "● Works offline · your writing stays here", "privacy")); page.append(header);
  const main = node("main");
  const intro = node("section", "", "intro");
  append(intro, node("div", "A LITTLE HELP FINDING YOUR WORDS", "eyebrow"), node("h1"));
  const title = intro.querySelector("h1")!; title.append(text("Make it sound "), append(node("em", "like you.")));
  append(intro, node("p", "Bring your real details. We’ll help shape them into a profile that’s easy to answer."), node("div", "✳  Built-in writing logic · suggestions use only details you provide", "trust")); main.append(intro);
  const nav = node("nav", "", "tabs");
  for (const [label, href] of [["Your profile", "#your-profile"], ["First messages", "#openers"], ["Saved drafts", "#saved"]]) {
    const a = node("a", label); a.href = href; if (href === "#saved") a.append(node("span", String(state.variants.length))); nav.append(a);
  }
  main.append(nav);
  const profile = cardSection("01 — START WITH YOU", "Your ingredients"); profile.section.id = "your-profile";
  const counter = node("div", "", "counter"); append(counter, node("strong", String(diagnosis.specificCount)), node("span", "details spotted")); profile.top.append(counter);
  const grid = node("div", "", "grid");
  append(grid, area("Your current bio", "bio", "Paste your bio or start with a few true details…", p.bio, true), area("Interests & little obsessions", "interests", "e.g. weekend bouldering, making dumplings", p.interests), area("A few words about you", "traits", "e.g. curious, low-key competitive", p.traits), area("What you’re looking for", "lookingFor", "e.g. someone kind who likes a slow Sunday", p.lookingFor), area("Deal-breakers (optional)", "dealbreakers", "Anything you want to keep clear", p.dealbreakers));
  const prompt = node("label", "", "field wide");
  const promptLabel = node("span", "Prompt answers "); promptLabel.append(node("small", "Two truths · ideal Sunday · best travel story")); prompt.append(promptLabel);
  const prompts = node("div", "", "prompt-grid");
  for (const [i, placeholder] of ["Two truths and a lie…", "My ideal Sunday…", "The best travel story…"].entries()) { const input = node("textarea"); input.dataset.prompt = String(i); input.placeholder = placeholder; input.value = p.prompts[i]; prompts.append(input); }
  prompt.append(prompts);
  const promptIdeas = node("div", "", "prompt-ideas");
  for (const answer of p.prompts) for (const suggestion of polishPrompt(answer)) promptIdeas.append(node("p", suggestion));
  prompt.append(promptIdeas); grid.append(prompt); profile.section.append(grid);
  const diag = node("aside", "", "diagnosis"); diag.append(node("div", "A QUICK READ", "mini-title"));
  const flags = node("div");
  for (const item of diagnosis.flags.length ? diagnosis.flags : ["Looking good. A specific detail gives people something to ask about."]) {
    const line = node("p"); line.append(node("span", diagnosis.flags.length ? "↗" : "✓"), text(item)); flags.append(line);
  }
  diag.append(flags); profile.section.append(diag); main.append(profile.section);
  const generated = cardSection("02 — TRY A FEW DIRECTIONS", "Find your version"); generated.top.append(node("span", "Five tones · two lengths", "quiet"));
  const variantsGrid = node("div", "", "variant-grid");
  if (!variants.length) variantsGrid.append(node("div", "Add a bio or a couple of real details above to get started.", "empty"));
  for (const variant of variants) {
    const item = node("article", "", "variant"); const top = node("div", "", "variant-top"); append(top, node("span", variant.tone), node("span", variant.length, "pill")); item.append(top);
    const edit = node("textarea", "", "variant-text"); edit.dataset.variant = variant.id; edit.value = variant.text; item.append(edit, button("＋ Save draft", "save-button", "save", variant.id)); variantsGrid.append(item);
  }
  generated.section.append(variantsGrid); main.append(generated.section);
  const open = cardSection("03 — START A CONVERSATION", "Notice something specific"); open.section.id = "openers";
  open.section.append(area("Paste their bio or prompts", "otherProfile", "A few lines from their profile…", p.otherProfile, true));
  const openerList = node("div", "", "opener-list"); const openers = draftOpeners(p.otherProfile);
  if (!openers.length) openerList.append(node("p", "Add a profile detail to get a thoughtful opener grounded in it.", "quiet"));
  for (const opener of openers) { const line = node("p"); line.append(node("span", "SPECIFIC TO THEIR PROFILE", "pill"), text(` ${opener}`)); openerList.append(line); }
  open.section.append(openerList); main.append(open.section);
  const saved = cardSection("04 — KEEP WHAT FEELS RIGHT", "Your saved drafts"); saved.section.id = "saved";
  saved.top.append(button("↻ Mark profile refreshed", "secondary", "refresh", "yes"));
  const scorecard = node("div", "", "scorecard"); scorecard.append(node("span", "Live bio score"));
  for (const [key, val] of Object.entries(score)) { const item = node("div"); const bold = node("b"); bold.append(node("i", String(val)), node("small", "/5")); append(item, bold, node("small", key)); scorecard.append(item); }
  saved.section.append(scorecard);
  const savedList = node("div", "", "saved-list");
  if (!state.variants.length) savedList.append(node("div", "Saved drafts will live here for side-by-side comparison.", "empty"));
  for (const variant of state.variants) {
    const item = node("article", "", "saved-card"); const content = node("div");
    content.append(node("span", `${variant.tone} · ${variant.length}`, "pill")); if (variant.favorite) content.append(node("span", "♥ Favourite", "favorite"));
    content.append(node("p", variant.text), node("small", `Saved ${new Date(variant.createdAt).toLocaleDateString()}`));
    const actions = node("div", "", "saved-actions"); actions.append(button(variant.favorite ? "Unfavourite" : "♡ Favourite", "secondary", "favorite", variant.id), button("Remove", "secondary", "delete", variant.id));
    item.append(content, actions); savedList.append(item);
  }
  saved.section.append(savedList, node("p", state.lastRefresh ? `Last profile refresh: ${new Date(state.lastRefresh).toLocaleDateString()}` : "No refresh date yet", "refresh-note")); main.append(saved.section);
  const footer = node("footer"); const status = node("span", errorMessage || "Saved privately on this device", "status"); status.id = "status"; append(footer, status, node("span", "Good Company · made for real people")); main.append(footer);
  page.append(main); root.replaceChildren(page);
}
function updateProfile(key: keyof Profile, value: string) { state.profile[key] = value as never; saveLater(); }
root.addEventListener("input", (event) => {
  const target = event.target as HTMLInputElement | HTMLTextAreaElement;
  if (target.dataset.variant) {
    const existing = state.variants.find((v) => v.id === target.dataset.variant);
    if (existing) existing.text = target.value;
    saveLater(); return;
  }
  if (target.dataset.prompt !== undefined) state.profile.prompts[Number(target.dataset.prompt)] = target.value;
  else if (target.dataset.field) updateProfile(target.dataset.field as keyof Profile, target.value);
  else return;
  saveLater();
  const focusKey = target.dataset.field ? `data-field="${target.dataset.field}"` : `data-prompt="${target.dataset.prompt}"`;
  const start = target.selectionStart;
  render();
  const replacement = root.querySelector<HTMLTextAreaElement>(`[${focusKey}]`);
  replacement?.focus(); if (start !== null) replacement?.setSelectionRange(start, start);
});
root.addEventListener("click", (event) => {
  const target = (event.target as HTMLElement).closest<HTMLButtonElement>("button"); if (!target) return;
  if (target.dataset.save) {
    const variant = generateVariants(state.profile).find((v) => v.id === target.dataset.save);
    const edited = root.querySelector<HTMLTextAreaElement>(`[data-variant="${target.dataset.save}"]`)?.value;
    if (variant) state.variants = [...state.variants.filter((v) => v.id !== variant.id), { ...variant, text: edited ?? variant.text, createdAt: new Date().toISOString() }];
  } else if (target.dataset.favorite) state.variants = state.variants.map((v) => ({ ...v, favorite: v.id === target.dataset.favorite ? !v.favorite : v.favorite }));
  else if (target.dataset.delete) state.variants = state.variants.filter((v) => v.id !== target.dataset.delete);
  else if (target.dataset.refresh) state.lastRefresh = new Date().toISOString();
  else return;
  saveLater(); render();
});
async function start() {
  try { state = await storage.load(); }
  catch { state = initialState(); errorMessage = "Couldn't load saved writing. You can still start a new draft."; }
  render();
}
void start();
