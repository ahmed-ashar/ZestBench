export type BlogBlock =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "h3"; text: string }
  | { type: "quote"; text: string }
  | { type: "ul" | "ol"; items: string[] }
  | { type: "code"; code: string; language?: string };

export type BlogPost = {
  slug: string;
  title: string;
  excerpt: string;
  description: string;
  date: string;
  updated?: string;
  category: "CSS" | "Images" | "Workflow" | "Design";
  readingTime: number;
  featured?: boolean;
  keywords: string[];
  toolSlugs: string[];
  body: BlogBlock[];
};

export const posts: BlogPost[] = [
  {
    slug: "css-gradients-that-do-not-look-muddy",
    title: "CSS gradients that do not look muddy",
    excerpt:
      "Most ugly gradients are not a color problem. They are a spacing, interpolation, and contrast problem. Here is a practical fix.",
    description:
      "Learn why CSS gradients turn muddy and how to fix them with midpoint stops, better interpolation, and contrast checks.",
    date: "2026-10-18",
    category: "CSS",
    readingTime: 6,
    featured: true,
    keywords: ["css gradient", "gradient design", "oklch", "color interpolation"],
    toolSlugs: ["gradient-generator", "glassmorphism-generator", "text-effects-generator"],
    body: [
      {
        type: "p",
        text: "A gradient is a small piece of color theory with a layout problem attached. When two colors meet, the browser draws a line between them in a color space. If that line passes through gray, the result looks dirty even when both endpoint colors are beautiful.",
      },
      {
        type: "p",
        text: "The fix is rarely “pick better colors.” It is usually one of four things: add an intermediate stop, change the color space, give the gradient a clearer direction, or stop using a gradient where flat color would communicate better.",
      },
      { type: "h2", text: "1. Add a midpoint that carries the hue" },
      {
        type: "p",
        text: "A two-stop gradient from deep blue to warm orange can pass through a dull brown-gray. Add a stop at 50% with a deliberate in-between color — often a brighter magenta or coral — and the transition starts to feel designed instead of accidental.",
      },
      {
        type: "code",
        code: `.card {
  background: linear-gradient(
    135deg,
    #241a5c 0%,
    #a33a8f 48%,
    #ff6a3d 100%
  );
}`,
        language: "css",
      },
      { type: "h2", text: "2. Use interpolation intentionally" },
      {
        type: "p",
        text: "Modern browsers support color interpolation hints such as `in oklch` and `in srgb-linear`. OKLCH tends to keep perceived lightness steadier, while sRGB-linear can avoid the dark middle that appears in some blue-to-yellow blends. Test the result rather than assuming one is always better.",
      },
      {
        type: "code",
        code: `.badge {
  background: linear-gradient(90deg in oklch, #4b3bff, #d9f24b);
}`,
        language: "css",
      },
      {
        type: "p",
        text: "If you need maximum compatibility, keep the standard syntax and hand-place stops. A three-stop gradient with tuned percentages works everywhere.",
      },
      { type: "h2", text: "3. Give the angle a job" },
      {
        type: "p",
        text: "Angles are not decoration. A 135° gradient implies light from the top-left and movement toward the bottom-right. A 90° gradient creates a horizontal reading rhythm. A 0° gradient often reads as a loading state. Choose the direction that supports the composition, then keep it consistent across cards and buttons.",
      },
      {
        type: "quote",
        text: "If the gradient is carrying text, check contrast at the lightest and darkest point — not just the average.",
      },
      { type: "h2", text: "4. Protect the text layer" },
      {
        type: "p",
        text: "Text over a gradient needs a contrast plan. Either keep the text inside a quieter band, add a translucent scrim, or give the type a solid backing plate. A drop shadow is not a contrast strategy; it is a hint that the composition needs separation.",
      },
      { type: "h2", text: "5. Know when to stop" },
      {
        type: "p",
        text: "Gradients are strongest when they do one job: suggest depth, separate a hero from the page, or give a small element personality. When a gradient is also a border, a shadow, a background, and a text fill, the interface starts to feel noisy. Pick one role and let the rest of the design stay quiet.",
      },
      {
        type: "p",
        text: "Use the gradient generator to test stops, angle, and export sizes. Preview at the actual size you will ship — a gradient that looks subtle in a 300px card can become a completely different color at 1600px.",
      },
    ],
  },
  {
    slug: "clip-path-shapes-without-svg",
    title: "Clip-path shapes without touching SVG",
    excerpt:
      "Polygons, circles, and rounded corners can do more than most people expect. A short guide to building shapes that still respond to layout.",
    description:
      "A practical guide to CSS clip-path polygons, circle and ellipse shapes, rounded corners, and accessible fallbacks.",
    date: "2026-10-09",
    category: "CSS",
    readingTime: 5,
    keywords: ["clip-path", "css shapes", "polygon", "responsive design"],
    toolSlugs: ["clip-path-generator", "blob-generator", "border-radius-generator"],
    body: [
      {
        type: "p",
        text: "Clip-path is the rare CSS feature that feels like a design tool but behaves like layout. You define a region, and everything outside it disappears. The element still occupies its original box, which is both the superpower and the trap.",
      },
      { type: "h2", text: "Start with the box you already have" },
      {
        type: "p",
        text: "A clip-path does not resize the element. If you clip a 400px card into a narrow arrow, the layout still reserves 400px. That is useful for overlapping compositions, but it is wrong for a sequence of stacked cards. Decide whether you want a visual mask or a new layout box before you start moving points.",
      },
      {
        type: "code",
        code: `.tag {
  clip-path: polygon(0 0, 92% 0, 100% 50%, 92% 100%, 0 100%);
}`,
        language: "css",
      },
      { type: "h2", text: "Polygon points are percentages for a reason" },
      {
        type: "p",
        text: "Percentage coordinates scale with the element, so the same shape works at 200px and 800px wide. Use percentages for responsive shapes and pixels only when the shape must keep a fixed corner radius or notch.",
      },
      { type: "h2", text: "Rounded corners are a separate feature" },
      {
        type: "p",
        text: "The `round` keyword works with `polygon()` in modern browsers and can soften otherwise sharp corners. It is not a replacement for `border-radius`, and support is narrower. If the shape is mostly a rectangle with one unusual corner, border-radius plus a small polygon may be more robust.",
      },
      {
        type: "code",
        code: `.panel {
  clip-path: polygon(0 0, 100% 0, 100% 82%, 88% 100%, 0 100%);
  border-radius: 18px;
}`,
        language: "css",
      },
      { type: "h2", text: "Do not clip focus rings" },
      {
        type: "p",
        text: "A clipped element also clips its focus outline. If the element is interactive, add an inner focus treatment or wrap it in a parent that can show an unclipped ring. Keyboard users should never lose the indicator because of a decoration.",
      },
      {
        type: "p",
        text: "For organic blobs, a polygon with many points becomes hard to edit. Use a dedicated blob generator that writes smooth curves, then export the SVG or CSS path instead of hand-tuning fifty coordinates.",
      },
    ],
  },
  {
    slug: "favicon-checklist-2026",
    title: "The favicon checklist for 2026",
    excerpt:
      "A favicon is a tiny brand asset with a surprising number of failure modes. Here is the short list worth shipping.",
    description:
      "A practical favicon checklist covering SVG, ICO, Apple touch icons, Android icons, manifest files, and dark-mode contrast.",
    date: "2026-09-27",
    category: "Design",
    readingTime: 7,
    featured: true,
    keywords: ["favicon", "apple touch icon", "web manifest", "branding"],
    toolSlugs: ["favicon-generator", "image-resizer", "placeholder-image-generator"],
    body: [
      {
        type: "p",
        text: "Favicons are viewed at 16 pixels, 32 pixels, and sometimes a 180-pixel home-screen tile. That range makes them harder than most brand assets. A logo that looks great on a billboard can turn into a gray smudge in a browser tab.",
      },
      { type: "h2", text: "Start with a mark that survives a square" },
      {
        type: "p",
        text: "Use one letter, one simple glyph, or one bold geometric shape. Remove thin strokes, small text, and gradients that depend on subtle contrast. Test the mark at 16px before you fall in love with it at 512px.",
      },
      { type: "h2", text: "Ship these files" },
      {
        type: "ul",
        items: [
          "`favicon.ico` with 16, 32, and 48px frames for legacy browser tabs and bookmarks.",
          "A 32px PNG for modern browsers that prefer PNG.",
          "An SVG favicon for crisp rendering on high-density displays.",
          "A 180px Apple touch icon with a solid background and safe padding.",
          "192px and 512px Android icons referenced from the web manifest.",
        ],
      },
      { type: "h2", text: "Mind the maskable safe zone" },
      {
        type: "p",
        text: "Android can mask icons into a circle, squircle, or rounded square. Keep the important part of the mark inside the central 80% of the canvas. If the mark touches the edges, it may be cropped on one launcher and look off-center on another.",
      },
      { type: "h2", text: "Test both light and dark browser chrome" },
      {
        type: "p",
        text: "A transparent favicon with dark strokes disappears in a dark tab bar. A white glyph disappears in a light tab bar. The safest default is a solid tile with a deliberate background, or an SVG that responds to `prefers-color-scheme` when the browser supports it.",
      },
      {
        type: "code",
        code: `<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">`,
        language: "html",
      },
      { type: "h2", text: "Cache busting matters" },
      {
        type: "p",
        text: "Browsers cache favicons aggressively. After replacing one, expect some users to see the old icon until their cache expires. Use a new filename or a version query string when the change is important, and verify in a private window before assuming the deploy failed.",
      },
      {
        type: "p",
        text: "The favicon generator packages the whole set — ICO, PNGs, SVG, manifest, and copy-ready tags — into one ZIP so the files stay consistent.",
      },
    ],
  },
  {
    slug: "compress-images-without-uploading-them",
    title: "Compress images without uploading them",
    excerpt:
      "Client-side canvas compression is fast, private, and good enough for most web images. Here is how to choose quality and when to resize instead.",
    description:
      "Understand browser-based image compression, quality settings, format choice, and when resizing matters more than re-encoding.",
    date: "2026-09-14",
    category: "Images",
    readingTime: 6,
    keywords: ["image compression", "webp", "client-side image tools", "image performance"],
    toolSlugs: ["image-compressor", "image-resizer", "image-format-converter", "image-whitespace-remover"],
    body: [
      {
        type: "p",
        text: "Most image compression advice starts with a server or a third-party service. For the images on a marketing site, a browser-based compressor is often enough — and it has an obvious privacy advantage: the file never leaves the device.",
      },
      { type: "h2", text: "Resize first, compress second" },
      {
        type: "p",
        text: "A 4000px photo displayed in a 800px card is wasting bytes before compression even starts. Resize to the largest size the layout will actually render, then choose a quality level. Compression cannot recover detail that the layout never shows.",
      },
      { type: "h2", text: "Pick a format for the job" },
      {
        type: "ul",
        items: [
          "WebP for most photos and UI imagery on the web. It balances quality and size well.",
          "JPG for compatibility when transparency is not needed. Expect visible artifacts at low quality.",
          "PNG for transparency, sharp UI, and images with flat color. It is usually larger for photos.",
          "AVIF when you can afford slower encoding and want very small photographic files.",
        ],
      },
      { type: "h2", text: "Quality is not a percentage of “goodness”" },
      {
        type: "p",
        text: "A quality slider controls how aggressively the encoder discards detail. The right value depends on the image. Text and sharp edges need more quality than a soft background photo. Compare the result at 100% zoom, not at thumbnail size.",
      },
      {
        type: "quote",
        text: "A smaller file that looks bad is not an optimization. Check the edges, gradients, and small type before you ship.",
      },
      { type: "h2", text: "Watch the transparent pixels" },
      {
        type: "p",
        text: "JPG has no alpha channel. Transparent areas become black or white depending on the encoder. If the image needs transparency, keep PNG or WebP, or intentionally place it on a solid background first.",
      },
      { type: "h2", text: "Batch with a reason" },
      {
        type: "p",
        text: "A batch compressor is useful for a folder of product shots or blog images, but do not apply one quality setting to everything blindly. Separate photography, screenshots, and transparent marks, then choose settings for each group.",
      },
      {
        type: "p",
        text: "The compressor processes up to 20 files at once, keeps the originals in memory, and downloads a ZIP when you are done. Nothing is uploaded, so it is safe for client work and unreleased screenshots.",
      },
    ],
  },
  {
    slug: "social-post-sizes-that-actually-fit",
    title: "Social post sizes that actually fit",
    excerpt:
      "A cheat sheet for the dimensions that matter, plus why safe zones and text scale matter more than the exact pixel count.",
    description:
      "A practical guide to Instagram, LinkedIn, X, Facebook, YouTube, Pinterest, and Open Graph image sizes, with safe-zone tips.",
    date: "2026-08-30",
    category: "Design",
    readingTime: 5,
    keywords: ["social media sizes", "instagram post size", "linkedin image size", "open graph"],
    toolSlugs: ["social-post-generator", "placeholder-image-generator", "image-cropper"],
    body: [
      {
        type: "p",
        text: "Every platform publishes slightly different recommendations, and every feed crops them differently. The pixel count is a starting point, but the safe zone and the text scale are what determine whether a post survives contact with a real feed.",
      },
      { type: "h2", text: "The short list" },
      {
        type: "ul",
        items: [
          "Instagram square: 1080 × 1080.",
          "Instagram portrait: 1080 × 1350.",
          "Instagram story and Reels cover: 1080 × 1920.",
          "X post: 1600 × 900. X banner: 1500 × 500.",
          "LinkedIn portrait: 1080 × 1350. LinkedIn link image: 1200 × 627.",
          "Facebook post: 1200 × 630.",
          "YouTube thumbnail: 1280 × 720.",
          "Pinterest pin: 1000 × 1500.",
          "Open Graph fallback: 1200 × 630.",
        ],
      },
      { type: "h2", text: "Design inside a safe zone" },
      {
        type: "p",
        text: "Keep critical text and logos away from the outer 8–12% of the canvas. Profile overlays, rounded corners, and platform chrome can cover the edges. A centered composition with generous margins is more resilient than a layout that fills every corner.",
      },
      { type: "h2", text: "Scale text for the feed, not the editor" },
      {
        type: "p",
        text: "A 42px headline looks large on a 1080px canvas in a design tool. In a phone feed it may be the size of a caption. Start around 80–120px for a primary headline on a square post, then adjust after viewing the export on a phone.",
      },
      { type: "h2", text: "Keep one idea per image" },
      {
        type: "p",
        text: "A social post is not a slide deck. One headline, one supporting line, and one visual hierarchy is usually enough. If the viewer has to read three paragraphs, the post is doing too much.",
      },
      {
        type: "p",
        text: "The social post generator includes presets for each platform, draggable text blocks, background images, header and footer bars, and PDF export for print-friendly variants.",
      },
    ],
  },
  {
    slug: "better-blank-states-with-placeholder-images",
    title: "Better blank states with placeholder images",
    excerpt:
      "Placeholders should communicate size, tone, and intent — not just fill a gray box. A short guide to using them well.",
    description:
      "How to use placeholder images in mockups and design systems without shipping fake content or misleading empty states.",
    date: "2026-08-12",
    category: "Workflow",
    readingTime: 4,
    keywords: ["placeholder image", "mockup", "design system", "empty state"],
    toolSlugs: ["placeholder-image-generator", "dummy-text-generator", "image-resizer"],
    body: [
      {
        type: "p",
        text: "A placeholder image has two jobs: reserve the right amount of space, and make the intended content obvious. A gray rectangle does the first job. A labeled rectangle with the right aspect ratio does both.",
      },
      { type: "h2", text: "Match the aspect ratio of the real asset" },
      {
        type: "p",
        text: "If the final image will be a 16:9 photograph, use a 16:9 placeholder. A square placeholder will make the layout look fine in the mockup and broken when real assets arrive. The same rule applies to avatars, product thumbnails, and hero images.",
      },
      { type: "h2", text: "Put the dimensions in the image" },
      {
        type: "p",
        text: "A placeholder that says “1200 × 630” is easier to hand off than one that says “Image.” It tells the next person exactly what to supply and reduces back-and-forth during content entry.",
      },
      { type: "h2", text: "Choose a tone that matches the product" },
      {
        type: "p",
        text: "A soft cream placeholder with a serif label feels different from a bright gradient with a bold monospace label. Neither is wrong. The placeholder is part of the design system, so it should not feel like a debug artifact.",
      },
      { type: "h2", text: "Do not confuse placeholders with empty states" },
      {
        type: "p",
        text: "A placeholder stands in for content that will exist. An empty state explains why content is missing and what the user can do next. Use different visuals and different copy. Shipping a placeholder into an empty state makes a product feel unfinished.",
      },
      {
        type: "p",
        text: "The placeholder generator exports PNG, JPG, WebP, or SVG at custom dimensions, with optional labels, gradients, and transparency. Pair it with the dummy text generator when you need a complete mockup in a hurry.",
      },
    ],
  },
];

export function getPost(slug: string): BlogPost | undefined {
  return posts.find((post) => post.slug === slug);
}

export function relatedPosts(slug: string, limit = 2): BlogPost[] {
  const current = getPost(slug);
  if (!current) return posts.slice(0, limit);
  return posts
    .filter((post) => post.slug !== slug)
    .sort((a, b) => {
      const aMatch = a.category === current.category ? 1 : 0;
      const bMatch = b.category === current.category ? 1 : 0;
      return bMatch - aMatch;
    })
    .slice(0, limit);
}

export function formatDate(date: string): string {
  return new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric" }).format(
    new Date(`${date}T12:00:00Z`),
  );
}
