// Scaffold a feature that follows the registry contract
// (app/src/features/registry/defineFeature.ts).
//
//   pnpm create:feature --name color-balance --type panel [--dry-run]
//
// Writes app/src/features/<name>/:
//   <name>.feature.ts        its definition (registry.test.ts finds it)
//   <Name>Panel.tsx          the panel, built from ControlRow + ToolButtonGroup
//   <Name>Panel.test.tsx     a jsdom test: label from the definition, a choice
//                            lights, the disabled state says why
// and nothing else: no store, no engine code, no E2E spec, no ADR. The
// playground's Panel Lab shows the new panel on its own (pnpm dev:playground).
//
// Only `panel` exists. Brush and adjustment features need engine work this
// cannot write, so they are refused rather than half-generated.
//
// Never overwrites: an existing folder or a taken feature id stops it before
// anything is written. --dry-run prints the plan and writes nothing.
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const REPO = join(dirname(fileURLToPath(import.meta.url)), "..");
export const TYPES = ["panel"];
const NAME = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;

const words = (name) => name.split("-");
export const pascal = (name) => words(name).map((w) => w[0].toUpperCase() + w.slice(1)).join("");
const camel = (name) => pascal(name)[0].toLowerCase() + pascal(name).slice(1);
const title = (name) => words(name).map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");
/** "color-balance" → ColorBalancePanel; "example-panel" → ExamplePanel. */
export const componentName = (name) => (name.endsWith("-panel") ? pascal(name) : `${pascal(name)}Panel`);

/** @returns {string | null} why the name is refused, or null */
export function nameProblem(name) {
  if (typeof name !== "string" || name === "") return "a --name is required";
  if (name.length > 40) return "the name is longer than 40 characters";
  if (!NAME.test(name))
    return `"${name}" is not a feature name: lowercase words joined by single hyphens, starting with a letter (e.g. color-balance)`;
  if (["registry", "history", "tools", "canvas"].includes(name)) return `"${name}" is an existing area, not a new feature`;
  return null;
}

function* featureFiles(dir) {
  if (!existsSync(dir)) return;
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) yield* featureFiles(p);
    else if (n.endsWith(".feature.ts")) yield p;
  }
}

/** The three files for a panel feature, as { path: contents }. Pure. */
export function panelFiles(name) {
  const Feature = `${camel(name)}Feature`;
  const Panel = componentName(name);
  const label = title(name);
  const id = `panel.${name}`;
  return {
    [`${name}.feature.ts`]: `// ${label}: a Tools panel. Scaffolded by \`pnpm create:feature\`.
//
// Its shared metadata (name, icon, where it appears) lives here, and every
// surface that shows it imports this (features/registry/defineFeature.ts).
// registry.test.ts finds this file by its name: there is nothing to register.
//
// Before it ships, its words move to shared/i18n/editor/ and are read as they
// are shown: \`get label() { return t("…"); }\` (lib/i18n.ts).
import { SlidersHorizontal } from "lucide-react";
import { defineFeature } from "@/features/registry/defineFeature";

export const ${Feature} = defineFeature({
  id: "${id}",
  label: "${label}",
  icon: SlidersHorizontal,
  placement: { panel: {} },
});
`,
    [`${Panel}.tsx`]: `// ${label}. Built from the panels' own parts: ControlRow for the label and
// the reason a control is unavailable, ToolButtonGroup for a set of choices.
// Open it in the playground's Panel Lab: pnpm dev:playground.
//
// The choice lives in component state until the panel needs it elsewhere. A
// setting other code reads belongs in ToolSettings (lib/types.ts) with its
// default in lib/defaultToolSettings.ts, not in a new store.
import { useState } from "react";
import { ControlRow } from "@/components/ui/control-row";
import { ToolButtonGroup } from "@/components/ui/tool-button-group";
import { labelFor } from "@/features/registry/defineFeature";
import { ${Feature} } from "./${name}.feature";

/** The panel's choices. Ids are what gets stored: keep them once shipped. */
const CHOICES = [
  { id: "first", label: "First" },
  { id: "second", label: "Second" },
] as const;
type Choice = (typeof CHOICES)[number]["id"];

export function ${Panel}({ disabled = false }: { disabled?: boolean }) {
  const [choice, setChoice] = useState<Choice>("first");
  return (
    <ControlRow label={labelFor(${Feature}, "panel")} reason={disabled ? "Open a photo first" : undefined}>
      {({ labelId, reasonId }) => (
        <ToolButtonGroup
          aria-labelledby={labelId}
          aria-describedby={reasonId}
          options={CHOICES}
          value={choice}
          onChange={(id) => setChoice(id as Choice)}
          disabled={disabled}
        />
      )}
    </ControlRow>
  );
}
`,
    [`${Panel}.test.tsx`]: `// @vitest-environment jsdom
//
// ${label}: the row is named by the feature's definition, a choice lights
// when picked, and the disabled panel says why.
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ${Feature} } from "./${name}.feature";
import { ${Panel} } from "./${Panel}";

const renderPanel = (disabled = false) =>
  render(<${Panel} disabled={disabled} />, { wrapper: TooltipProvider });

it("is named by its definition, and a picked choice lights", () => {
  renderPanel();
  const group = screen.getByRole("radiogroup", { name: ${Feature}.label });
  const second = screen.getByRole("radio", { name: "Second" });
  expect(second.getAttribute("aria-checked")).toBe("false");
  fireEvent.click(second);
  expect(second.getAttribute("aria-checked")).toBe("true");
  expect(group).toBeTruthy();
});

it("disabled: no choice can be picked, and it says why", () => {
  renderPanel(true);
  for (const radio of screen.getAllByRole("radio")) expect(radio).toHaveProperty("disabled", true);
  expect(screen.getByText("Open a photo first")).toBeTruthy();
});
`,
  };
}

/**
 * Plan (and unless dryRun, write) a feature. Throws with the reason on any
 * refusal, before a single file is written.
 * @param {{ name: string, type: string, dryRun?: boolean, into?: string, repo?: string }} o
 */
export function createFeature({ name, type, dryRun = false, into = "app/src/features", repo = REPO }) {
  const problem = nameProblem(name);
  if (problem) throw new Error(problem);
  if (!TYPES.includes(type))
    throw new Error(`--type ${type ?? "(missing)"} is not supported; supported: ${TYPES.join(", ")}`);
  const dir = join(repo, into, name);
  if (existsSync(dir)) throw new Error(`${relative(repo, dir)} already exists; nothing was written`);
  const id = `panel.${name}`;
  for (const f of featureFiles(join(repo, "app", "src"))) {
    if (readFileSync(f, "utf8").includes(`id: "${id}"`))
      throw new Error(`the feature id ${id} is already defined in ${relative(repo, f)}; nothing was written`);
  }
  const files = Object.entries(panelFiles(name)).map(([file, body]) => ({ path: join(dir, file), body }));
  if (!dryRun) {
    mkdirSync(dir, { recursive: true });
    // "wx": fail rather than overwrite, even if something appeared meanwhile.
    for (const f of files) writeFileSync(f.path, f.body, { flag: "wx" });
  }
  return { dir, files: files.map((f) => relative(repo, f.path)), panel: componentName(name) };
}

function parseArgs(argv) {
  const out = { dryRun: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--dry-run") out.dryRun = true;
    else if (a === "--name" || a === "--type") out[a.slice(2)] = argv[++i];
    else if (a.startsWith("--name=") || a.startsWith("--type=")) out[a.slice(2, 6)] = a.slice(7);
    else throw new Error(`unknown argument ${a}`);
  }
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    const args = parseArgs(process.argv.slice(2));
    const r = createFeature(args);
    console.log(`${args.dryRun ? "Would create" : "Created"} ${relative(REPO, r.dir)}/`);
    for (const f of r.files) console.log(`  ${f}`);
    if (!args.dryRun) {
      console.log(`
Next:
  pnpm --filter stamp-tool exec vitest run ${relative(join(REPO, "app"), r.dir)}   its test
  pnpm dev:playground                       Panel Lab → ${r.panel}
  pnpm gate                                 once, when it does what you want

Registration: none. registry.test.ts and the playground find it by its file
names. The one step left is where it appears in the editor: render
<${r.panel} disabled={!hasImage} /> in features/tools/ToolsSidebar.tsx for the
tile that owns it (and add the tile to features/tools/toolGroups.ts if it is
a new one).`);
    }
  } catch (e) {
    console.error(`create:feature: ${e.message}`);
    process.exit(1);
  }
}
