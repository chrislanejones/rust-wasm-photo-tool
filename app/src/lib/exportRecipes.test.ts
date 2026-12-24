import { describe, expect, it } from "vitest";
import {
  BUILT_IN_RECIPES,
  findRecipe,
  normalizeRecipes,
  recipeFileStem,
  recipeGeometry,
} from "./exportRecipes";
import { recipeChangeRows, recipeName } from "./recipeText";

describe("recipeGeometry", () => {
  it("exact 1080×1350 crops a landscape photo from the center", () => {
    const g = recipeGeometry(4000, 3000, { fit: "exact", width: 1080, height: 1350 });
    expect(g.width).toBe(1080);
    expect(g.height).toBe(1350);
    expect(g.crop.height).toBe(3000);
    expect(g.crop.width).toBe(2400);
    expect(g.crop.x).toBe(800);
  });

  it("exact upscales a small photo to the exact size", () => {
    const g = recipeGeometry(400, 500, { fit: "exact", width: 1080, height: 1350 });
    expect([g.width, g.height]).toEqual([1080, 1350]);
    expect(g.crop).toEqual({ x: 0, y: 0, width: 400, height: 500 });
  });

  it("long edge never upscales", () => {
    expect(recipeGeometry(800, 600, { fit: "long", size: 1600 })).toMatchObject({ width: 800, height: 600 });
    expect(recipeGeometry(3000, 4000, { fit: "long", size: 1600 })).toMatchObject({ width: 1200, height: 1600 });
  });
});

describe("recipeFileStem", () => {
  it("fills the tokens", () => {
    expect(recipeFileStem("{name}-{n}-{w}x{h}", { name: "beach", n: 3, w: 1080, h: 1350 })).toBe(
      "beach-3-1080x1350",
    );
  });

  it("fills the shared rename tokens: {width} {height} {ext} {date} {original}", () => {
    const t = { name: "beach", n: 3, w: 1080, h: 1350, ext: "jpg", original: "IMG_4021", dateTaken: "2024-05-01 10:30" };
    expect(recipeFileStem("{name}-{width}x{height}-{ext}", t)).toBe("beach-1080x1350-jpg");
    expect(recipeFileStem("{date}_{original}", t)).toBe("2024-05-01_IMG_4021");
    expect(recipeFileStem("{date:YYYYMMDD}-{n}", t)).toBe("20240501-3");
  });

  it("an EXIF colon date never reaches the file name as a colon", () => {
    const t = { name: "beach", n: 1, w: 1, h: 1, dateTaken: "2024:05:01 10:30:00" };
    expect(recipeFileStem("{date:YYYY-MM-DD HH:mm}", t)).toBe("2024-05-01 1030");
  });

  it("replaces characters a file system refuses", () => {
    expect(recipeFileStem("a/b:c", { name: "x", n: 1, w: 1, h: 1 })).toBe("a-b-c");
  });

  it("falls back to the photo name when empty", () => {
    expect(recipeFileStem("  ", { name: "beach", n: 1, w: 1, h: 1 })).toBe("beach");
  });
});

describe("normalizeRecipes", () => {
  const good = {
    id: "r1",
    name: "Blog",
    size: { fit: "width", size: 1200 },
    format: "webp",
    quality: 82,
    pattern: "{name}",
  };

  it("keeps a valid recipe", () => {
    expect(normalizeRecipes([good])).toEqual([good]);
  });

  it("drops a bad one instead of guessing", () => {
    expect(normalizeRecipes([{ ...good, format: "gif" }, { ...good, id: "r2", size: { fit: "exact" } }])).toEqual([]);
  });

  it("refuses an id that claims to be a built-in, and duplicates", () => {
    expect(normalizeRecipes([{ ...good, id: "builtin:x" }, good, good])).toHaveLength(1);
  });

  it("is empty for anything that is not a list", () => {
    expect(normalizeRecipes(undefined)).toEqual([]);
    expect(normalizeRecipes({})).toEqual([]);
  });
});

// A saved recipe with an exact size: no built-in has one.
const portrait = {
  id: "r-portrait",
  name: "Portrait 1080×1350",
  size: { fit: "exact" as const, width: 1080, height: 1350 },
  format: "jpeg" as const,
  quality: 85,
  pattern: "{name}-portrait",
};

it("findRecipe looks in the built-ins, then the saved", () => {
  expect(findRecipe("builtin:web-1600", [])?.name).toBe("Web 1600");
  expect(findRecipe("r-portrait", [portrait])?.name).toBe("Portrait 1080×1350");
  expect(findRecipe(null, [])).toBeNull();
  expect(BUILT_IN_RECIPES).toHaveLength(5);
});

it("no built-in forces a crop: the Instagram one is gone, and an id left over from it finds nothing", () => {
  expect(BUILT_IN_RECIPES.filter((r) => r.size.fit === "exact")).toEqual([]);
  expect(findRecipe("builtin:instagram", [])).toBeNull();
});

describe("the examples (Night 3)", () => {
  it("lead the built-ins and keep each photo's shape: no forced crop", () => {
    expect(BUILT_IN_RECIPES.slice(0, 3).map((r) => r.name)).toEqual(["Article image", "Product photo", "Social card"]);
    // What the menu shows: every built-in has a key, and in English it reads the same.
    expect(BUILT_IN_RECIPES.map(recipeName)).toEqual(BUILT_IN_RECIPES.map((r) => r.name));
    for (const r of BUILT_IN_RECIPES.slice(0, 3)) {
      expect(r.size.fit, r.name).not.toBe("exact");
      // Settings only: nothing in a recipe could hold an image.
      expect(Object.keys(r).sort(), r.name).toEqual(["format", "id", "name", "pattern", "quality", "size"]);
    }
  });
});

describe("recipeChangeRows", () => {
  const article = findRecipe("builtin:article", [])!;
  const insta = portrait;
  const text = (rows: ReturnType<typeof recipeChangeRows>) =>
    rows.map(({ term, value, changed }) => `${term}: ${value}${changed ? " *" : ""}`);
  const one = (r: typeof article, w = 4000, h = 3000, format: "jpeg" | "webp" = "jpeg", quality = 75) =>
    text(recipeChangeRows(r, { format, quality, photo: { w, h } }));

  it("one photo: each setting before → after, by the export's own geometry", () => {
    expect(one(article)).toEqual(["Format: JPEG → WebP *", "Size: 4000×3000 → 1200×900 *", "Quality: 75 → 80 *"]);
  });

  it("names what stays: a photo already small enough, the same format and quality", () => {
    expect(one(article, 800, 600, "webp", 80)).toEqual(["Format: WebP", "Size: 800×600", "Quality: 80"]);
  });

  it("an exact size says it crops, and how much", () => {
    expect(one(insta)).toEqual([
      "Format: JPEG",
      "Size: 4000×3000 → 1080×1350 *",
      "Crop: 2400×3000 from the center *",
      "Quality: 75 → 85 *",
    ]);
    // Already 4:5: scaled, not cropped — a rounding pixel is not a crop.
    expect(one(insta, 2001, 2501)).not.toContain(expect.stringMatching(/^Crop/));
  });

  it("a ZIP: the rule, and for an exact size how many photos it crops", () => {
    const shapes = [{ w: 2048, h: 1536 }, { w: 1200, h: 1500 }, { w: 1000, h: 800 }];
    expect(text(recipeChangeRows(article, { format: "jpeg", quality: 75, shapes }))).toEqual([
      "Format: JPEG → WebP *",
      "Size: 1200 px wide *",
      "Quality: 75 → 80 *",
    ]);
    expect(text(recipeChangeRows(insta, { format: "jpeg", quality: 75, shapes }))).toContain(
      "Crop: 2 of 3, from the center *",
    );
  });

  it("a photo with no known size gives the rule, not a made-up size", () => {
    expect(one(article, 0, 0)[1]).toBe("Size: 1200 px wide *");
  });
});
