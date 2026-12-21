export type ToolCategory =
  | "CSS Generators"
  | "Content Tools"
  | "Image Tools"
  | "Developer Tools"
  | "PDF Tools"
  | "Utility Tools"
  | "Online Compilers";

export interface ToolFaq {
  q: string;
  a: string;
}

export interface Tool {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  category: ToolCategory;
  icon: string;
  badge?: "New";
  accent: [string, string];
  keywords: string[];
  intro: string[];
  features: string[];
  faqs: ToolFaq[];
}

export const categoryInfo: Record<
  ToolCategory,
  { slug: string; blurb: string; icon: string; color: string }
> = {
  "CSS Generators": {
    slug: "css",
    blurb: "Create polished CSS effects and shapes with live previews.",
    icon: "Blend",
    color: "#ea580c",
  },
  "Content Tools": {
    slug: "content",
    blurb: "Generate useful content and assets for layouts and mockups.",
    icon: "PenLine",
    color: "#4f46e5",
  },
  "Image Tools": {
    slug: "image",
    blurb: "Compress, resize, crop, filter, and inspect images without uploading a single byte.",
    icon: "Image",
    color: "#0284c7",
  },
  "Developer Tools": {
    slug: "dev",
    blurb: "Format JSON, decode JWTs, test regex, diff code, and capture syntax-highlighted code shots.",
    icon: "Braces",
    color: "#2563eb",
  },
  "PDF Tools": {
    slug: "pdf",
    blurb: "Merge, split, and convert PDFs and images locally in your browser with zero uploads.",
    icon: "FileStack",
    color: "#dc2626",
  },
  "Utility Tools": {
    slug: "utility",
    blurb: "Generate QR codes, passwords, UUIDs, WCAG color scales, word counts, and OG meta tags.",
    icon: "QrCode",
    color: "#0d9488",
  },
  "Online Compilers": {
    slug: "compilers",
    blurb: "Write, compile, and run Python, HTML/CSS/JS, SQL, C, C++, Java, Go, Rust, and 10 more languages online.",
    icon: "Terminal",
    color: "#ea580c",
  },
};

export const tools: Tool[] = [
  {
    slug: "gradient-generator",
    name: "Gradient Generator",
    tagline: "Design smooth, beautiful gradients fast — with live preview and instant CSS export.",
    description:
      "Build linear, radial, and conic gradients with draggable color stops, curated presets, and one-click CSS or image export.",
    category: "CSS Generators",
    icon: "Blend",
    accent: ["#e85d2a", "#f97316"],
    keywords: ["gradient", "css", "linear", "radial", "conic", "background", "color stops"],
    intro: [
      "The Gradient Generator is a visual editor for CSS gradients. Add up to twenty color stops, drag them to the exact position you want, and switch between linear, radial, and conic modes while the preview updates instantly.",
      "When the gradient looks right, copy production-ready CSS or export a pixel-accurate PNG, JPG, WebP, or SVG at social, HD, or custom dimensions. Everything renders in your browser, so no file or color value ever leaves your device.",
    ],
    features: [
      "Linear, radial, and conic gradients with precise angle and position controls",
      "Up to 20 draggable color stops, plus reverse, distribute, and randomize actions",
      "Curated presets to start from and a full reset when you want a blank canvas",
      "CSS copy and PNG, JPG, WebP, or SVG export at custom dimensions",
    ],
    faqs: [
      {
        q: "Which CSS gradient types can I create?",
        a: "Linear gradients with a custom angle, radial gradients with a configurable center and shape, and conic gradients with a starting angle and center position.",
      },
      {
        q: "Can I add more than two colors?",
        a: "Yes. Add up to 20 stops, drag each one along the stop bar, or type an exact percentage. You can also reverse the order or distribute all stops evenly.",
      },
      {
        q: "Can I export the gradient as an image?",
        a: "Yes. Pick PNG, JPG, WebP, or SVG, choose HD, square, story, or custom dimensions, and download a browser-rendered asset. SVG export is available for linear and radial gradients.",
      },
      {
        q: "Is the generated CSS production-ready?",
        a: "The output is standard background CSS with rgba colors and percentage stops. Paste it into any stylesheet, CSS-in-JS file, or Tailwind arbitrary value.",
      },
    ],
  },
  {
    slug: "mesh-gradient-generator",
    name: "Mesh Gradient Generator",
    tagline: "Drag color nodes on the canvas, blend multi-point gradients, and add subtle film grain — export as CSS, SVG, or high-res images.",
    description:
      "Create fluid, multi-point CSS mesh gradients with customizable grain and noise texture online. Drag color nodes, preview live, and export CSS, SVG, PNG, JPG, or WebP for free.",
    category: "CSS Generators",
    icon: "WandSparkles",
    badge: "New",
    accent: ["#db2777", "#f43f5e"],
    keywords: ["mesh gradient", "aurora gradient", "grainy gradient", "noise texture", "css background", "svg mesh"],
    intro: [
      "Mesh Gradient Generator turns multi-point aurora and organic mesh backgrounds into an interactive visual canvas. Drag numbered color nodes directly over the preview, double-click to add new points, and dial in wave warp and film grain.",
      "Switch between Fluid SVG-CSS for rich organic blending or Pure Radial CSS for lightweight stylesheets, or export crisp PNG, JPG, WebP, and vector SVG wallpapers at HD, 4K, Square, or Story sizes.",
    ],
    features: [
      "Interactive canvas with draggable color nodes and double-click to add stops",
      "Curated flow presets: Silk Fold, Diagonal Beam, Eclipse Wave, and Corner Glow",
      "Adjustable wave warp, softness, and tactile film-grain noise intensity",
      "Fluid SVG-CSS or Pure Radial CSS copy plus PNG, JPG, WebP, and SVG export",
    ],
    faqs: [
      {
        q: "How do I move or add color nodes?",
        a: "Drag any numbered handle directly on the live mesh preview to reposition its glow. Double-click anywhere on the canvas to add a new color node, or click Shuffle flow for instant inspiration.",
      },
      {
        q: "What is the difference between Fluid SVG-CSS and Pure Radial CSS?",
        a: "Fluid SVG-CSS embeds a self-contained SVG data URI with organic blur and noise filters inside background-image. Pure Radial CSS generates standard layered radial-gradient() rules with zero SVG markup.",
      },
      {
        q: "Can I export 4K wallpapers or vector SVG?",
        a: "Yes. Open the Export asset section to pick PNG, JPG, WebP, or SVG at HD (1920×1080), 4K (3840×2160), Square, Story, or custom dimensions.",
      },
    ],
  },
  {
    slug: "clip-path-generator",
    name: "Clip-Path Generator",
    tagline: "Design creative shapes using CSS clip-path with a visual point editor.",
    description:
      "Build clip-path shapes from presets or drag polygon points directly, then copy CSS that works in every modern browser.",
    category: "CSS Generators",
    icon: "Shapes",
    accent: ["#dda500", "#f59e0b"],
    keywords: ["clip path", "css", "shape", "polygon", "circle", "triangle", "mask"],
    intro: [
      "Clip-Path Generator turns CSS masking into a visual task. Start with a triangle, hexagon, star, arrow, or one of the other presets, then drag individual points to sculpt the exact silhouette you need.",
      "The preview includes a sample image and gradient so you can judge the cut-out against real content. Copy the finished clip-path declaration, plus a ready-to-paste rule with sensible prefixes.",
    ],
    features: [
      "Polygon, circle, ellipse, and inset modes with editable values",
      "Draggable polygon points and a live coordinate list",
      "Shape presets for badges, cards, arrows, and decorative sections",
      "Preview over an image or gradient, with CSS and Tailwind output",
    ],
    faqs: [
      {
        q: "Which clip-path functions are supported?",
        a: "Polygon, circle, ellipse, and inset. Polygon mode gives you draggable points; the other modes expose the matching radius, size, and position controls.",
      },
      {
        q: "Can I use the result with an image?",
        a: "Yes. Apply the generated clip-path to any img, div, or background element. The preview uses an image and gradient so you can check how much content is clipped.",
      },
      {
        q: "Does clip-path work in all browsers?",
        a: "clip-path is supported in all current evergreen browsers. Very old browsers may need a fallback background or an SVG mask.",
      },
    ],
  },
  {
    slug: "blob-generator",
    name: "Blob Generator",
    tagline: "Generate organic blob shapes with smooth SVG curves and copy-ready code.",
    description:
      "Create unique organic shapes with controllable complexity, randomness, and gradient fills, then export clean SVG or CSS.",
    category: "CSS Generators",
    icon: "Waves",
    accent: ["#1688c7", "#38bdf8"],
    keywords: ["blob", "svg", "organic", "shape", "generator", "background"],
    intro: [
      "Blob Generator creates smooth, organic shapes using seeded randomness and Catmull-Rom curves. Increase the point count for a wilder silhouette, reduce it for a softer pebble, and lock a seed when you find a form you like.",
      "Use blobs as hero decorations, avatar masks, section dividers, or abstract backgrounds. Download the SVG for design tools or copy the inline markup straight into your component.",
    ],
    features: [
      "Seeded random generation so you can reproduce a favorite shape",
      "Adjustable complexity, randomness, and smoothness",
      "Solid, gradient, or outline fills with transparent export",
      "Copy SVG, download SVG/PNG, or reset to a fresh blob",
    ],
    faqs: [
      {
        q: "Is the blob a real SVG?",
        a: "Yes. The preview is rendered from an SVG path generated with cubic Bezier segments, so it scales crisply at any size.",
      },
      {
        q: "Can I use a blob as a CSS mask?",
        a: "You can use the exported SVG as a mask-image, or export a PNG with transparency and use it as a mask or background layer.",
      },
      {
        q: "What does the seed do?",
        a: "The seed drives the random numbers behind the shape. Keep the same seed and settings to reproduce the exact blob later.",
      },
    ],
  },
  {
    slug: "glassmorphism-generator",
    name: "Glassmorphism Generator",
    tagline: "Design frosted-glass UI effects with blur, tint, borders, and shadows.",
    description:
      "Craft glass cards and panels with adjustable blur, saturation, transparency, border, and shadow — then copy the CSS.",
    category: "CSS Generators",
    icon: "Layers",
    accent: ["#7667d8", "#a78bfa"],
    keywords: ["glassmorphism", "glass", "blur", "backdrop filter", "ui", "css"],
    intro: [
      "Glassmorphism works when transparency, blur, and lighting all agree. This generator puts those values in one place, with a colorful backdrop so you can see exactly how the glass behaves over real content.",
      "Tune the blur and saturation, set a translucent tint, add a hairline border and inner highlight, then copy the full CSS. Use the presets as a starting point for dashboards, pricing cards, or navigation bars.",
    ],
    features: [
      "Backdrop blur, saturation, brightness, and opacity controls",
      "Custom tint color, border width, radius, and soft shadow",
      "Curated gradient backdrops or your own uploaded image",
      "Copy CSS and Tailwind classes in one click",
    ],
    faqs: [
      {
        q: "What makes an effect look like glass?",
        a: "A translucent background, a backdrop blur, a subtle light border, and a soft shadow. The combination lets the content behind the panel show through without hurting legibility.",
      },
      {
        q: "Can I use this over an image?",
        a: "Yes. Upload a background image or use one of the gradient presets. The glass panel previews over whichever backdrop you choose.",
      },
      {
        q: "Does backdrop-filter work everywhere?",
        a: "It is supported in current Chrome, Edge, Safari, and Firefox. Provide a solid fallback background for browsers or reduced-transparency settings.",
      },
    ],
  },
  {
    slug: "neumorphism-generator",
    name: "Neumorphism Generator",
    tagline: "Craft soft, depth-rich UI with light-direction shadows and live preview.",
    description:
      "Generate neumorphic surfaces with matched light and dark shadows, adjustable distance, blur, and intensity.",
    category: "CSS Generators",
    icon: "CircleDot",
    accent: ["#475569", "#64748b"],
    keywords: ["neumorphism", "soft ui", "shadow", "css", "generator"],
    intro: [
      "Neumorphism fakes physical depth by pairing a light shadow with a dark one against the same surface color. This editor keeps those values balanced while you adjust distance, blur, and intensity.",
      "Switch between raised, flat, pressed, and concave styles, then copy the CSS for buttons, toggles, cards, or entire panels. Choose a base color that matches your product, or start from a preset.",
    ],
    features: [
      "Raised, pressed, flat, and concave surface styles",
      "Linked or independent light and dark shadow controls",
      "Base color, distance, blur, intensity, and corner radius",
      "Copy CSS and Tailwind box-shadow values",
    ],
    faqs: [
      {
        q: "What is neumorphism?",
        a: "A soft UI style where elements appear extruded from or pressed into the background using two shadows: one light and one dark.",
      },
      {
        q: "Why does my neumorphic UI look muddy?",
        a: "Low contrast is the usual cause. Keep the background mid-tone, use restrained blur, and make sure text and icons have enough contrast on their own.",
      },
      {
        q: "Can I use this for buttons?",
        a: "Yes. The pressed style is designed for active button states, while the raised style works for the resting state.",
      },
    ],
  },
  {
    slug: "box-shadow-generator",
    name: "Box Shadow Generator",
    tagline: "Craft soft, deep, or colorful shadows with live preview and copy-ready CSS.",
    description:
      "Stack up to five shadow layers, tune offsets, blur, spread, and color, then copy clean CSS or Tailwind output.",
    category: "CSS Generators",
    icon: "Layers3",
    accent: ["#087f9c", "#06b6d4"],
    keywords: ["box shadow", "css", "shadow", "elevation", "tailwind", "generator"],
    intro: [
      "Good shadows are rarely a single value. This generator lets you stack up to five layers so you can combine a tight contact shadow with a wide ambient glow.",
      "Adjust each layer's horizontal and vertical offset, blur, spread, color, opacity, and inset flag. Choose from elevation and glow presets, then copy CSS or a Tailwind arbitrary value.",
    ],
    features: [
      "Up to five independently controlled shadow layers",
      "Offset, blur, spread, color, opacity, and inset controls",
      "Custom preview surface size, radius, and background",
      "Copy CSS, Tailwind arbitrary value, or reset everything",
    ],
    faqs: [
      {
        q: "How many shadow layers should I use?",
        a: "Two or three layers usually look most natural: a small contact shadow, a mid-range shadow for form, and a wide soft shadow for lift. More than that is usually unnecessary.",
      },
      {
        q: "What does spread do?",
        a: "Spread grows or shrinks the shadow before it is blurred. Positive spread creates a bolder edge; negative spread tightens the shadow inward.",
      },
      {
        q: "Can I generate inset shadows?",
        a: "Yes. Each layer has an inset toggle, so you can mix inner and outer shadows in one declaration.",
      },
    ],
  },
  {
    slug: "text-effects-generator",
    name: "Text Effects Generator",
    tagline: "Style fonts and preview gradient type, strokes, and layered shadows.",
    description:
      "Add gradient fills, outlines, and shadow layers to headline text, with instant preview and exportable CSS.",
    category: "CSS Generators",
    icon: "Type",
    accent: ["#14853a", "#22c55e"],
    keywords: ["text effects", "gradient text", "text stroke", "css", "typography", "shadow"],
    intro: [
      "Text Effects Generator is a playground for display type. Choose a font, set the size and tracking, then layer a gradient or solid fill, a crisp outline, and one or more shadows.",
      "The preview uses real CSS, so what you see is exactly what the code will produce. Copy the declaration block and drop it onto a heading, hero, or logo treatment.",
    ],
    features: [
      "Gradient or solid text fills with adjustable angle",
      "Stroke width and color, plus multiple shadow layers",
      "Font family, weight, size, spacing, and line-height controls",
      "Copy CSS, Tailwind classes, or download a PNG preview",
    ],
    faqs: [
      {
        q: "How do I create gradient text?",
        a: "Use background-image with your gradient, then set background-clip: text and color: transparent. The generator writes all three properties for you.",
      },
      {
        q: "Can I add an outline to text?",
        a: "Yes. The text stroke controls use -webkit-text-stroke, which works in all current browsers. Keep the stroke thin for small type.",
      },
      {
        q: "Will the effect work with any font?",
        a: "Yes, though display faces with thick strokes show gradient fills best. Very thin fonts can lose detail under a stroke.",
      },
    ],
  },
  {
    slug: "border-radius-generator",
    name: "Border Radius Generator",
    tagline: "Generate custom-rounded corners easily with linked or independent controls.",
    description:
      "Tune each corner of a box independently, preview organic squircle shapes, and copy the exact CSS.",
    category: "CSS Generators",
    icon: "Scan",
    accent: ["#cf5138", "#e85d2a"],
    keywords: ["border radius", "rounded", "corners", "squircle", "css", "generator"],
    intro: [
      "Border Radius Generator makes asymmetric rounding easy. Link all four corners for a standard radius, or unlock them to create leaf, petal, and sculpted card shapes.",
      "Set values in pixels or percentages, change the preview size and color, and copy the CSS. Presets cover pills, leaves, and soft squircles for quick exploration.",
    ],
    features: [
      "Four independent corner values with a link toggle",
      "Pixel or percentage units and a live shape preview",
      "Presets for pills, leaves, petals, and squircles",
      "Copy CSS, Tailwind classes, or randomize the shape",
    ],
    faqs: [
      {
        q: "What is the difference between px and % radius?",
        a: "Pixels produce a fixed curve regardless of element size. Percentages scale with the box, which is useful for pills and fully rounded shapes.",
      },
      {
        q: "Can corners have different radii?",
        a: "Yes. Unlink the controls and set each corner separately. The generator writes the standard four-value border-radius shorthand.",
      },
      {
        q: "How do I make a pill shape?",
        a: "Set the radius to 9999px, or use 50% on a square. The pill preset does this for you.",
      },
    ],
  },
  {
    slug: "css-flexbox-grid-playground",
    name: "CSS Flexbox & Grid Visual Playground",
    tagline: "Design Flexbox and CSS Grid layouts visually with per-item spans, responsive presets, and instant CSS + Tailwind export.",
    description:
      "Interactive CSS Grid and Flexbox layout builder with live item selection, column/row span and flex-grow controls, Bento/Holy Grail/Navbar presets, and copyable standard CSS & Tailwind code.",
    category: "CSS Generators",
    icon: "LayoutGrid",
    badge: "New",
    accent: ["#ea580c", "#f97316"],
    keywords: [
      "css grid generator",
      "flexbox playground",
      "tailwind grid builder",
      "bento grid generator",
      "css layout generator",
    ],
    intro: [
      "CSS Flexbox & Grid Visual Playground lets you prototype modern page layouts interactively—switching smoothly between CSS Grid and Flexbox while watching every box update live.",
      "Click any item to adjust its column span, row span, or flex-grow weight, start from Bento Grid, Card Grid, Holy Grail, or Navbar presets, and copy production-ready Standard CSS or Tailwind CSS markup in one click.",
    ],
    features: [
      "Switchable CSS Grid and Flexbox engines with live interactive stage",
      "Click-to-select items (up to 12) with per-item col-span, row-span, label & flex-grow controls",
      "Ready-made presets: Bento Grid, Card Grid, Holy Grail, and Navbar Flex",
      "Dual export tabs generating both Standard CSS and Tailwind utility classes",
    ],
    faqs: [
      {
        q: "Can I export Tailwind CSS classes in addition to vanilla CSS?",
        a: "Yes. Toggle between Standard CSS and Tailwind CSS tabs below the preview canvas to copy whichever format your project uses.",
      },
      {
        q: "How do I make an item span multiple columns or rows?",
        a: "In CSS Grid mode, click any box in the preview stage and adjust its Column Span and Row Span sliders in the right-hand panel.",
      },
    ],
  },
  {
    slug: "css-animation-bezier-studio",
    name: "CSS Keyframe Animation & Cubic-Bezier Studio",
    tagline: "Craft smooth CSS @keyframes and interactive cubic-bezier easing curves with live playback and instant CSS export.",
    description:
      "Visual CSS animation playground with interactive cubic-bezier plot, Float/Bounce/Pulse/Slide/Flip/Shake motion presets, duration/delay/loop controls, and copyable @keyframes CSS.",
    category: "CSS Generators",
    icon: "Activity",
    badge: "New",
    accent: ["#ea580c", "#f59e0b"],
    keywords: [
      "css animation generator",
      "cubic bezier generator",
      "css keyframes builder",
      "easing curve editor",
    ],
    intro: [
      "CSS Keyframe Animation & Cubic-Bezier Studio combines a live motion preview stage with a real-time SVG cubic-bezier curve plot so you can feel timing functions before pasting them into production.",
      "Pick from 6 motion presets (Float, Bounce, Pulse, Slide Up, 3D Flip, Shake), tune easing control points or choose Smooth/Snappy/Spring presets, and copy clean `@keyframes` CSS immediately.",
    ],
    features: [
      "Interactive SVG cubic-bezier curve plot with live control-point sliders",
      "6 ready-made motion presets plus Smooth, Snappy, Spring, and Linear easing presets",
      "Duration, delay, and iteration (Infinite / Once / 3×) controls with Replay button",
      "Copyable production-ready @keyframes and animation shorthand CSS",
    ],
    faqs: [
      {
        q: "Can cubic-bezier y1/y2 values go above 1 or below 0?",
        a: "Yes. Overshooting 0–1 (like the Spring preset) creates natural elastic overshoot and bounce curves in modern browsers.",
      },
      {
        q: "Are the generated keyframes hardware-accelerated?",
        a: "Yes. Every preset animates GPU-composited `transform` and `opacity` properties for smooth 60fps playback.",
      },
    ],
  },
  {
    slug: "fluid-typography-clamp-generator",
    name: "Fluid Typography (clamp()) & Type Scale Generator",
    tagline: "Generate exact CSS clamp() type scales that glide smoothly from mobile to desktop without media queries.",
    description:
      "Calculate modular fluid typography scales (H1–H4, Body, Small) with exact CSS clamp() formulas, simulated viewport scrubbing, and copyable CSS custom properties or Tailwind config.",
    category: "CSS Generators",
    icon: "ALargeSmall",
    badge: "New",
    accent: ["#ea580c", "#e11d48"],
    keywords: [
      "css clamp generator",
      "fluid typography calculator",
      "responsive type scale",
      "tailwind fluid font size",
    ],
    intro: [
      "Fluid Typography (clamp()) & Type Scale Generator eliminates jerky media-query font jumps by computing exact linear interpolation `clamp(min, preferred, max)` tokens across your entire typographic hierarchy.",
      "Configure mobile and desktop viewport bounds, base font sizes, and modular scale ratios—scrub the simulated viewport slider to test every breakpoint, and copy ready-to-use CSS variables or Tailwind theme config.",
    ],
    features: [
      "Full 6-step modular hierarchy: Display H1, H2, H3, H4, Body, and Caption",
      "Simulated screen width slider (320px–1600px) showing live pixel sizing",
      "Exact rem + vw clamp() math honoring custom root font size",
      "Dual export tabs for CSS Custom Properties and Tailwind config",
    ],
    faqs: [
      {
        q: "Why does clamp() combine rem and vw in the middle value?",
        a: "Combining a rem intercept with a vw slope ensures text scales smoothly with screen width while still respecting user browser zoom and accessibility font preferences.",
      },
      {
        q: "Do modern browsers support CSS clamp()?",
        a: "Yes. CSS `clamp()` has universal support across Chrome, Edge, Safari, and Firefox on desktop and mobile.",
      },
    ],
  },
  {
    slug: "css-filter-blend-studio",
    name: "CSS Filter, Backdrop & Blend Mode Studio",
    tagline: "Tune blur, brightness, contrast, saturate, hue-rotate, and mix-blend-mode visually with curated presets and CSS export.",
    description:
      "Real-time CSS filter and mix-blend-mode playground featuring 9 live filter sliders, 10 blend modes, optional custom photo testing, curated presets, and one-click CSS copy.",
    category: "CSS Generators",
    icon: "Sliders",
    badge: "New",
    accent: ["#ea580c", "#7c3aed"],
    keywords: [
      "css filter generator",
      "mix blend mode playground",
      "css image filter studio",
      "duotone css generator",
    ],
    intro: [
      "CSS Filter, Backdrop & Blend Mode Studio lets you experiment with GPU-accelerated CSS `filter` chains and `mix-blend-mode` effects in real time—on our built-in color stage or your own uploaded photo.",
      "Start from Vivid, Noir, Warm Vintage, Cyber Glow, Duotone Blend, or Soft Frost presets, fine-tune 9 individual filter sliders, and copy clean single-line CSS immediately.",
    ],
    features: [
      "9 live CSS filter sliders: blur, brightness, contrast, saturate, hue-rotate, sepia, grayscale, invert & opacity",
      "10 CSS mix-blend-mode options with customizable backdrop stage color",
      "6 curated one-click presets plus local custom photo preview upload",
      "Clean, minimal CSS output omitting default unchanged filter values",
    ],
    faqs: [
      {
        q: "Are uploaded test photos sent to a server?",
        a: "No. Test photos are read locally via FileReader Data URLs in your browser and never uploaded.",
      },
      {
        q: "How do I create a CSS duotone effect?",
        a: "Click the Duotone Blend preset (or set Grayscale to 100%, Mix Blend Mode to multiply, and pick any brand color for the stage backdrop).",
      },
    ],
  },
  {
    slug: "tailwind-to-css-converter",
    name: "Tailwind CSS to Vanilla CSS Converter",
    tagline: "Translate Tailwind utility class strings into clean standard CSS declarations with hover, focus, and media-query blocks.",
    description:
      "Paste Tailwind utility classes (including spacing, flex/grid, typography, colors, hover:, focus:, and sm/md/lg: breakpoints) to generate crisp vanilla CSS rules locally.",
    category: "CSS Generators",
    icon: "ArrowRightLeft",
    badge: "New",
    accent: ["#06b6d4", "#2563eb"],
    keywords: [
      "tailwind to css converter",
      "convert tailwind classes to css",
      "tailwind utility translator",
      "css converter",
    ],
    intro: [
      "Tailwind CSS to Vanilla CSS Converter translates Tailwind utility lists—including `className=\"...\"` snippets straight from JSX—into clean, readable standard CSS rules.",
      "It resolves spacing scales, layout utilities, typography, borders, radii, shadows, palette colors, arbitrary `[value]` tokens, and automatically groups `hover:`, `focus:`, and responsive `sm:/md:/lg:/xl:` variants.",
    ],
    features: [
      "Translates flex, grid, spacing, sizing, typography, borders, radii, shadows & colors",
      "Groups hover:, focus:, and responsive sm/md/lg/xl media-query blocks cleanly",
      "Customizable target CSS selector plus 3 starter component snippets",
      "Transparent counter showing translated and any skipped custom tokens",
    ],
    faqs: [
      {
        q: "Can I paste JSX className attributes directly?",
        a: "Yes. The parser automatically strips `className=`, `class=`, quotes, and braces before translating utility tokens.",
      },
      {
        q: "Does it support arbitrary values like bg-[#ea580c] or p-[18px]?",
        a: "Yes. Bracketed arbitrary spacing, sizing, and color tokens are extracted directly into standard CSS properties.",
      },
    ],
  },
  {
    slug: "svg-wave-pattern-generator",
    name: "SVG Wave & Background Pattern Generator",
    tagline: "Design layered SVG section waves, dot grids, crosshatches, and geometric CSS background patterns.",
    description:
      "Create crisp multi-layer SVG section dividers and seamless geometric CSS background patterns with live customization, data-URI CSS copy, and SVG/PNG download.",
    category: "CSS Generators",
    icon: "Sparkles",
    badge: "New",
    accent: ["#ea580c", "#f59e0b"],
    keywords: ["svg wave", "section divider", "svg pattern", "css background pattern", "hero wave", "data uri"],
    intro: [
      "SVG Wave & Background Pattern Generator creates lightweight, resolution-independent section dividers and repeating geometric CSS backgrounds without heavy image assets.",
      "Switch between layered organic SVG Waves (with amplitude, complexity, flip, and gradient fill) and seamless SVG Patterns (dots, grid, diagonal stripes, isometric, waves, and pluses), then copy clean SVG markup, CSS background-image data URIs, or download SVG/PNG.",
    ],
    features: [
      "Dual studio modes: Layered SVG Section Waves and Seamless CSS Background Patterns",
      "Real-time controls for wave layers, complexity, height, opacity, rotation, scale, and gradient colors",
      "One-click Copy SVG, Copy CSS `background-image: url(...)` Data URI, and Download SVG/PNG",
      "Zero external runtime dependencies — pure lightweight inline SVG output",
    ],
    faqs: [
      {
        q: "Can I use the generated pattern directly in CSS without an image file?",
        a: "Yes. Copy the ready-to-paste CSS Data URI snippet (`background-image: url(\"data:image/svg+xml,...\")`) directly into your stylesheet or Tailwind arbitrary value.",
      },
      {
        q: "Are the generated SVG waves responsive across screen sizes?",
        a: "Yes. Every wave includes a clean `viewBox` and `preserveAspectRatio=\"none\"` option so it stretches edge-to-edge smoothly at any viewport width.",
      },
    ],
  },
  {
    slug: "dummy-text-generator",
    name: "Dummy Text Generator",
    tagline: "Generate placeholder lorem ipsum text instantly, as plain text or HTML.",
    description:
      "Create paragraphs, sentences, or an exact word count of placeholder text, then copy it as text, HTML, or a download.",
    category: "Content Tools",
    icon: "AlignLeft",
    accent: ["#9333b8", "#c084fc"],
    keywords: ["lorem ipsum", "dummy text", "placeholder", "filler text", "generator"],
    intro: [
      "Dummy Text Generator produces readable filler copy for layouts, design comps, and content experiments. Choose paragraphs, sentences, or a precise word count.",
      "Options include starting with the classic “Lorem ipsum” opening, wrapping output in paragraph tags, and generating headings or list markup. Copy as plain text or HTML, or download a text file.",
    ],
    features: [
      "Paragraph, sentence, and exact word-count modes",
      "Classic opening, paragraph tags, headings, and list markup",
      "Live word and character counts",
      "Copy as text or HTML, or download a .txt file",
    ],
    faqs: [
      {
        q: "What is lorem ipsum?",
        a: "It is scrambled Latin used as neutral placeholder copy so reviewers focus on layout rather than the words.",
      },
      {
        q: "Can I get HTML markup?",
        a: "Yes. Enable paragraph tags, headings, or list output, then copy the HTML-ready result.",
      },
      {
        q: "Can I generate an exact number of words?",
        a: "Switch to word mode and enter the count. The generator trims the final sentence to match as closely as possible.",
      },
    ],
  },
  {
    slug: "placeholder-image-generator",
    name: "Placeholder Image Generator",
    tagline: "Create exact-size placeholder images with custom colors, text, and fonts.",
    description:
      "Generate placeholder images at any dimensions with custom text, solid or gradient backgrounds, and PNG, JPG, or WebP export.",
    category: "Content Tools",
    icon: "Image",
    accent: ["#0b8278", "#14b8a6"],
    keywords: ["placeholder image", "mockup", "image generator", "dimensions", "png", "jpg"],
    intro: [
      "Placeholder Image Generator creates clean, exact-size images for mockups, wireframes, and design systems. Set the dimensions, background, label, font, and text color.",
      "The preview updates as you type, and the download is rendered on a canvas at full resolution. Use the common size presets for social, cards, or hero banners.",
    ],
    features: [
      "Any width and height, with common size presets",
      "Solid or gradient backgrounds and custom label text",
      "Font family, size, weight, and text color controls",
      "Download PNG, JPG, or WebP with optional transparency",
    ],
    faqs: [
      {
        q: "Can I create a transparent placeholder?",
        a: "Yes. Choose a transparent background and export PNG or WebP. JPG does not support transparency.",
      },
      {
        q: "What sizes are available?",
        a: "Use any dimensions you need, or pick a preset such as 1920×1080, 1200×630, 1080×1080, or 800×600.",
      },
      {
        q: "Does the text scale with the image?",
        a: "The font size is expressed in pixels at full resolution, so the download matches the preview exactly.",
      },
    ],
  },
  {
    slug: "favicon-generator",
    name: "Favicon Generator",
    tagline: "Generate ICO, PNG, SVG favicons and a web manifest from text, emoji, or an image.",
    description:
      "Build a complete favicon pack with live browser-tab previews, typography controls, and one-click ZIP export.",
    category: "Content Tools",
    icon: "AppWindow",
    badge: "New",
    accent: ["#4f46e5", "#6366f1"],
    keywords: ["favicon", "ico", "icon", "manifest", "pwa", "app icon", "emoji"],
    intro: [
      "Favicon Generator produces the full set of icons a modern site needs: a multi-size favicon.ico, PNGs from 16px to 512px, an SVG, an Apple touch icon, and a web manifest.",
      "Start from initials, an emoji, or an uploaded logo. Style the background, shape, typography, and colors while previewing the result inside light and dark browser tabs.",
    ],
    features: [
      "Text, emoji, and image sources with font and offset controls",
      "Square, app-icon, and circle shapes with adjustable radius",
      "Live light and dark browser-tab previews at every standard size",
      "ZIP pack with ICO, PNGs, SVG, manifest, and HTML/Next.js snippets",
    ],
    faqs: [
      {
        q: "Which files are in the ZIP?",
        a: "favicon.ico with 16, 32, and 48px frames, favicon-16x16.png, favicon-32x32.png, apple-touch-icon.png, android-chrome-192x192.png, android-chrome-512x512.png, favicon.svg, and site.webmanifest.",
      },
      {
        q: "Does the ICO contain multiple sizes?",
        a: "Yes. The generated ICO embeds PNG-compressed 16, 32, and 48px frames in a single standards-compliant file.",
      },
      {
        q: "Can I use my own logo?",
        a: "Yes. Switch to image mode and upload a PNG, JPG, WebP, SVG, or HEIC. The image is centered and scaled to fit the icon canvas.",
      },
      {
        q: "How do I add the favicon to my site?",
        a: "Copy the HTML head tags from the tool, or use the Next.js metadata snippet. Both are generated from the file names in the pack.",
      },
    ],
  },
  {
    slug: "social-post-generator",
    name: "Social Post Generator",
    tagline: "Design social media posts, launch graphics, and announcements in seconds.",
    description:
      "Compose platform-ready social images with gradient typography, patterns, uploads, header and footer bars, and PNG, JPG, WebP, or PDF export.",
    category: "Content Tools",
    icon: "Frame",
    badge: "New",
    accent: ["#e11d48", "#fb7185"],
    keywords: ["social post", "instagram", "twitter", "linkedin", "graphic", "design", "og image"],
    intro: [
      "Social Post Generator is a focused canvas editor for launch announcements, quote cards, and product updates. Pick a platform preset and the canvas resizes to the right aspect ratio.",
      "Add multiple text lines with independent fonts, weights, sizes, gradient fills, and alignment. Layer a product image, choose a background gradient or pattern, and brand the result with header and footer bars before exporting at up to 3× resolution.",
    ],
    features: [
      "13 platform presets plus custom pixel dimensions",
      "Multi-line typography with solid or gradient fills and 10 font families",
      "Solid, gradient, image, and patterned backgrounds",
      "Draggable text and image layers with export to PNG, JPG, WebP, or PDF",
    ],
    faqs: [
      {
        q: "Which social sizes are included?",
        a: "Instagram portrait, square, and story; X post and banner; LinkedIn portrait and landscape; Facebook post; YouTube thumbnail; Pinterest pin; OG/blog cover; Full HD slide; plus custom dimensions.",
      },
      {
        q: "Can I move text and images freely?",
        a: "Yes. Drag any text line or the foreground image on the canvas. Offsets are preserved in the exported image at every scale.",
      },
      {
        q: "Can I export a PDF?",
        a: "Yes. PDF export embeds the rendered canvas at your chosen 1×, 2×, or 3× resolution.",
      },
      {
        q: "Are uploaded images private?",
        a: "Entirely. Rendering and export happen in your browser using canvas; nothing is uploaded to a server.",
      },
    ],
  },
  {
    slug: "screenshot-beautifier",
    name: "Screenshot Beautifier",
    tagline: "Upload or paste any screenshot (⌘V / Ctrl+V) and wrap it in macOS or browser frames, vibrant gradients, and smooth shadows.",
    description:
      "Turn plain screenshots into stunning product mockups with macOS & browser window frames, vibrant gradient backgrounds, rotation, smooth drop shadows, and instant PNG/JPG/WebP/PDF export.",
    category: "Content Tools",
    icon: "Monitor",
    badge: "New",
    accent: ["#7c3aed", "#a855f7"],
    keywords: ["screenshot beautifier", "mockup generator", "macos frame", "browser frame", "product hunt", "launch graphic"],
    intro: [
      "Screenshot Beautifier turns raw screen captures into polished, presentation-ready mockups for X/Twitter, LinkedIn, Product Hunt, and documentation. Paste directly from your clipboard with Ctrl+V / ⌘V, drop a file, or tweak the built-in sample UI immediately.",
      "Wrap your capture inside macOS Dark, macOS Light, or Browser chrome, dial in padding, tilt, rounded corners, and studio shadows over curated gradient backdrops, add a headline, and export crisp PNG, JPG, WebP, or PDF up to 3× scale.",
    ],
    features: [
      "Instant clipboard paste (⌘V / Ctrl+V), drag-and-drop, or built-in sample mockup",
      "macOS Dark, macOS Light, Browser URL bar, Glass, and frameless styles",
      "Curated gradient backdrops, subtle dot/grid patterns, tilt, and soft shadows",
      "Copy image directly to clipboard or export PNG, JPG, WebP, and PDF up to 3×",
    ],
    faqs: [
      {
        q: "Can I paste a screenshot straight from my clipboard?",
        a: "Yes. Press Ctrl+V (or ⌘V on Mac) anywhere on the tool page to load a screenshot from your clipboard immediately.",
      },
      {
        q: "What export formats and scales are supported?",
        a: "Export as PNG, JPG, WebP, or PDF at 1×, 2× Retina, or 3× Ultra resolution, or copy the rendered PNG straight to your clipboard.",
      },
      {
        q: "Does my screenshot get uploaded to a server?",
        a: "Never. Your image is composited on an HTML5 canvas locally inside your browser tab.",
      },
    ],
  },
  {
    slug: "fake-whatsapp-chat-generator",
    name: "Fake WhatsApp Chat Generator",
    tagline: "Design realistic iOS and Android WhatsApp chat mockups with dark mode, voice notes, image messages, replies, reactions, and instant HD export.",
    description:
      "Create realistic WhatsApp chat screenshots and mockups with iOS & Android layouts, Dark Mode, voice notes, photo messages, blue ticks, replies, and instant HD export.",
    category: "Content Tools",
    icon: "MessageCircle",
    badge: "New",
    accent: ["#16a34a", "#22c55e"],
    keywords: ["whatsapp mockup", "fake whatsapp chat", "chat generator", "ios chat", "android chat", "dark mode"],
    intro: [
      "Fake WhatsApp Chat Generator lets creators, UI/UX designers, and storytellers build pixel-accurate WhatsApp conversation mockups without staging real devices. Click any bubble on the preview to edit its message, timestamp, delivery ticks, or emoji reaction.",
      "Switch effortlessly between iOS and Android layouts and Light or Dark mode, add date pills, voice notes, reply quotes, or photo attachments, and export a sharp PNG, JPG, WebP, or PDF at up to 3× resolution.",
    ],
    features: [
      "Authentic iOS & Android headers, bubbles, tails, and Light/Dark themes",
      "Click-to-edit incoming, outgoing, and date pill items with delivery tick states",
      "Support for emoji reactions, quoted replies, voice notes, and image messages",
      "Customizable contact name, avatar, status, time, and 1×–3× HD export",
    ],
    faqs: [
      {
        q: "Can I switch between iOS and Android styles?",
        a: "Yes. Open the Phone tab to toggle between iOS and Android layouts as well as Light and Dark chat themes.",
      },
      {
        q: "How do I edit an existing message?",
        a: "Click any message bubble directly inside the live preview or select it in the Messages tab to change its text, time, ticks, reaction, or reply quote.",
      },
      {
        q: "Can I add voice notes or images inside the chat?",
        a: "Yes. Any message can include an optional voice note waveform bar, a reply quote, an emoji reaction, or an uploaded photo.",
      },
    ],
  },
  {
    slug: "fake-twitter-post-generator",
    name: "Fake X (Twitter) Post Generator",
    tagline: "Create realistic X (Twitter) post mockups with verified badges, polls, quoted posts, Community Notes, and instant HD export.",
    description:
      "Create realistic X (Twitter) post mockups with verified badges, Light/Dim/Dark themes, media, polls, quoted posts, and instant PNG/JPG/WebP/PDF export.",
    category: "Content Tools",
    icon: "AtSign",
    badge: "New",
    accent: ["#0284c7", "#38bdf8"],
    keywords: ["twitter post generator", "x post mockup", "fake tweet", "tweet screenshot", "social mockup"],
    intro: [
      "Fake X (Twitter) Post Generator creates crisp, studio-framed X post mockups for landing pages, pitch decks, thumbnails, and social sharing. Edit the author profile, verified badge tier, rich post copy with automatic hashtag and @mention highlighting, and engagement metrics.",
      "Add optional photos, interactive polls, quoted posts, or a Community Note, switch between Light, Dim, and Dark card themes over gradient backdrops, and export up to 3× Retina HD.",
    ],
    features: [
      "Light, Dim, and Dark X themes with automatic #hashtag, @mention, and link coloring",
      "Blue, Gold, Gray, or no verified badge plus custom avatar upload",
      "Optional attached photo, multi-option Poll, Quoted Post, and Community Note",
      "Toggleable views, replies, reposts, likes, and bookmarks with 1×–3× export",
    ],
    faqs: [
      {
        q: "Can I customize the verified badge and theme?",
        a: "Yes. Choose Blue, Gold, Gray, or None in the Author tab, and switch between Light, Dim, and Dark X card themes in Layout.",
      },
      {
        q: "Can I include polls, quoted posts, or Community Notes?",
        a: "Yes. Toggle any of those modules inside the Post tab and customize their text and vote percentages live.",
      },
      {
        q: "What resolution can I export at?",
        a: "Download PNG, JPG, WebP, or PDF at 1× Standard, 2× Retina HD, or 3× Ultra resolution, or copy directly to your clipboard.",
      },
    ],
  },
  {
    slug: "ats-resume-builder",
    name: "ATS-Friendly Resume / CV Builder",
    tagline: "Create a clean, single-column ATS-safe resume with live A4 preview, JSON draft backup, and instant PDF download.",
    description:
      "Build recruiter-ready resumes featuring Summary, Work Experience, Projects, Skills, and Education sections with zero watermarks, JSON save/load drafts, and local jsPDF export.",
    category: "Content Tools",
    icon: "Briefcase",
    badge: "New",
    accent: ["#4f46e5", "#2563eb"],
    keywords: [
      "ats resume builder free",
      "cv maker pdf no watermark",
      "developer resume template",
      "single column ats cv",
    ],
    intro: [
      "ATS-Friendly Resume / CV Builder focuses on what actually gets interviews: crisp single-column hierarchy, scannable bullet points, and machine-readable PDF text that Applicant Tracking Systems parse cleanly.",
      "Edit experience, projects, skills, and education with live A4 preview, back up your draft as JSON anytime, and export a watermark-free PDF straight from your browser.",
    ],
    features: [
      "Clean single-column ATS-safe typography and structured section headers",
      "Dynamic Work Experience and Education lists with live A4 preview",
      "Save & Load JSON draft backups so you can iterate anytime without an account",
      "Instant multi-page watermark-free PDF export via jsPDF",
    ],
    faqs: [
      {
        q: "Why is a single-column layout better for ATS systems?",
        a: "Many automated resume parsers scramble multi-column tables and graphic sidebars. A clean single-column text flow ensures every job title, date, and skill is extracted accurately.",
      },
      {
        q: "Is my resume stored on a server?",
        a: "No. Everything runs locally in your browser, and you can export a local JSON backup file to resume editing later.",
      },
    ],
  },
  {
    slug: "github-readme-builder",
    name: "GitHub Profile README Builder",
    tagline: "Design a standout GitHub profile README with shields.io tech badges, stats cards, live preview, and .md export.",
    description:
      "Visual GitHub profile README generator with bio highlights, clickable tech stack shields.io badges, optional GitHub Stats & Top Languages widgets, and instant README.md download.",
    category: "Content Tools",
    icon: "BookOpen",
    badge: "New",
    accent: ["#4f46e5", "#7c3aed"],
    keywords: [
      "github profile readme generator",
      "github readme badges",
      "developer profile markdown",
      "shields io badge builder",
    ],
    intro: [
      "GitHub Profile README Builder helps developers craft a polished profile landing page in under two minutes without memorizing HTML alignment tags or shields.io badge URLs.",
      "Toggle your tech stack skills, fill in current projects and contact links, optionally include live GitHub Stats & Top Languages cards, and copy or download your ready-to-commit README.md.",
    ],
    features: [
      "Clickable tech stack selector generating authentic shields.io for-the-badge links",
      "Optional GitHub Stats & Top Languages card embeds tied to your username",
      "Switch between Visual Preview and Raw README.md tabs instantly",
      "One-click Copy Markdown or Download README.md file",
    ],
    faqs: [
      {
        q: "Where do I put the generated README.md on GitHub?",
        a: "Create a public repository with the exact same name as your GitHub username (e.g. `username/username`) and place this `README.md` at the root.",
      },
      {
        q: "Can I customize the badges after downloading?",
        a: "Yes. The output is clean standard GitHub-Flavored Markdown that you can tweak freely in any editor.",
      },
    ],
  },
  {
    slug: "device-mockup-generator",
    name: "Device Mockup Generator",
    tagline: "Frame screenshots inside sleek Phone, Laptop, Tablet, and Browser mockups with instant PNG export.",
    description:
      "Turn raw app screenshots into polished marketing visuals using iPhone, MacBook, iPad, and Browser frames with custom backgrounds, shadows, and 2x PNG export.",
    category: "Content Tools",
    icon: "Smartphone",
    badge: "New",
    accent: ["#ea580c", "#fb923c"],
    keywords: ["device mockup", "iphone mockup", "macbook mockup", "browser frame", "screenshot frame", "product hunt"],
    intro: [
      "Device Mockup Generator turns plain product screenshots into crisp, launch-ready mockups for landing pages, App Store decks, and social announcements in seconds.",
      "Choose between Phone, Laptop, Tablet, and Browser frames, pick a curated gradient or solid backdrop, tune frame padding, corner radius, shadow, and subtle 3D tilt, and export a crisp 2x PNG right in your browser.",
    ],
    features: [
      "4 vector-crisp device frames: Phone, Laptop, Tablet, and Desktop Browser",
      "Curated gradient & solid backdrops, optional headline caption, and shadow controls",
      "Upload any screenshot (PNG/JPG/WebP) or customize the built-in interactive app demo",
      "High-resolution 2x PNG download rendered 100% locally via HTML5 Canvas",
    ],
    faqs: [
      {
        q: "Does the exported mockup have any watermark?",
        a: "Never. Every PNG downloads completely clean and watermark-free at high resolution.",
      },
      {
        q: "Are my product screenshots uploaded anywhere?",
        a: "No. Everything is composited directly on a local HTML5 Canvas in your browser tab.",
      },
    ],
  },
  {
    slug: "markdown-table-generator",
    name: "Markdown Table Generator & CSV Importer",
    tagline: "Build, edit, align, and convert Markdown, HTML, CSV, and ASCII tables visually.",
    description:
      "Visual spreadsheet-style editor for GitHub-Flavored Markdown tables with column alignment, CSV/TSV paste import, sorting, and instant HTML/CSV/ASCII export.",
    category: "Content Tools",
    icon: "Grid3X3",
    badge: "New",
    accent: ["#0f766e", "#14b8a6"],
    keywords: ["markdown table", "gfm table", "csv to markdown", "html table", "ascii table", "table generator"],
    intro: [
      "Markdown Table Generator removes the tedious pipe-and-hyphen formatting required when writing README docs, PR descriptions, and technical specifications.",
      "Edit cells like a spreadsheet, set per-column left/center/right alignment, paste raw CSV/TSV or existing Markdown tables, and copy clean GitHub-Flavored Markdown, HTML, CSV, or ASCII box output instantly.",
    ],
    features: [
      "Interactive grid editor with instant Add/Remove rows & columns and row swapping",
      "Per-column Left, Center, and Right alignment controls with pretty-padded pipes",
      "One-click Import from CSV/TSV or existing Markdown tables",
      "Export cleanly to Markdown (GFM), HTML <table>, CSV, or ASCII grid",
    ],
    faqs: [
      {
        q: "Can I paste spreadsheet data from Excel or Google Sheets?",
        a: "Yes. Copy cells from Excel or Sheets and paste into the Import dialog—both tab-separated (TSV) and comma-separated (CSV) rows parse automatically.",
      },
      {
        q: "Does it escape pipe characters inside cells?",
        a: "Yes. Literal pipe characters inside cell values are escaped cleanly so your GitHub or Notion Markdown table never breaks.",
      },
    ],
  },
  {
    slug: "image-compressor",
    name: "Image Compressor",
    tagline: "Compress images without losing quality — fast and free.",
    description:
      "Shrink JPG, PNG, WebP, AVIF, and HEIC images in your browser with quality control, live size comparisons, and bulk ZIP export.",
    category: "Image Tools",
    icon: "Gauge",
    accent: ["#258a43", "#16a34a"],
    keywords: ["compress image", "optimize", "jpg", "png", "webp", "reduce size", "bulk"],
    intro: [
      "Image Compressor reduces file size without sending your photos anywhere. Drop in one image or a whole batch, choose a quality level, and compare the before and after size instantly.",
      "Each file can be downloaded individually or as a ZIP. The compressor uses the browser's own encoders, so you can target WebP or JPG and cap the maximum dimensions before export.",
    ],
    features: [
      "Batch upload with a 15 MB per-file limit",
      "Quality slider plus optional maximum-width downscaling",
      "Before and after size, savings percentage, and preview",
      "Download files individually or all at once as a ZIP",
    ],
    faqs: [
      {
        q: "Which formats can I compress?",
        a: "JPG, PNG, WebP, AVIF, and HEIC where the browser can decode them. Output can stay in the same format or switch to WebP or JPG.",
      },
      {
        q: "Will compression reduce quality?",
        a: "Lossy formats trade a small amount of detail for a large size reduction. Start around 80% quality; the preview and size comparison help you find a balance.",
      },
      {
        q: "Are my images uploaded?",
        a: "No. Everything runs locally in your browser using canvas and blob URLs. Closing the tab clears the working files.",
      },
    ],
  },
  {
    slug: "image-resizer",
    name: "Image Resizer",
    tagline: "Resize images online with precise dimensions and format control.",
    description:
      "Resize any image by exact pixels or percentage, keep the aspect ratio locked, and export as PNG, JPG, or WebP.",
    category: "Image Tools",
    icon: "Scaling",
    accent: ["#f05262", "#fb7185"],
    keywords: ["resize image", "dimensions", "aspect ratio", "scale", "png", "jpg", "webp"],
    intro: [
      "Image Resizer gives you exact control over output dimensions. Enter a width or height with the aspect ratio locked, or switch to percentage scaling for a quick reduction.",
      "Choose the output format and quality, preview the result, and download a clean file. Common presets cover social, web, and HD sizes.",
    ],
    features: [
      "Pixel and percentage resizing with aspect-ratio lock",
      "Width and height presets for common use cases",
      "Format and quality controls for PNG, JPG, and WebP",
      "Original and output dimension summary with instant download",
    ],
    faqs: [
      {
        q: "Will resizing distort my image?",
        a: "Only if you unlock the aspect ratio and change one dimension disproportionately. Keep the lock on for proportional scaling.",
      },
      {
        q: "What formats can I export?",
        a: "PNG, JPG, and WebP. JPG is smallest for photos; PNG preserves transparency; WebP balances both.",
      },
      {
        q: "Can I make an image larger?",
        a: "Yes, but upscaling cannot invent detail. For best results, start from the largest source you have.",
      },
    ],
  },
  {
    slug: "image-cropper",
    name: "Image Cropper",
    tagline: "Crop images online with exact width, height, and position control.",
    description:
      "Crop with a draggable selection, aspect-ratio presets, precise numeric fields, and a full-resolution download.",
    category: "Image Tools",
    icon: "Crop",
    accent: ["#0b897b", "#14b8a6"],
    keywords: ["crop image", "aspect ratio", "square", "16:9", "trim"],
    intro: [
      "Image Cropper combines a direct-manipulation selection box with numeric precision. Drag the crop area, resize it from the corner, or type exact coordinates.",
      "Lock to a square, 4:3, 16:9, 3:2, or 9:16, and the selection maintains that ratio while you move it. The exported crop is rendered at the source image's full resolution.",
    ],
    features: [
      "Draggable crop selection with a corner resize handle",
      "Free, square, 4:3, 16:9, 3:2, and 9:16 aspect presets",
      "Exact x, y, width, and height fields in source pixels",
      "PNG, JPG, and WebP export at full resolution",
    ],
    faqs: [
      {
        q: "Does cropping reduce image quality?",
        a: "No pixels are resampled when the output matches the crop size. The selected region is copied at source resolution.",
      },
      {
        q: "How do I crop a perfect square?",
        a: "Choose the 1:1 preset and drag the selection. The ratio stays locked while you move or resize it.",
      },
      {
        q: "Can I crop by exact pixels?",
        a: "Yes. Enter the x, y, width, and height values in the numeric fields; the selection updates immediately.",
      },
    ],
  },
  {
    slug: "image-format-converter",
    name: "Image Format Converter",
    tagline: "Convert images between PNG, JPG, and WebP formats online.",
    description:
      "Convert images to PNG, JPG, or WebP with quality control, transparency handling, and batch ZIP export.",
    category: "Image Tools",
    icon: "ArrowLeftRight",
    accent: ["#2563eb", "#3b82f6"],
    keywords: ["convert image", "png to jpg", "webp", "format converter", "batch"],
    intro: [
      "Image Format Converter moves images between PNG, JPG, and WebP without a server round trip. Upload one or many files, choose the target format, and set the quality for lossy outputs.",
      "Transparency is handled explicitly: PNG and WebP can keep it, while JPG is flattened onto a background color you choose. Download files individually or as a single ZIP.",
    ],
    features: [
      "PNG, JPG, and WebP conversion in both directions",
      "Quality control for JPG and WebP outputs",
      "Background color picker for flattening transparency",
      "Batch conversion with ZIP download",
    ],
    faqs: [
      {
        q: "Which format should I choose?",
        a: "WebP is the best all-round choice for the web. PNG is best for graphics that need transparency or lossless edges. JPG is widely compatible and small for photos.",
      },
      {
        q: "What happens to transparent areas in a JPG?",
        a: "They are filled with the background color you select, white by default, because JPG does not support transparency.",
      },
      {
        q: "Can I convert several images at once?",
        a: "Yes. Upload a batch, convert them together, then download each file or the whole set as a ZIP.",
      },
    ],
  },
  {
    slug: "image-rotator-and-flipper",
    name: "Image Rotator & Flipper",
    tagline: "Rotate or flip your images instantly online.",
    description:
      "Rotate images by 90° or any custom angle and mirror them horizontally or vertically, then export in your preferred format.",
    category: "Image Tools",
    icon: "RotateCw",
    accent: ["#6558d9", "#818cf8"],
    keywords: ["rotate image", "flip image", "mirror", "angle", "straighten"],
    intro: [
      "Image Rotator & Flipper handles both quick corrections and creative turns. Use the quarter-turn buttons for a fast 90°, or set any angle for a straightened photo or a deliberate tilt.",
      "Flip the image horizontally or vertically, preview the result on a checkerboard, and download as PNG, JPG, or WebP. The canvas automatically expands so no corners are cut off.",
    ],
    features: [
      "90°, 180°, and 270° rotation plus a custom angle slider",
      "Horizontal and vertical flip toggles",
      "Automatic canvas bounds so rotated corners stay visible",
      "PNG, JPG, and WebP export with transparent support",
    ],
    faqs: [
      {
        q: "Does rotation crop my image?",
        a: "No. The output canvas grows to fit the rotated image, so all four corners remain visible.",
      },
      {
        q: "Can I combine rotation and flipping?",
        a: "Yes. Set any rotation angle and enable either flip independently; the preview shows the combined result.",
      },
      {
        q: "Will the background stay transparent?",
        a: "For PNG and WebP, yes. Areas outside the rotated image remain transparent. JPG fills them with white.",
      },
    ],
  },
  {
    slug: "image-filters",
    name: "Image Filters",
    tagline: "Apply creative filters and adjust image colors instantly.",
    description:
      "Apply cinematic presets and fine-tune brightness, contrast, saturation, hue, blur, and more in real time.",
    category: "Image Tools",
    icon: "SlidersHorizontal",
    accent: ["#c8377e", "#ec4899"],
    keywords: ["image filters", "photo editor", "brightness", "contrast", "saturation", "presets"],
    intro: [
      "Image Filters is a lightweight photo editor that runs entirely in the browser. Start with a preset like Vintage, Noir, or Warm, then fine-tune each color control until the image feels right.",
      "Brightness, contrast, saturation, hue, blur, grayscale, sepia, invert, and opacity are all adjustable. Hold the compare button to check the original before downloading.",
    ],
    features: [
      "Nine one-click looks plus full manual controls",
      "Live CSS-filter preview with before/after compare",
      "Reset individual values or the whole image",
      "Download as PNG, JPG, or WebP at full resolution",
    ],
    faqs: [
      {
        q: "Are the filters destructive?",
        a: "No. Filters are applied when you export; the original upload stays untouched in memory. Reset any time.",
      },
      {
        q: "Can I stack multiple adjustments?",
        a: "Yes. Every slider is applied together in one filter chain, and presets can be modified afterward.",
      },
      {
        q: "Which format should I export?",
        a: "PNG for lossless output, JPG for photos, or WebP for a smaller web-ready file.",
      },
    ],
  },
  {
    slug: "image-color-extractor",
    name: "Image Color Extractor",
    tagline: "Extract color palettes from any image instantly.",
    description:
      "Pull a dominant palette from any image, inspect HEX, RGB, and HSL values, and copy or export the colors.",
    category: "Image Tools",
    icon: "Palette",
    accent: ["#d97706", "#f59e0b"],
    keywords: ["color extractor", "palette", "dominant colors", "hex", "image colors"],
    intro: [
      "Image Color Extractor finds the colors that define an image. It samples the pixels and groups similar tones, returning a palette you can use for a brand system, moodboard, or UI theme.",
      "Choose how many colors to extract, then copy a single value or export the whole palette as CSS, JSON, or a PNG swatch strip.",
    ],
    features: [
      "Dominant palette extraction from 3 to 12 colors",
      "HEX, RGB, and HSL values for every swatch",
      "Copy individual colors or the full palette",
      "Export palette as CSS, JSON, or PNG",
    ],
    faqs: [
      {
        q: "How are the colors chosen?",
        a: "The tool samples the image on a canvas, quantizes similar colors, and ranks clusters by frequency, with light weighting so near-identical tones do not dominate.",
      },
      {
        q: "Can I extract colors from a transparent PNG?",
        a: "Yes. Fully transparent pixels are ignored, so the palette reflects the visible artwork.",
      },
      {
        q: "Can I use the palette commercially?",
        a: "Color values themselves are not copyrightable, but check the rights of the source image before reusing its identity in a brand.",
      },
    ],
  },
  {
    slug: "image-color-picker",
    name: "Image Color Picker",
    tagline: "Pick any color from an image with pixel-level accuracy.",
    description:
      "Inspect individual pixels with a magnifier loupe, then copy HEX, RGB, or HSL values from any image.",
    category: "Image Tools",
    icon: "Pipette",
    accent: ["#7c3aed", "#8b5cf6"],
    keywords: ["color picker", "eyedropper", "pixel", "hex", "rgb", "image"],
    intro: [
      "Image Color Picker is an eyedropper for images. Upload a screenshot, photo, or design export and move the cursor over the canvas to inspect the exact pixel under the loupe.",
      "Click to lock a color, then copy it as HEX, RGB, or HSL. A short history keeps the last few picks so you can compare nearby tones.",
    ],
    features: [
      "Hover inspection with a magnified pixel loupe",
      "HEX, RGB, and HSL readouts with one-click copy",
      "Recent color history and click-to-lock selection",
      "Load a new image at any time without losing the UI state",
    ],
    faqs: [
      {
        q: "Can I pick a color from a compressed image?",
        a: "Yes, though JPEG compression can shift colors slightly. For exact brand values, use a lossless PNG.",
      },
      {
        q: "Why does the picked color differ from what I see?",
        a: "The screen may apply color profiles or display scaling. The value returned is the actual pixel in the image file.",
      },
      {
        q: "Does the image get uploaded?",
        a: "No. The image is read locally in your browser and never sent anywhere.",
      },
    ],
  },
  {
    slug: "image-censor",
    name: "Image Censor",
    tagline: "Censor any part of an image using blur, pixelate, or black box effects.",
    description:
      "Draw censor regions over sensitive areas and apply blur, pixelation, or solid blocks before exporting.",
    category: "Image Tools",
    icon: "EyeOff",
    accent: ["#dc3545", "#ef4444"],
    keywords: ["censor image", "blur", "pixelate", "redact", "privacy", "black box"],
    intro: [
      "Image Censor makes it easy to hide faces, names, and account details before sharing a screenshot. Draw one or more regions directly on the image, then choose how each one is masked.",
      "Blur softens detail, pixelate breaks it into blocks, and solid mode covers it completely. Adjust the strength, undo mistakes, and download the censored result at full resolution.",
    ],
    features: [
      "Draw multiple censor regions with drag-to-select",
      "Blur, pixelate, black, and white mask styles",
      "Adjustable blur radius or pixel block size",
      "Undo, clear, and full-resolution export",
    ],
    faqs: [
      {
        q: "Is blur enough to hide text?",
        a: "Heavy blur is usually safe, but pixelation and solid blocks are more reliable for sensitive text. Use a solid block for anything confidential.",
      },
      {
        q: "Can I censor multiple areas?",
        a: "Yes. Draw as many regions as you need; each uses the current effect and strength when rendered.",
      },
      {
        q: "Does censoring change the original?",
        a: "No. The original file stays untouched; only the downloaded copy is rendered with the masks applied.",
      },
    ],
  },
  {
    slug: "image-whitespace-remover",
    name: "Image Whitespace Remover",
    tagline: "Remove unwanted transparent margins from images instantly.",
    description:
      "Automatically trim transparent or solid-color borders, add controlled padding, and export a tightly cropped image.",
    category: "Image Tools",
    icon: "ScanLine",
    accent: ["#148a9d", "#06b6d4"],
    keywords: ["trim image", "whitespace", "crop transparent", "padding", "auto crop"],
    intro: [
      "Image Whitespace Remover detects the empty border around your artwork and trims it away. It works with transparent PNGs and with images that have a solid background color.",
      "Set a tolerance for near-white or near-transparent pixels, add padding back around the artwork, and export the cleaned result. A before/after overlay makes the trim easy to verify.",
    ],
    features: [
      "Automatic transparent and solid-color border detection",
      "Tolerance and padding controls",
      "Before/after preview with the detected bounds",
      "PNG, JPG, and WebP export at full resolution",
    ],
    faqs: [
      {
        q: "How does the trim detection work?",
        a: "The tool scans the edges of the image until it finds pixels that differ from the corner background beyond your tolerance. Those bounds become the crop.",
      },
      {
        q: "Can I trim a white background from a photo?",
        a: "It works best when the background is a flat color. Busy photo backgrounds may need a manual crop instead.",
      },
      {
        q: "Can I keep some breathing room?",
        a: "Yes. Add padding in pixels to put a consistent margin back around the trimmed content.",
      },
    ],
  },
  {
    slug: "svg-viewer-optimizer",
    name: "SVG Viewer, Recolor & PNG Converter",
    tagline: "Preview SVGs on a zoomable checkerboard, clean & minify markup, recolor fills/strokes, and export 1×–4× PNG or WebP.",
    description:
      "Paste SVG markup or drop .svg files to inspect vector graphics live, strip comments and metadata for smaller files, override fill/stroke colors, and export retina 1×–4× PNG, WebP, or Data URIs.",
    category: "Image Tools",
    icon: "PenTool",
    badge: "New",
    accent: ["#0284c7", "#2563eb"],
    keywords: [
      "svg viewer online",
      "svg to png converter",
      "svg optimizer minifier",
      "recolor svg online",
      "svg data uri",
    ],
    intro: [
      "SVG Viewer, Recolor & PNG Converter gives designers and front-end developers an instant local sandbox for inspecting, cleaning, and converting vector icons and illustrations.",
      "Zoom smoothly across a transparent checkerboard stage, override fill or stroke hex colors without manually editing every path, minify markup with live byte-savings stats, and export crisp 1×–4× PNG, WebP, optimized SVG, or Data URI strings.",
    ],
    features: [
      "Live zoomable transparent checkerboard preview (25%–250%) with .svg drag-and-drop",
      "Lightweight SVG minifier stripping comments, XML headers, and editor metadata with % savings",
      "One-click fill and stroke color override controls",
      "Export optimized .SVG, 1×–4× HD PNG/WebP, or copyable SVG Data URI",
    ],
    faqs: [
      {
        q: "How sharp are the exported PNG images?",
        a: "Choose 1×, 2×, 3×, or 4× scale to rasterize your SVG vector directly at crisp retina resolution up to 4096px.",
      },
      {
        q: "Is pasted SVG markup sanitized before previewing?",
        a: "Yes. Any embedded script tags or inline event handlers are stripped before rendering on the preview canvas.",
      },
    ],
  },
  {
    slug: "image-exif-stripper",
    name: "Image EXIF Metadata Viewer & Stripper",
    tagline: "Inspect embedded camera & GPS metadata inside photos and export a 100% metadata-free clean image locally.",
    description:
      "Read JPEG EXIF tags (camera make, model, software, timestamps, and GPS presence) locally in your browser and strip all EXIF, GPS, and XMP metadata cleanly before sharing.",
    category: "Image Tools",
    icon: "ShieldOff",
    badge: "New",
    accent: ["#0284c7", "#059669"],
    keywords: [
      "remove exif data online",
      "strip gps from photo",
      "exif metadata viewer",
      "photo privacy cleaner",
    ],
    intro: [
      "Image EXIF Metadata Viewer & Stripper inspects binary JPEG APP1 EXIF headers right inside your browser to show embedded camera details, editing software, timestamps, and GPS location blocks.",
      "Click Strip EXIF & Download to re-encode your photo cleanly onto an HTML5 Canvas as JPG, PNG, or WebP—removing 100% of hidden EXIF, GPS, and XMP metadata with zero cloud uploads.",
    ],
    features: [
      "Local binary JPEG EXIF & GPS IFD detector with instant privacy alert banner",
      "Displays dimensions, MIME type, camera make/model, software, and timestamps",
      "One-click metadata strip via clean Canvas re-encoding in JPG, PNG, or WebP",
      "Configurable export quality with original vs clean file size comparison",
    ],
    faqs: [
      {
        q: "Does stripping EXIF remove GPS coordinates completely?",
        a: "Yes. Re-encoding image pixels through HTML5 Canvas outputs a brand-new image file with zero EXIF, GPS, IPTC, or XMP metadata blocks.",
      },
      {
        q: "Are my personal photos uploaded to inspect metadata?",
        a: "Never. Both EXIF parsing and clean re-encoding run 100% locally in your browser.",
      },
    ],
  },
  {
    slug: "image-compare-slider",
    name: "Before & After Image Compare Slider",
    tagline: "Compare two images side-by-side with an interactive draggable split slider and export PNG.",
    description:
      "Inspect before/after edits, design revisions, or compression quality with horizontal, vertical, and opacity modes, zoom controls, and PNG snapshot export.",
    category: "Image Tools",
    icon: "Columns2",
    badge: "New",
    accent: ["#0284c7", "#38bdf8"],
    keywords: ["image compare", "before after slider", "diff image", "split view", "photo comparison", "export png"],
    intro: [
      "Before & After Image Compare Slider lets designers, photographers, and developers visually inspect two image versions side-by-side with a smooth draggable divider.",
      "Switch between horizontal split, vertical split, and opacity fade overlays, zoom in for pixel-level inspection, customize Before/After badges, and export a high-res PNG comparison snapshot locally.",
    ],
    features: [
      "Interactive draggable horizontal split, vertical split, and opacity overlay modes",
      "Built-in demo pair plus drag-and-drop upload for custom Before and After images",
      "Custom badge labels, divider color, and live zoom controls",
      "One-click composite PNG snapshot export rendered 100% locally on HTML5 Canvas",
    ],
    faqs: [
      {
        q: "Are my uploaded images sent to a server?",
        a: "No. Both images are loaded via local browser object URLs and rendered directly on your device.",
      },
      {
        q: "What if the Before and After images have different sizes?",
        a: "Both images scale cleanly to the same comparison frame using object-cover alignment so the split line stays aligned.",
      },
    ],
  },
  {
    slug: "color-blindness-simulator",
    name: "Color Blindness & Accessibility Simulator",
    tagline: "Preview images and UI palettes through Protanopia, Deuteranopia, Tritanopia, and Achromatopsia.",
    description:
      "Test designs, charts, and photos across 8 scientifically grounded color-vision deficiency matrices with split-view preview and local PNG export.",
    category: "Image Tools",
    icon: "Eye",
    badge: "New",
    accent: ["#7c3aed", "#a78bfa"],
    keywords: ["color blindness simulator", "accessibility", "protanopia", "deuteranopia", "tritanopia", "wcag", "cvd"],
    intro: [
      "Color Blindness & Accessibility Simulator helps product designers and frontend engineers verify that charts, status badges, and photography stay legible for everyone.",
      "Upload any UI screenshot or photo (or test with the built-in accessibility test chart), switch across 8 color-vision deficiency filters with optional split-screen comparison, and download the simulated preview.",
    ],
    features: [
      "8 scientifically grounded color-matrix simulations (Protanopia, Deuteranopia, Tritanopia, anomalies, and Achromatopsia)",
      "Interactive split-screen comparison toggle and live severity slider",
      "Built-in multi-hue UI & chart test canvas plus custom image upload",
      "Instant local PNG export with zero server uploads",
    ],
    faqs: [
      {
        q: "Which types of color vision deficiency are most common?",
        a: "Red-green deficiencies (Deuteranomaly, Deuteranopia, Protanomaly, and Protanopia) affect the vast majority of people with color vision deficiency—especially important for red/green error and success indicators.",
      },
      {
        q: "Does this process my designs privately?",
        a: "Yes. Pixel color-matrix transformations run locally on HTML5 Canvas inside your browser tab.",
      },
    ],
  },
  {
    slug: "json-formatter",
    name: "JSON Formatter & Converter",
    tagline: "Validate, beautify, minify JSON, and convert to YAML, CSV, or TypeScript interfaces instantly.",
    description:
      "Format and validate JSON payloads locally with instant error pinpointing, key statistics, and one-click conversion to YAML, CSV, or TypeScript types.",
    category: "Developer Tools",
    icon: "Braces",
    badge: "New",
    accent: ["#2563eb", "#3b82f6"],
    keywords: ["json formatter", "json validator", "json to yaml", "json to csv", "json to typescript", "minify json"],
    intro: [
      "JSON Formatter & Converter parses, validates, beautifies, and transforms JSON payloads right in your browser without sending sensitive API responses to a server.",
      "Switch tabs to view minified JSON, clean YAML, spreadsheet-ready CSV (for arrays of objects), or inferred TypeScript interfaces ready to paste into your codebase.",
    ],
    features: [
      "Instant JSON validation with clear syntax error messages",
      "Beautify (2 or 4 spaces), minify, and sort keys alphabetically",
      "One-click conversion to YAML, CSV, and TypeScript interfaces",
      "Payload statistics: size, key count, and nesting depth",
    ],
    faqs: [
      {
        q: "Is my JSON payload sent anywhere?",
        a: "No. Parsing, formatting, and conversion run 100% locally in your browser tab.",
      },
      {
        q: "When does JSON to CSV work best?",
        a: "CSV conversion works best on arrays of flat objects (like API lists or database exports). Nested values are safely JSON-stringified inside cells.",
      },
    ],
  },
  {
    slug: "code-screenshot-generator",
    name: "Code Screenshot Generator",
    tagline: "Turn code snippets into crisp, syntax-highlighted presentation graphics with gradient frames.",
    description:
      "Style JavaScript, TypeScript, Python, HTML, CSS, SQL, and Bash snippets with themes, window chrome, line numbers, and 1×–3× PNG/JPG/WebP/PDF export.",
    category: "Developer Tools",
    icon: "FileCode2",
    badge: "New",
    accent: ["#ea580c", "#f59e0b"],
    keywords: ["code screenshot", "carbon", "ray.so", "code image", "syntax highlight", "snippet image"],
    intro: [
      "Code Screenshot Generator turns raw source code into shareable, studio-grade images for docs, blogs, X/Twitter threads, and slide decks.",
      "Pick a syntax theme, customize the filename, window style, padding, line numbers, and gradient backdrop, then copy directly to clipboard or export crisp 1×–3× PNG, JPG, WebP, or PDF.",
    ],
    features: [
      "Syntax highlighting for JS/TS, Python, HTML, CSS, JSON, SQL, and Bash",
      "Curated dark & light editor themes with macOS or minimal window chrome",
      "Vibrant gradient backdrops, custom font size, padding, and line numbers",
      "Copy PNG to clipboard or download PNG, JPG, WebP, or PDF up to 3×",
    ],
    faqs: [
      {
        q: "Are my code snippets uploaded to a server?",
        a: "Never. Highlighting and canvas rendering happen completely inside your browser.",
      },
      {
        q: "What resolution should I use for social media?",
        a: "2× Retina HD produces razor-sharp typography on X, LinkedIn, and high-DPI screens.",
      },
    ],
  },
  {
    slug: "jwt-decoder",
    name: "JWT Decoder & Inspector",
    tagline: "Decode JWT headers, payloads, and expiration timestamps locally with zero network requests.",
    description:
      "Inspect JSON Web Tokens safely in your browser. View decoded header and payload claims, human-readable iat/exp timestamps, and expiration status.",
    category: "Developer Tools",
    icon: "KeyRound",
    badge: "New",
    accent: ["#7c3aed", "#a855f7"],
    keywords: ["jwt decoder", "jwt inspector", "json web token", "decode jwt", "auth token"],
    intro: [
      "JWT Decoder & Inspector parses Base64URL-encoded JSON Web Tokens directly in browser memory so you never have to paste production tokens into an online server.",
      "Inspect the algorithm header, formatted payload JSON, signature segment, and automatically translated iat, nbf, and exp dates with a clear active/expired indicator.",
    ],
    features: [
      "100% client-side decoding — tokens never leave your device",
      "Formatted Header, Payload, and Signature breakdown",
      "Automatic Unix timestamp translation for iat, exp, and nbf claims",
      "One-click copy for decoded header or payload JSON",
    ],
    faqs: [
      {
        q: "Does this verify the cryptographic signature?",
        a: "This tool decodes and inspects token claims locally without needing your secret key. Signature verification should always be performed on your backend with your private/public key.",
      },
      {
        q: "Is it safe to paste a real JWT here?",
        a: "Decoding runs purely in client-side JavaScript with zero network calls. Even so, treat live bearer tokens carefully and clear the field when finished.",
      },
    ],
  },
  {
    slug: "diff-checker",
    name: "Text & Code Diff Checker",
    tagline: "Compare two text or code blocks side-by-side or unified with instant line-by-line highlights.",
    description:
      "Spot every added, removed, and unchanged line between two versions of text or source code with Split and Unified views plus copyable patch output.",
    category: "Developer Tools",
    icon: "GitCompare",
    badge: "New",
    accent: ["#059669", "#10b981"],
    keywords: ["diff checker", "text compare", "code diff", "compare files", "unified diff"],
    intro: [
      "Text & Code Diff Checker computes an exact line-by-line diff between two snippets right in your browser. Quickly review config edits, JSON changes, copy revisions, or refactored code.",
      "Toggle between Side-by-Side Split and Unified views, ignore whitespace or case differences, swap inputs, and copy a standard unified diff snippet.",
    ],
    features: [
      "Accurate LCS line-by-line diff engine with added/removed counts",
      "Switchable Split (side-by-side) and Unified diff layouts",
      "Ignore whitespace and case-insensitive comparison toggles",
      "Swap panels, load sample diff, or copy unified patch output",
    ],
    faqs: [
      {
        q: "Can I compare large config or JSON files?",
        a: "Yes. The diff runs locally in memory and highlights every insertion and deletion immediately.",
      },
      {
        q: "What does Unified view do?",
        a: "Unified view merges both versions into a single git-style stream prefixed with + and - markers.",
      },
    ],
  },
  {
    slug: "regex-tester",
    name: "Regex Tester",
    tagline: "Test regular expressions live with highlighted matches, capture groups, and common patterns.",
    description:
      "Build and debug JavaScript regular expressions interactively with flag toggles, live inline match highlighting, capture group tables, and replace preview.",
    category: "Developer Tools",
    icon: "Regex",
    badge: "New",
    accent: ["#d97706", "#f59e0b"],
    keywords: ["regex tester", "regular expression", "regex debugger", "regex replace", "pattern matcher"],
    intro: [
      "Regex Tester evaluates JavaScript regular expressions as you type, highlighting every match inline and listing capture groups with exact character indexes.",
      "Use built-in cheat-sheet presets for emails, URLs, hex colors, dates, and IPv4 addresses, and preview string replacements with $1/$2 backreferences.",
    ],
    features: [
      "Live inline match highlighting with syntax error diagnostics",
      "Interactive flag toggles: g, i, m, s, and u",
      "Detailed match & capture group inspector table",
      "Live Find & Replace preview plus common pattern presets",
    ],
    faqs: [
      {
        q: "Which regex flavor is used?",
        a: "It uses your browser's native ECMAScript (JavaScript) RegExp engine, so behavior matches modern JS and TypeScript apps.",
      },
      {
        q: "Can I test replacement patterns?",
        a: "Yes. Enter a replacement template (including $1, $2, or $&) to preview the transformed text immediately.",
      },
    ],
  },
  {
    slug: "base64-url-hash-encoder",
    name: "Base64, URL & Hash Generator",
    tagline: "Encode UTF-8 Base64, convert files to Data URIs, inspect URL params, and compute SHA & HMAC hashes locally.",
    description:
      "All-in-one browser-native encoder and digest studio: UTF-8 & URL-safe Base64, File-to-Base64 Data URI export, URL query parameter inspector, and Web Crypto SHA-1/256/384/512 + HMAC-SHA256.",
    category: "Developer Tools",
    icon: "Hash",
    badge: "New",
    accent: ["#2563eb", "#0ea5e9"],
    keywords: [
      "base64 encoder",
      "base64 decoder",
      "image to base64",
      "url encoder",
      "query param inspector",
      "sha256 hash generator",
      "hmac sha256",
    ],
    intro: [
      "Base64, URL & Hash Generator combines four daily developer utilities in a single zero-upload workspace. Convert UTF-8 text or URL-safe Base64 strings, turn images and local files into copy-ready Data URIs, CSS url() rules, or HTML tags, and decode query parameters cleanly.",
      "Switch to the Hash tab to generate SHA-1, SHA-256, SHA-384, SHA-512, and keyed HMAC-SHA256 digests using your browser's native Web Crypto API—plus paste an expected hash to verify matches immediately.",
    ],
    features: [
      "UTF-8 safe Base64 and RFC 4648 URL-safe Base64 encode/decode with one-click swap",
      "Drag-and-drop File to Base64 Data URI, raw Base64, <img> tag, and CSS url() output",
      "URL encode/decode (component & full URI) with live query parameter inspector table",
      "Real-time Web Crypto SHA-1, SHA-256, SHA-384, SHA-512, HMAC-SHA256, and hash verification",
    ],
    faqs: [
      {
        q: "Does my text, secret key, or file get uploaded anywhere?",
        a: "Never. All Base64 encoding, file Data URI conversion, URL parsing, and Web Crypto hashing run strictly inside your browser's local memory.",
      },
      {
        q: "Does Base64 encoding support emojis and non-English UTF-8 text?",
        a: "Yes. Input is encoded through TextEncoder UTF-8 byte arrays rather than raw Latin-1 btoa, so Unicode scripts and emojis round-trip cleanly.",
      },
      {
        q: "How do I generate an HMAC-SHA256 webhook signature?",
        a: "Open the SHA & HMAC Hash tab, paste your payload, and enter your secret key in the HMAC-SHA256 Secret Key field to compute the hex signature instantly.",
      },
    ],
  },
  {
    slug: "cron-expression-builder",
    name: "Cron Expression Builder & Explainer",
    tagline: "Build 5-field cron schedules visually, translate them to plain English, and preview the next 10 run dates.",
    description:
      "Interactive Unix crontab editor with synchronized 5-field controls, quick presets, plain-English translation, and calculated Next 10 Run Dates in both local time and UTC.",
    category: "Developer Tools",
    icon: "CalendarClock",
    badge: "New",
    accent: ["#ea580c", "#f97316"],
    keywords: [
      "cron expression builder",
      "crontab guru",
      "cron explainer",
      "cron next run dates",
      "cron schedule generator",
      "unix cron",
    ],
    intro: [
      "Cron Expression Builder & Explainer takes the guesswork out of 5-field Unix crontab strings. Edit the full expression directly or click any field—Minute, Hour, Day of Month, Month, or Day of Week—to toggle exact values, steps, or ranges visually.",
      "Every change updates the plain-English summary and computes the next 10 upcoming run dates in both your local timezone and UTC, so you can verify GitHub Actions, Vercel Cron, and Linux server schedules before deploying.",
    ],
    features: [
      "Synchronized 5-field cron editor supporting *, */n, ranges, lists, and JAN–DEC / SUN–SAT aliases",
      "Instant plain-English schedule explanation with clear syntax validation",
      "Calculated Next 10 Run Dates table showing Local Time, UTC, and relative countdown",
      "One-click presets for common schedules plus Local Time vs UTC evaluation mode",
    ],
    faqs: [
      {
        q: "Which cron format does this tool support?",
        a: "It supports standard 5-field Unix crontab expressions (minute, hour, day of month, month, day of week), including step values (*/5), ranges (1-5), lists (9,18), and named month/weekday aliases.",
      },
      {
        q: "Can I evaluate schedules in UTC instead of my local timezone?",
        a: "Yes. Toggle between Local Time and UTC in the right-hand controls to match cloud schedulers such as GitHub Actions, AWS EventBridge, or Vercel Cron.",
      },
      {
        q: "How are Day of Month and Day of Week combined?",
        a: "Following standard Vixie cron rules, when both Day of Month and Day of Week are restricted (neither is *), a run triggers when either condition matches.",
      },
    ],
  },
  {
    slug: "unix-timestamp-converter",
    name: "Unix Timestamp & Timezone Converter",
    tagline: "Convert Unix epochs to human dates and compare timestamps across 8 global timezones in real time.",
    description:
      "Live ticking Unix epoch clock with pause/resume, auto-detected seconds/milliseconds conversion, Date-to-Epoch picker, relative time, and a multi-timezone world table (UTC, PKT, IST, GMT, CET, EST, PST, JST).",
    category: "Developer Tools",
    icon: "Clock",
    badge: "New",
    accent: ["#0d9488", "#14b8a6"],
    keywords: [
      "unix timestamp converter",
      "epoch converter",
      "timestamp to date",
      "date to unix epoch",
      "timezone converter",
      "pkt utc converter",
    ],
    intro: [
      "Unix Timestamp & Timezone Converter gives you a live ticking Epoch clock alongside fast bidirectional conversion between Unix timestamps (10-digit seconds or 13-digit milliseconds) and human-readable dates.",
      "Inspect any timestamp across 8 major world timezones—UTC, PKT, IST, GMT, CET, EST, PST, and JST—complete with automatic UTC offsets, relative time deltas, and one-click +/- time shifts.",
    ],
    features: [
      "Live ticking Unix seconds & milliseconds clock with Pause/Resume and one-click copy",
      "Auto-detection of seconds vs milliseconds with manual unit override",
      "Bidirectional Date & Time picker supporting both Local and UTC input modes",
      "8-zone world timezone table (UTC, PKT, IST, GMT, CET, EST, PST, JST) with quick time-shift buttons",
    ],
    faqs: [
      {
        q: "How does Auto mode tell seconds apart from milliseconds?",
        a: "Timestamps with magnitude 100 billion or higher (12+ digits) are treated as milliseconds; smaller values are treated as Unix seconds. You can also force Seconds or Milliseconds in the settings.",
      },
      {
        q: "Does the world timezone table account for Daylight Saving Time?",
        a: "Yes. All timezone rows are formatted with the browser's native Intl.DateTimeFormat IANA timezone database, so DST offsets update automatically for the selected date.",
      },
    ],
  },
  {
    slug: "curl-to-code-converter",
    name: "cURL to Fetch / Axios / Python Converter",
    tagline: "Paste any cURL command and turn it into clean JavaScript fetch, Axios, Python requests, or Go net/http code.",
    description:
      "Parse real cURL commands with headers, JSON bodies, Basic Auth, cookies, and query parameters into ready-to-paste Fetch, Axios, Python requests, and Go net/http snippets.",
    category: "Developer Tools",
    icon: "Webhook",
    badge: "New",
    accent: ["#7c3aed", "#6366f1"],
    keywords: [
      "curl to fetch",
      "curl to axios",
      "curl to python requests",
      "curl to go",
      "curl converter",
      "api code generator",
    ],
    intro: [
      "cURL to Fetch / Axios / Python Converter parses real terminal and browser DevTools “Copy as cURL” commands directly in your browser and outputs idiomatic HTTP client snippets.",
      "It recognizes HTTP methods (-X), headers (-H), raw/JSON/URL-encoded payloads (-d, --data-raw, --data-urlencode), Basic Auth (-u), cookies (-b), and query strings—letting you switch between JavaScript fetch, Axios, Python requests, and Go net/http with a single click.",
    ],
    features: [
      "Shell-aware cURL tokenizer supporting multi-line backslashes, single/double quotes, and $'...' escaping",
      "Live code generation for JavaScript fetch, Axios, Python requests, and Go net/http",
      "Automatic JSON payload detection, Basic Auth mapping, and query parameter extraction",
      "Starter API templates, request summary stats, and one-click copy or file download",
    ],
    faqs: [
      {
        q: "Can I paste “Copy as cURL” output directly from Chrome or Firefox DevTools?",
        a: "Yes. Multi-line commands with trailing backslashes, quoted headers, cookies, and --data-raw JSON payloads are parsed directly in your browser.",
      },
      {
        q: "Are my API keys or Authorization headers sent to a server?",
        a: "No. Parsing and code generation happen 100% client-side in JavaScript, so tokens and secrets never leave your device.",
      },
    ],
  },
  {
    slug: "markdown-live-editor",
    name: "Markdown Live Editor & HTML/PDF Exporter",
    tagline: "Write GitHub-Flavored Markdown with a split live preview, formatting toolbar, and one-click HTML, .md, and PDF export.",
    description:
      "Split-pane GFM Markdown editor featuring quick formatting buttons, tables, checklists, fenced code blocks, word & reading-time stats, standalone HTML download, and print-to-PDF export.",
    category: "Developer Tools",
    icon: "FileText",
    badge: "New",
    accent: ["#2563eb", "#4f46e5"],
    keywords: [
      "markdown live editor",
      "markdown to html",
      "markdown to pdf",
      "gfm markdown preview",
      "readme editor online",
    ],
    intro: [
      "Markdown Live Editor & HTML/PDF Exporter gives you a distraction-free GitHub-Flavored Markdown workspace with live synchronized preview and a quick formatting toolbar for headings, tables, code fences, links, and task checklists.",
      "Switch between Split, Editor, Preview, and Raw HTML modes, monitor word count and reading time, and export clean .md files, styled standalone .html pages, or print-ready PDFs.",
    ],
    features: [
      "Live split GFM preview supporting headings, tables, checklists, blockquotes, and fenced code blocks",
      "One-click formatting toolbar for H1–H3, Bold, Italic, Code, Checklist, Table, and Links",
      "Live word count, character count, line count, and reading-time diagnostics",
      "Copy HTML, download .md or standalone .html, and one-click Print / Save as PDF",
    ],
    faqs: [
      {
        q: "Does the Markdown preview safely sanitize raw HTML?",
        a: "Yes. Raw HTML tags are escaped before Markdown rendering so untrusted snippets cannot execute scripts in your browser.",
      },
      {
        q: "How do I save my Markdown document as a PDF?",
        a: "Click Print / PDF to open a clean print-styled document view and choose Save as PDF in your browser's print dialog.",
      },
    ],
  },
  {
    slug: "mermaid-diagram-studio",
    name: "Mermaid Diagram & Flowchart Studio",
    tagline: "Design flowcharts, sequence diagrams, ERDs, state machines, and architecture graphs with live SVG & 2× PNG export.",
    description:
      "Interactive Mermaid.js diagram studio with live code-to-diagram rendering, curated templates, Light/Dark/Neutral themes, zoom controls, and crisp vector SVG + 2× PNG downloads.",
    category: "Developer Tools",
    icon: "Workflow",
    badge: "New",
    accent: ["#7c3aed", "#2563eb"],
    keywords: [
      "mermaid live editor",
      "mermaid diagram generator",
      "flowchart maker online",
      "sequence diagram editor",
      "erd diagram tool",
    ],
    intro: [
      "Mermaid Diagram & Flowchart Studio turns plain-text Mermaid definitions into crisp vector diagrams right inside your browser—ideal for READMEs, technical specs, and architecture reviews.",
      "Start from 5 curated templates (Flowchart, Sequence Diagram, ERD, State Machine, System Architecture), switch between Light, Dark, and Neutral themes, zoom in smoothly, and export clean SVG or high-DPI 2× PNG assets.",
    ],
    features: [
      "Live Mermaid.js vector renderer with inline syntax error diagnostics",
      "5 ready-to-edit templates: Flowchart, Sequence Diagram, ERD, State Machine & Architecture",
      "Light, Dark, and Neutral diagram themes with 50%–200% canvas zoom",
      "Crisp vector .SVG download and retina 2× .PNG raster export",
    ],
    faqs: [
      {
        q: "Which Mermaid diagram types are supported?",
        a: "Flowcharts, sequence diagrams, entity-relationship diagrams (ERDs), state diagrams, class diagrams, and subgraphs all render natively via Mermaid.js.",
      },
      {
        q: "Can I embed exported diagrams directly in GitHub READMEs or slides?",
        a: "Yes. Download crisp SVG for documentation and wikis, or export a 2× PNG with solid Light/Dark canvas backing for slide decks.",
      },
    ],
  },
  {
    slug: "csv-viewer-converter",
    name: "CSV Viewer, Cleaner & JSON/SQL Converter",
    tagline: "Inspect, search, sort, clean, and deduplicate CSV/TSV files—then export to JSON, SQL INSERT statements, or clean CSV.",
    description:
      "Drop or paste CSV/TSV data with automatic delimiter detection, interactive sortable & searchable table view, one-click whitespace trimming & deduplication, and instant JSON / SQL / CSV exports.",
    category: "Developer Tools",
    icon: "Table2",
    badge: "New",
    accent: ["#059669", "#0d9488"],
    keywords: [
      "csv viewer online",
      "csv to json converter",
      "csv to sql insert",
      "csv cleaner deduplicate",
      "tsv viewer",
    ],
    intro: [
      "CSV Viewer, Cleaner & JSON/SQL Converter makes inspecting messy spreadsheets and API exports effortless without opening heavy desktop software.",
      "Auto-detect comma, tab, semicolon, or pipe delimiters, search and sort columns interactively, clean trailing spaces, drop empty or duplicate rows in one click, and export straight to typed JSON, SQL INSERT statements, or cleaned CSV.",
    ],
    features: [
      "RFC-4180 CSV/TSV parser with auto-detected comma, tab, semicolon, and pipe delimiters",
      "Searchable and click-to-sort interactive table preview",
      "One-click cleanup toggles: Trim Whitespace, Remove Empty Rows, and Deduplicate Rows",
      "Instant Copy & Download for JSON arrays, SQL INSERT statements, and cleaned CSV",
    ],
    faqs: [
      {
        q: "Does the parser handle quoted cells containing commas?",
        a: "Yes. Standard RFC-4180 quoting (including commas inside double quotes and escaped \"\" quotes) is parsed accurately.",
      },
      {
        q: "Can I customize the SQL table name for INSERT exports?",
        a: "Yes. Set any SQL table name in the right-hand controls and every generated INSERT INTO statement updates immediately.",
      },
    ],
  },
  {
    slug: "json-to-schema-generator",
    name: "JSON to Zod / TypeScript / Pydantic Generator",
    tagline: "Turn any JSON API payload into strict Zod schemas, TypeScript interfaces, JSON Schema, or Python Pydantic v2 models.",
    description:
      "Infer strongly typed Zod validators, TypeScript interfaces, JSON Schema (Draft 2020-12), and Python Pydantic v2 BaseModel classes from raw JSON locally in your browser.",
    category: "Developer Tools",
    icon: "FileJson",
    badge: "New",
    accent: ["#2563eb", "#7c3aed"],
    keywords: [
      "json to zod",
      "json to typescript interface",
      "json to pydantic",
      "json schema generator",
    ],
    intro: [
      "JSON to Zod / TypeScript / Pydantic Generator inspects real API payloads and immediately outputs strongly typed schemas for TypeScript and Python codebases.",
      "It automatically detects emails, URLs, ISO datetimes, integers, nulls, and nested arrays/objects—letting you toggle optional fields, customize the root symbol name, and copy or download ready-to-use files.",
    ],
    features: [
      "4 instant targets: Zod Schema, TypeScript Interfaces, JSON Schema (2020-12), and Pydantic v2",
      "Smart string format inference for emails, URLs, and ISO-8601 timestamps",
      "Configurable root name, export keyword, and optional-field toggles",
      "Starter API payloads plus one-click copy or file download (.ts, .json, .py)",
    ],
    faqs: [
      {
        q: "Does the Zod generator also output the inferred TypeScript type?",
        a: "Yes. Every Zod output appends `type RootName = z.infer<typeof rootNameSchema>;` so runtime validation and static types stay synced.",
      },
      {
        q: "Are nested JSON objects converted into separate Pydantic classes?",
        a: "Yes. Nested objects automatically emit clean, named Python BaseModel subclasses above your root model.",
      },
    ],
  },
  {
    slug: "sql-formatter",
    name: "SQL Formatter & Query Beautifier",
    tagline: "Beautify, indent, uppercase/lowercase, or minify PostgreSQL, MySQL, and SQLite queries locally in one click.",
    description:
      "Cleanly format complex SQL SELECT, JOIN, CTE (WITH), GROUP BY, and DDL statements with configurable keyword casing, 2/4-space indentation, single-line minify, and literal protection.",
    category: "Developer Tools",
    icon: "AlignJustify",
    badge: "New",
    accent: ["#0284c7", "#2563eb"],
    keywords: [
      "sql formatter online",
      "sql beautifier",
      "format postgresql query",
      "sql minifier",
    ],
    intro: [
      "SQL Formatter & Query Beautifier transforms dense one-line database queries into crisp, readable SQL with consistent clause breaks and indentation.",
      "Choose UPPERCASE, lowercase, or preserved keyword casing, switch between 2-space and 4-space indents, minify queries for logs, and inspect SELECT/JOIN query stats—while keeping string literals and comments untouched.",
    ],
    features: [
      "Formats SELECT, WITH CTEs, JOINs, WHERE, GROUP BY, HAVING, ORDER BY, and DDL statements",
      "UPPERCASE, lowercase, or preserve-case SQL keyword controls",
      "2-space / 4-space indentation plus single-line SQL minifier toggle",
      "Protects quoted string literals and inline SQL comments safely",
    ],
    faqs: [
      {
        q: "Will SQL formatting alter text inside single-quoted string literals?",
        a: "No. String literals and SQL comments are tokenized and protected before formatting, then restored verbatim.",
      },
      {
        q: "Which SQL dialects work best?",
        a: "Standard ANSI SQL, PostgreSQL, MySQL, MariaDB, and SQLite queries all format cleanly.",
      },
    ],
  },
  {
    slug: "mock-json-generator",
    name: "Mock JSON & Fake Dataset Generator",
    tagline: "Design custom schemas visually and generate reproducible fake JSON, CSV, or SQL INSERT datasets in milliseconds.",
    description:
      "Visual mock data generator supporting names, emails, UUIDs, phones, cities, companies, prices, booleans, dates, and status enums—seeded for reproducibility with JSON, CSV, and SQL exports.",
    category: "Developer Tools",
    icon: "FlaskConical",
    badge: "New",
    accent: ["#7c3aed", "#ec4899"],
    keywords: [
      "mock json generator",
      "fake data generator",
      "dummy csv generator",
      "seed sql insert generator",
    ],
    intro: [
      "Mock JSON & Fake Dataset Generator builds realistic test payloads for frontend prototypes, load tests, and database seeding without writing boilerplate scripts.",
      "Add or rename schema fields, pick from 13 built-in generators, scale from 1 to 200 reproducible seeded rows, and export directly as JSON, CSV, or SQL INSERT statements.",
    ],
    features: [
      "Visual field builder with 13 types: ID, UUID v4, Name, Email, Phone, City, Company, Job, Price & more",
      "Deterministic seeded PRNG for reproducible test fixtures plus 1-click New Seed",
      "Generate 1–200 records instantaneously in browser memory",
      "Instant JSON, CSV, and SQL INSERT copy & file download",
    ],
    faqs: [
      {
        q: "Why does the generator use a seed number?",
        a: "A deterministic seed ensures the same schema and seed always reproduce identical test fixtures across teammates and QA runs. Click New Seed anytime for fresh data.",
      },
      {
        q: "Can I seed a database directly from this tool?",
        a: "Yes. Switch to the SQL INSERT tab, enter your table name, and copy or download ready-to-run INSERT statements.",
      },
    ],
  },
  {
    slug: "http-status-headers-inspector",
    name: "HTTP Status Code & Security Headers Inspector",
    tagline: "Audit raw HTTP response headers for an A+–D security score and search every 1xx–5xx HTTP status code.",
    description:
      "Paste raw HTTP response headers to check HSTS, CSP, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, and Permissions-Policy with instant fix snippets—plus a searchable 1xx–5xx status guide.",
    category: "Developer Tools",
    icon: "ShieldCheck",
    badge: "New",
    accent: ["#059669", "#2563eb"],
    keywords: [
      "http security headers checker",
      "http status codes list",
      "csp hsts header audit",
      "rest api status guide",
    ],
    intro: [
      "HTTP Status Code & Security Headers Inspector combines a local HTTP security header grader with a fast, searchable reference for every common 1xx–5xx status code.",
      "Paste output from `curl -I` or browser DevTools to score HSTS, CSP, X-Content-Type-Options, X-Frame-Options, Referrer-Policy, and Permissions-Policy—and copy recommended header fixes in one click.",
    ],
    features: [
      "Instant A+–D security posture grade across 6 core browser security headers",
      "One-click Copy Fix snippets for every missing security header",
      "Searchable & filterable 1xx, 2xx, 3xx, 4xx, and 5xx HTTP status reference",
      "100% local analysis — pasted internal or staging headers never leave your device",
    ],
    faqs: [
      {
        q: "How do I grab raw HTTP headers from my site or API?",
        a: "Run `curl -I https://your-site.com` in your terminal or copy response headers from the Network tab in Chrome/Firefox DevTools, then paste them into the auditor.",
      },
      {
        q: "Does this tool send requests to my server?",
        a: "No. It audits the raw headers you paste strictly inside your browser, making it safe for localhost and private staging environments.",
      },
    ],
  },
  {
    slug: "subnet-cidr-calculator",
    name: "IP / CIDR Subnet Calculator",
    tagline: "Calculate IPv4 network, broadcast, usable host range, binary octets, and split CIDR blocks into equal subnets.",
    description:
      "Fast IPv4 CIDR subnet calculator displaying network/broadcast addresses, subnet & wildcard masks, RFC 1918 scope, 32-bit binary network/host bit map, and a ÷2/÷4/÷8 subnet splitter.",
    category: "Developer Tools",
    icon: "Network",
    badge: "New",
    accent: ["#2563eb", "#0284c7"],
    keywords: [
      "subnet calculator",
      "cidr calculator",
      "ipv4 subnet splitter",
      "wildcard mask calculator",
    ],
    intro: [
      "IP / CIDR Subnet Calculator breaks down any IPv4 address and prefix (`/0` to `/32`) into its exact network address, broadcast address, first/last usable host, subnet mask, wildcard mask, and host count.",
      "Inspect the color-coded 32-bit binary octet map separating network bits from host bits, and divide your CIDR block into 2, 4, or 8 equal child subnets with a copy-ready routing table.",
    ],
    features: [
      "Supports direct IP + prefix slider or pasted CIDR notation (e.g. 10.0.12.5/16)",
      "Color-coded 32-bit binary visualizer distinguishing network vs host bits",
      "Built-in ÷2, ÷4, and ÷8 subnet splitter table with usable host ranges",
      "Detects IP class and RFC 1918 private, loopback, link-local, or public scope",
    ],
    faqs: [
      {
        q: "How many usable hosts are in a /31 or /32 subnet?",
        a: "Following RFC 3021, a /31 point-to-point subnet provides 2 usable host addresses, and a /32 single-host route represents 1 host.",
      },
      {
        q: "Can I paste an IP with slash notation directly?",
        a: "Yes. Typing `172.16.40.10/26` into the IP input automatically parses and evaluates the `/26` prefix.",
      },
    ],
  },
  {
    slug: "config-format-converter",
    name: "YAML ↔ JSON ↔ TOML ↔ .env Converter",
    tagline: "Convert configuration files between .env, JSON, YAML, and TOML—and auto-mask secrets into .env.example.",
    description:
      "Browser-native config translator supporting .env, JSON, YAML, and TOML plus a one-click .env.example generator that automatically masks keys, tokens, passwords, and database URIs.",
    category: "Developer Tools",
    icon: "FileCog",
    badge: "New",
    accent: ["#059669", "#2563eb"],
    keywords: [
      "env to json converter",
      "yaml to json",
      "toml converter online",
      "env example generator",
    ],
    intro: [
      "YAML ↔ JSON ↔ TOML ↔ .env Converter lets you switch configuration formats effortlessly when moving between Docker, Next.js, Kubernetes, Python, and Rust projects.",
      "Use the built-in `.env.example` tab to automatically strip secret values from keys matching `SECRET`, `TOKEN`, `KEY`, `PASS`, or `DATABASE_URL` before committing example configs to Git.",
    ],
    features: [
      "Convert from .env, JSON, YAML, or TOML into any of the other formats",
      "Auto-generates secret-masked `.env.example` templates safe for Git commits",
      "Flattens nested objects into UPPER_SNAKE_CASE environment variables automatically",
      "100% browser-side — credentials and environment secrets never leave your machine",
    ],
    faqs: [
      {
        q: "Which keys get masked in the .env.example tab?",
        a: "Any key containing SECRET, TOKEN, KEY, PASS, PWD, AUTH, DATABASE_URL, URI, or PRIVATE is automatically replaced with a safe `<your_...>` placeholder.",
      },
      {
        q: "Are my pasted .env secrets sent over the network?",
        a: "Never. Parsing, conversion, and masking happen strictly in browser memory.",
      },
    ],
  },
  {
    slug: "chmod-git-helper",
    name: "Linux chmod & Git Recipe Builder",
    tagline: "Calculate Linux chmod octal & symbolic permissions visually and copy safe, battle-tested Git recipes.",
    description:
      "Interactive Owner/Group/Public rwx permission matrix generating exact chmod commands (644, 755, 600) alongside a searchable library of everyday Git undo, squash, stash, and rebase recipes.",
    category: "Developer Tools",
    icon: "Lock",
    badge: "New",
    accent: ["#ea580c", "#111215"],
    keywords: [
      "chmod calculator",
      "linux permissions 755 644",
      "git commands cheat sheet",
      "undo git commit command",
    ],
    intro: [
      "Linux chmod & Git Recipe Builder puts two daily terminal lifesavers in one fast utility: an interactive Read/Write/Execute matrix for Owner, Group, and Public permissions plus a searchable Git command cookbook.",
      "Toggle permissions to see live octal (`755`) and symbolic (`-rwxr-xr-x`) equivalents with optional `-R` recursion, or grab copy-ready Git recipes for soft resets, squashing, stashing, and branch cleanup.",
    ],
    features: [
      "Interactive Owner, Group, and Public Read/Write/Execute matrix with live command bar",
      "One-click presets for 644 files, 755 scripts, 600 SSH keys, 700 private dirs & 400 keys",
      "Searchable Git recipe library covering undo, amend, stash, squash, rebase & cherry-pick",
      "Instant one-click copy on every chmod and Git command",
    ],
    faqs: [
      {
        q: "What permissions should SSH private keys use?",
        a: "SSH clients require strict owner-only access—use the `600` (read/write owner) or `400` (read-only owner) preset.",
      },
      {
        q: "Does `git reset --soft HEAD~1` delete my code changes?",
        a: "No. `--soft` only undoes the commit itself and leaves all your modified files staged and intact.",
      },
    ],
  },
  {
    slug: "jsonpath-tester",
    name: "JSONPath Query Tester",
    tagline: "Query nested JSON payloads live with wildcards [*], slices, recursive descent (..), and filter expressions.",
    description:
      "Interactive browser-based JSONPath evaluator supporting dot notation, array slices, wildcards, recursive descent, and filter predicates like [?(@.rating >= 4.9)] with matched path inspection.",
    category: "Developer Tools",
    icon: "SearchCode",
    badge: "New",
    accent: ["#7c3aed", "#2563eb"],
    keywords: [
      "jsonpath tester online",
      "json query evaluator",
      "jsonpath filter expression",
      "extract json fields",
    ],
    intro: [
      "JSONPath Query Tester evaluates JSONPath expressions in real time against any pasted JSON document—showing both the matched JSON result array and the exact resolved path of every matching node.",
      "Test wildcards (`[*]`), array slices (`[0:2]`), recursive descent (`$..rating`), and comparison filters (`[?(@.category == 'Developer')]`) with built-in one-click query examples.",
    ],
    features: [
      "Live JSONPath engine supporting dot/bracket notation, [*], [start:end], and ..",
      "Filter predicate support (==, !=, >, >=, <, <=) for querying arrays of objects",
      "Displays both matched JSON values and resolved node paths",
      "6 one-click quick query examples plus instant Copy Results",
    ],
    faqs: [
      {
        q: "What syntax do filter predicates use?",
        a: "Wrap conditions in `[?(...)]` referencing the current object with `@`, e.g., `$.tools[?(@.rating >= 4.9)].name`.",
      },
      {
        q: "Is my JSON payload sent to a backend?",
        a: "No. All JSON parsing and JSONPath evaluation happen 100% locally in your browser.",
      },
    ],
  },
  {
    slug: "images-to-pdf",
    name: "Images to PDF",
    tagline: "Combine multiple PNG, JPG, or WebP images into a single clean PDF locally in your browser.",
    description:
      "Upload, reorder, and merge multiple images into one PDF with A4, Letter, or Fit-to-Image page sizes, portrait/landscape layout, and margin controls.",
    category: "PDF Tools",
    icon: "FileImage",
    badge: "New",
    accent: ["#dc2626", "#ef4444"],
    keywords: ["images to pdf", "jpg to pdf", "png to pdf", "combine images pdf", "photo to pdf"],
    intro: [
      "Images to PDF turns receipts, scans, mockups, or photo sets into a clean multi-page PDF without uploading anything to the cloud.",
      "Add multiple files, reorder pages with one click, choose A4, US Letter, or exact image-fit sizing, adjust margins and orientation, and download your finished PDF immediately.",
    ],
    features: [
      "Batch upload PNG, JPG, and WebP images with instant thumbnails",
      "Reorder or remove pages before building the PDF",
      "A4, US Letter, or Fit-to-Image page modes with custom margins",
      "100% browser-based PDF generation — zero server uploads",
    ],
    faqs: [
      {
        q: "Is there a page limit?",
        a: "There is no artificial limit; everything runs in your browser memory, so dozens of typical images convert smoothly.",
      },
      {
        q: "Can I match each PDF page to the image's exact aspect ratio?",
        a: "Yes. Pick the Fit Image page size mode so every page matches its image cleanly with zero empty whitespace.",
      },
    ],
  },
  {
    slug: "pdf-merger-splitter",
    name: "Merge & Split PDF",
    tagline: "Combine multiple PDFs or extract exact page ranges right inside your browser.",
    description:
      "Merge several PDF files in custom order or split and extract specific pages (e.g. 1-3, 5, 8-10) locally using client-side PDF processing.",
    category: "PDF Tools",
    icon: "FileStack",
    badge: "New",
    accent: ["#e11d48", "#f43f5e"],
    keywords: ["merge pdf", "split pdf", "combine pdf", "extract pdf pages", "free pdf merger"],
    intro: [
      "Merge & Split PDF gives you two essential document workflows in one private browser studio. Combine multiple contracts, invoices, or decks in any order, or pull out specific pages into a fresh PDF.",
      "Powered locally by pdf-lib in your browser tab, sensitive documents never leave your computer.",
    ],
    features: [
      "Merge multiple PDFs with instant page counts and custom order",
      "Split & extract custom page ranges like 1-3, 5, 8-12",
      "Option to split every page into individual PDFs inside a ZIP",
      "100% private local processing — no file uploads",
    ],
    faqs: [
      {
        q: "Are my PDFs uploaded to a cloud server?",
        a: "No. Reading, merging, and splitting happen locally inside your browser tab.",
      },
      {
        q: "How do I specify pages when splitting?",
        a: "Enter comma-separated page numbers or ranges such as 1-3, 5, 7-9 to extract only those pages into a new PDF.",
      },
    ],
  },
  {
    slug: "pdf-to-images",
    name: "PDF to Images",
    tagline: "Render PDF pages as crisp PNG, JPG, or WebP images locally and download individually or as ZIP.",
    description:
      "Convert every page of a PDF into high-resolution PNG, JPG, or WebP images directly in your browser with resolution scaling and bulk ZIP export.",
    category: "PDF Tools",
    icon: "FileOutput",
    badge: "New",
    accent: ["#c2410c", "#ea580c"],
    keywords: ["pdf to png", "pdf to jpg", "pdf to images", "extract pdf pages as images", "pdf converter"],
    intro: [
      "PDF to Images uses client-side PDF rendering to turn document pages into sharp PNG, JPG, or WebP images without uploading confidential files.",
      "Choose your render scale (1×, 1.5×, or 2× HD), preview every rendered page right in the grid, and save individual pages or grab the full set in one ZIP archive.",
    ],
    features: [
      "Client-side PDF rendering with instant per-page image previews",
      "Export as PNG, JPG, or WebP with adjustable quality & scale",
      "Download single pages or batch-download all pages as a ZIP",
      "100% private — your PDF stays on your device",
    ],
    faqs: [
      {
        q: "Which output image formats are supported?",
        a: "PNG for lossless text/diagrams, JPG for smaller photo-heavy pages, and WebP for modern web use.",
      },
      {
        q: "How do I get sharper text in exported pages?",
        a: "Increase the render scale to 2× HD before rendering or re-rendering the pages.",
      },
    ],
  },
  {
    slug: "pdf-page-organizer",
    name: "PDF Page Organizer (Rotate, Reorder & Delete)",
    tagline: "Visually reorder, rotate 90°/180°/270°, or delete pages from any PDF completely locally in your browser.",
    description:
      "Inspect multi-page PDF thumbnails locally via PDF.js, move pages left or right, rotate individual or all pages, remove unwanted pages, and rebuild a clean PDF with pdf-lib.",
    category: "PDF Tools",
    icon: "Files",
    badge: "New",
    accent: ["#dc2626", "#ea580c"],
    keywords: [
      "organize pdf pages",
      "rotate pdf online",
      "reorder pdf pages",
      "delete pdf pages",
      "local pdf organizer",
    ],
    intro: [
      "PDF Page Organizer renders local thumbnail previews of your PDF pages so you can rearrange slides, fix upside-down scans, or remove blank sheets in seconds.",
      "Move pages left or right, rotate single pages or the entire document in 90° steps, reverse page order, and download a cleanly rebuilt PDF using pdf-lib—without uploading a single byte.",
    ],
    features: [
      "Local page thumbnail previews rendered via PDF.js",
      "Per-page Move Left, Move Right, Rotate +90°, and Delete buttons",
      "Bulk Rotate All ±90°, Reverse Order, and Restore Original controls",
      "100% browser-side PDF reconstruction via pdf-lib with zero uploads",
    ],
    faqs: [
      {
        q: "Does rotating or deleting pages reduce PDF text quality?",
        a: "No. Pages are copied directly at the PDF object level using pdf-lib, preserving crisp vector text, links, and original image resolution.",
      },
      {
        q: "Can I undo deletions before downloading?",
        a: "Yes. Click Restore in the right-hand panel anytime to revert to the original page order and rotation.",
      },
    ],
  },
  {
    slug: "pdf-watermark-page-numbers",
    name: "PDF Watermark & Page Numbers",
    tagline: "Stamp custom diagonal or tiled text watermarks and automatic page numbers across every PDF page locally.",
    description:
      "Add customizable text watermarks (diagonal, centered, or tiled) and automatic page numbers (Page 1 of N, 1 / N, or 1) to PDFs privately in your browser with live Page 1 preview.",
    category: "PDF Tools",
    icon: "Stamp",
    badge: "New",
    accent: ["#dc2626", "#f59e0b"],
    keywords: [
      "pdf watermark online",
      "add page numbers to pdf",
      "stamp confidential pdf",
      "local pdf watermark",
    ],
    intro: [
      "PDF Watermark & Page Numbers lets you brand drafts, mark confidential contracts, and paginate multi-page reports directly in your browser.",
      "Preview your watermark angle, opacity, font size, color, and page number placement live over Page 1, then stamp every page cleanly with pdf-lib.",
    ],
    features: [
      "Diagonal, Centered, and Tiled text watermarks with size, opacity, angle & color controls",
      "Automatic page numbering in “Page 1 of N”, “1 / N”, or plain numeric formats",
      "Bottom-Center, Bottom-Right, and Top-Right page number placement",
      "Live Page 1 visual overlay preview and 100% private local PDF export",
    ],
    faqs: [
      {
        q: "Can I add only page numbers without a watermark (or vice versa)?",
        a: "Yes. Both Text Watermark and Page Numbers have independent toggles so you can enable either one or both together.",
      },
      {
        q: "Are my confidential PDFs uploaded to any server?",
        a: "Never. Both the Page 1 preview and final PDF stamping happen entirely in browser memory.",
      },
    ],
  },
  {
    slug: "pdf-metadata-cleaner",
    name: "PDF Metadata Editor & Privacy Cleaner",
    tagline: "Inspect, edit, or wipe hidden PDF Title, Author, Subject, Creator, and Producer metadata locally.",
    description:
      "View embedded PDF document properties locally via pdf-lib, edit metadata fields cleanly, or wipe all hidden author/software tags in one click before sharing PDFs.",
    category: "PDF Tools",
    icon: "FileLock2",
    badge: "New",
    accent: ["#dc2626", "#7c3aed"],
    keywords: [
      "pdf metadata editor",
      "remove pdf author metadata",
      "clean pdf properties online",
      "pdf privacy tool",
    ],
    intro: [
      "PDF Metadata Editor & Privacy Cleaner reveals hidden document properties—including Author, Creator app, PDF Producer, Subject, and Keywords—embedded inside your PDF files.",
      "Update fields cleanly for publishing or click Wipe All Metadata to strip personal and software fingerprints locally with pdf-lib while keeping every page visually untouched.",
    ],
    features: [
      "Reads Title, Author, Subject, Keywords, Creator, and Producer fields locally",
      "One-click Wipe All Metadata button for privacy-clean document sharing",
      "Edit and save custom PDF properties without re-rendering pages or fonts",
      "100% browser-side processing via pdf-lib — zero cloud uploads",
    ],
    faqs: [
      {
        q: "Does wiping metadata change how my PDF pages look?",
        a: "Not at all. Only the PDF Info dictionary properties are updated; page graphics, text layers, and links remain identical.",
      },
      {
        q: "Is my PDF uploaded anywhere to strip metadata?",
        a: "Never. All parsing and saving happens inside your browser's local memory.",
      },
    ],
  },
  {
    slug: "pdf-text-extractor",
    name: "PDF to Text & Word Counter Extractor",
    tagline: "Extract clean selectable text page-by-page from any PDF locally, search matches, and download .txt or .md.",
    description:
      "Browser-native PDF text extractor powered by PDF.js with page-level filtering, live text search hit counter, word & reading-time stats, and instant .txt/.md export.",
    category: "PDF Tools",
    icon: "FileSearch",
    badge: "New",
    accent: ["#dc2626", "#2563eb"],
    keywords: [
      "pdf to text online",
      "extract text from pdf",
      "pdf word counter",
      "local pdf text extractor",
    ],
    intro: [
      "PDF to Text & Word Counter Extractor pulls clean plain text out of multi-page PDF documents right inside your browser—ideal for quoting reports, counting words, or feeding specs into editors.",
      "Filter by individual page or combine the entire document with optional page headers, search keywords with live hit counts, and copy or download as `.txt` or `.md` with zero server uploads.",
    ],
    features: [
      "Extracts text page-by-page locally via PDF.js (up to 100 pages)",
      "Filter All Pages or inspect any single page individually",
      "Live keyword search with match counter plus word, character & read-time stats",
      "One-click Copy Text or download as .txt or .md",
    ],
    faqs: [
      {
        q: "Can it extract text from scanned image-only PDFs?",
        a: "It extracts embedded selectable text layers directly from PDFs. Image-only scans require OCR before text can be selected.",
      },
      {
        q: "Are my PDFs uploaded to extract text?",
        a: "Never. Extraction runs strictly locally in your browser using PDF.js.",
      },
    ],
  },
  {
    slug: "qr-code-generator",
    name: "QR Code Generator",
    tagline: "Create custom QR codes for URLs, Wi-Fi, email, or WhatsApp with colors, logos, and PNG/SVG export.",
    description:
      "Generate crisp QR codes for links, Wi-Fi networks, WhatsApp chats, or plain text with custom colors, error correction, optional center logo, and SVG/PNG download.",
    category: "Utility Tools",
    icon: "QrCode",
    badge: "New",
    accent: ["#0d9488", "#14b8a6"],
    keywords: ["qr code generator", "wifi qr code", "svg qr code", "whatsapp qr code", "free qr maker"],
    intro: [
      "QR Code Generator builds crisp, scannable QR codes for websites, Wi-Fi credentials, WhatsApp links, email drafts, or text snippets — with zero tracking redirects and zero expiration.",
      "Customize foreground and background colors, pick error-correction strength, upload a center logo mark, and export high-resolution PNG or infinite-scale vector SVG.",
    ],
    features: [
      "Dedicated modes for URL/Text, Wi-Fi login, Email, and WhatsApp",
      "Custom foreground/background colors, quiet-zone margin, and error correction",
      "Optional center brand logo overlay with safe background padding",
      "Direct static QR codes — never expire, PNG & SVG export + Copy Image",
    ],
    faqs: [
      {
        q: "Do these QR codes ever expire?",
        a: "Never. The data is encoded directly into the QR matrix with no tracking redirect server.",
      },
      {
        q: "Which error correction level should I pick if I add a center logo?",
        a: "Use H (High, 30%) so cameras can still scan the QR code reliably even with a logo in the center.",
      },
    ],
  },
  {
    slug: "color-contrast-palette",
    name: "Contrast & Tailwind Palette",
    tagline: "Check WCAG AA/AAA color contrast ratios and generate full 50–950 Tailwind color shade scales.",
    description:
      "Test text/background WCAG contrast ratios live and generate balanced 50–950 Tailwind CSS & CSS-variable color palettes from any single hex code.",
    category: "Utility Tools",
    icon: "Contrast",
    badge: "New",
    accent: ["#4f46e5", "#6366f1"],
    keywords: ["wcag contrast checker", "color contrast", "tailwind palette generator", "50 950 shades", "accessibility"],
    intro: [
      "Contrast & Tailwind Palette pairs two everyday design-system checks in one workspace: verify WCAG 2.1 AA and AAA legibility ratios for normal and large text, and turn any brand hex into a complete 50–950 shade scale.",
      "Click any shade to copy its hex value, or copy the full Tailwind config object and CSS custom properties in one click.",
    ],
    features: [
      "Live WCAG 2.1 contrast ratio calculation with AA/AAA pass & fail badges",
      "One-click color swap and live UI button/card contrast preview",
      "Automatic 50–950 Tailwind shade scale generator from any base hex",
      "Copy-ready CSS custom properties and Tailwind theme snippets",
    ],
    faqs: [
      {
        q: "What contrast ratio is required for WCAG AA?",
        a: "At least 4.5:1 for normal body text and 3:1 for large text (18pt+ or 14pt+ bold) and UI components.",
      },
      {
        q: "How are the 50–950 shades generated?",
        a: "The tool computes perceptual lightness tints toward white (50–400) and shades toward deep neutral (600–950) anchored around your chosen 500 base hex.",
      },
    ],
  },
  {
    slug: "word-counter-case-converter",
    name: "Word Counter & Case Converter",
    tagline: "Count words, characters, and reading time — and convert text to camelCase, snake_case, slugs, and more.",
    description:
      "Analyze text statistics (words, characters, sentences, reading time, top keywords) and transform case styles or clean up duplicate lines in one click.",
    category: "Utility Tools",
    icon: "CaseSensitive",
    badge: "New",
    accent: ["#0284c7", "#38bdf8"],
    keywords: ["word counter", "character counter", "case converter", "camelcase", "snake case", "slug generator"],
    intro: [
      "Word Counter & Case Converter combines live copy analytics with fast developer & writer text transformations. Track word count, characters with/without spaces, sentences, paragraphs, and estimated reading time.",
      "Instantly convert text into UPPERCASE, lowercase, Title Case, Sentence case, camelCase, PascalCase, snake_case, kebab-case, or URL slugs, and strip extra whitespace or duplicate lines.",
    ],
    features: [
      "Live counts for words, characters, sentences, paragraphs, and reading time",
      "One-click transforms: Title, Sentence, UPPER, lower, camel, Pascal, snake, kebab",
      "Cleanup actions: trim extra spaces, remove blank lines, deduplicate lines",
      "Top recurring keywords summary for SEO & editing",
    ],
    faqs: [
      {
        q: "How is reading time estimated?",
        a: "Reading time is estimated at 200 words per minute, and speaking time at 130 words per minute.",
      },
      {
        q: "Can I convert variable names between camelCase and snake_case?",
        a: "Yes. The smart tokenizer splits spaces, hyphens, underscores, and camelCase boundaries cleanly.",
      },
    ],
  },
  {
    slug: "password-uuid-generator",
    name: "Password & UUID Generator",
    tagline: "Generate cryptographically strong passwords, memorable passphrases, and bulk UUID v4 / NanoIDs.",
    description:
      "Create high-entropy random passwords and passphrases with strength telemetry, or batch-generate up to 100 standard UUID v4 and NanoID strings locally.",
    category: "Utility Tools",
    icon: "Shield",
    badge: "New",
    accent: ["#16a34a", "#22c55e"],
    keywords: ["password generator", "passphrase generator", "uuid generator", "uuid v4", "nanoid", "strong password"],
    intro: [
      "Password & UUID Generator uses your browser's Web Crypto API (crypto.getRandomValues / crypto.randomUUID) to generate secure credentials and unique identifiers with zero server contact.",
      "Customize password length, symbols, ambiguous-character exclusion, or switch to the UUID/ID tab to generate up to 100 UUID v4 or compact NanoIDs ready to copy.",
    ],
    features: [
      "Cryptographically secure randomness via window.crypto",
      "Random password & diceware-style passphrase modes with entropy bit meter",
      "Bulk UUID v4 and custom-length NanoID generator (1–100 at once)",
      "Uppercase, no-hyphens, and one-click copy-all controls",
    ],
    faqs: [
      {
        q: "Are generated passwords stored or sent anywhere?",
        a: "Never. Everything is generated locally in memory via the Web Crypto API and disappears when you close the tab.",
      },
      {
        q: "What makes a password strong?",
        a: "Length and unpredictability. Aim for 16+ random characters (~100+ bits of entropy) or a 4–5 word random passphrase.",
      },
    ],
  },
  {
    slug: "og-meta-previewer",
    name: "OG & Meta Tag Previewer",
    tagline: "Preview how links appear on X, LinkedIn, WhatsApp, and Google Search — and copy clean HTML meta tags.",
    description:
      "Design and test Open Graph, Twitter Card, and SEO meta tags with live social share previews, length indicators, and copy-ready HTML & Next.js snippets.",
    category: "Utility Tools",
    icon: "Globe",
    badge: "New",
    accent: ["#9333ea", "#a855f7"],
    keywords: ["og preview", "open graph generator", "meta tag generator", "twitter card preview", "seo preview"],
    intro: [
      "OG & Meta Tag Previewer shows exactly how your title, description, and 1200×630 share image render across Google Search, X (Twitter), LinkedIn, and WhatsApp before you deploy.",
      "Check recommended title and description character budgets at a glance, test a local image upload, and copy clean HTML <meta> tags or a Next.js Metadata object.",
    ],
    features: [
      "Live previews for Google Search, X Large Card, LinkedIn, and WhatsApp",
      "Real-time title & description character counters with optimal range indicators",
      "Test local OG image uploads or image URLs instantly",
      "Copy production-ready HTML <meta> tags or Next.js metadata snippet",
    ],
    faqs: [
      {
        q: "What is the best Open Graph image size?",
        a: "1200 × 630 pixels (1.91:1 aspect ratio) in PNG, JPG, or WebP works cleanly across X, LinkedIn, Facebook, Discord, and WhatsApp.",
      },
      {
        q: "Why do character counts matter?",
        a: "Keeping titles around 50–60 characters and descriptions around 140–160 characters prevents awkward truncation on Google and social feeds.",
      },
    ],
  },
  {
    slug: "digital-signature-pad",
    name: "Digital Signature Pad",
    tagline: "Draw smooth velocity-sensitive signatures or type cursive signatures and export transparent PNG or vector SVG.",
    description:
      "Sign documents cleanly using mouse, trackpad, or touch with smooth Bezier ink strokes, typed cursive fallback, auto-trim whitespace, and transparent PNG + vector SVG downloads.",
    category: "Utility Tools",
    icon: "Feather",
    badge: "New",
    accent: ["#0d9488", "#0284c7"],
    keywords: [
      "digital signature pad",
      "online signature maker",
      "draw signature png",
      "transparent signature generator",
      "svg signature",
    ],
    intro: [
      "Digital Signature Pad captures smooth, velocity-sensitive strokes on mouse, stylus, or touchscreen—or turns your typed name into a clean calligraphic signature.",
      "Customize ink color and stroke thickness, undo strokes anytime, auto-trim surrounding whitespace, and download a crisp transparent PNG or scalable SVG completely privately in your browser.",
    ],
    features: [
      "Smooth quadratic Bezier drawing pad with natural velocity-sensitive pen taper",
      "Typed signature mode with 4 calligraphic and editorial font styles",
      "Custom ink colors, stroke width control, Undo, and Clear actions",
      "Auto-trim whitespace with instant Transparent PNG (2×) and Vector SVG export",
    ],
    faqs: [
      {
        q: "Is my signature saved or uploaded to a server?",
        a: "Never. Your strokes stay strictly in your browser canvas and are wiped as soon as you clear or close the tab.",
      },
      {
        q: "Will the PNG export have a transparent background?",
        a: "Yes. PNG exports are rendered with full alpha transparency and optional tight auto-trimming so you can drop them straight onto PDFs or docs.",
      },
    ],
  },
  {
    slug: "invoice-generator",
    name: "Invoice Generator (Instant PDF)",
    tagline: "Build clean client invoices with your logo, multi-currency totals, tax/discount, and instant watermark-free PDF export.",
    description:
      "Free browser-native invoice maker supporting company logo uploads, dynamic line items, tax & discount calculations, PKR/USD/EUR/GBP/AED currencies, live A4 preview, and one-click PDF download.",
    category: "Utility Tools",
    icon: "Receipt",
    badge: "New",
    accent: ["#ea580c", "#f97316"],
    keywords: [
      "invoice generator",
      "free pdf invoice maker",
      "freelance invoice template",
      "pkr invoice generator",
      "online invoice builder",
    ],
    intro: [
      "Invoice Generator (Instant PDF) helps freelancers, agencies, and small businesses produce crisp A4 client invoices in seconds—with zero sign-ups and zero watermarks.",
      "Upload your logo, fill in sender and client details, add unlimited line items, configure tax or discount percentages in PKR, USD, EUR, GBP, or AED, and download a print-ready PDF directly from your browser.",
    ],
    features: [
      "Live A4 invoice preview with optional company logo upload",
      "Dynamic line items with automatic subtotal, discount %, tax %, and grand total",
      "Multi-currency formatting for PKR, USD, EUR, GBP, and AED",
      "Instant client-side PDF download powered by jsPDF with zero watermarks",
    ],
    faqs: [
      {
        q: "Are there any watermarks or limits on exported PDFs?",
        a: "No. Every invoice exports as a clean, unbranded A4 PDF with no watermarks or account requirement.",
      },
      {
        q: "Is my client billing information stored anywhere?",
        a: "No. Invoice generation runs 100% locally in your browser using jsPDF, so financial details never touch a server.",
      },
    ],
  },
  {
    slug: "unit-converter",
    name: "CSS & Universal Unit Converter",
    tagline: "Convert CSS units (px, rem, em, vw, vh, pt), digital storage, length, weight, and temperature with click-to-copy cards.",
    description:
      "All-in-one instant unit conversion grid for web developers and everyday tasks: CSS units with custom root font & viewport settings, digital storage, length, weight, and temperature.",
    category: "Utility Tools",
    icon: "Ruler",
    badge: "New",
    accent: ["#2563eb", "#0d9488"],
    keywords: [
      "px to rem converter",
      "css unit converter",
      "vw vh converter",
      "mb to gb converter",
      "unit converter online",
    ],
    intro: [
      "CSS & Universal Unit Converter computes every unit in a category simultaneously so you never have to run conversions one pair at a time.",
      "Configure custom root font size, parent font size, and viewport dimensions (Mobile, Laptop, 1080p) for exact px/rem/em/vw/vh/pt math, or switch tabs for Digital Storage, Length, Weight, and Temperature.",
    ],
    features: [
      "CSS Units tab (px, rem, em, %, vw, vh, pt) with custom root/parent font & viewport presets",
      "Digital Storage (Bits, Bytes, KB, MB, GB, TB), Length, Weight, and Temperature tabs",
      "Simultaneous all-units conversion grid showing every target value at once",
      "One-click copy on every converted unit card",
    ],
    faqs: [
      {
        q: "How are rem and vw values calculated?",
        a: "rem divides pixels by your configured Root Font Size (default 16px), while vw and vh scale against your chosen Viewport Width and Height (default 1440×900).",
      },
      {
        q: "Does Digital Storage use binary (1024) units?",
        a: "Yes. KB, MB, GB, and TB scale by powers of 1024 (1 KB = 1024 Bytes, 1 Byte = 8 Bits), matching operating system and RAM sizes.",
      },
    ],
  },
  {
    slug: "audio-trimmer-recorder",
    name: "Browser Audio Trimmer & Voice Recorder",
    tagline: "Upload MP3/WAV/OGG or record your mic, trim visually on a waveform, and export crisp 16-bit PCM .WAV locally.",
    description:
      "Client-side Web Audio waveform editor and microphone recorder with visual start/end trim controls, instant selection playback, and lossless 16-bit PCM .WAV export.",
    category: "Utility Tools",
    icon: "AudioLines",
    badge: "New",
    accent: ["#0d9488", "#0284c7"],
    keywords: [
      "audio trimmer online",
      "cut mp3 browser",
      "voice recorder wav",
      "waveform audio cutter",
    ],
    intro: [
      "Browser Audio Trimmer & Voice Recorder decodes MP3, WAV, OGG, and M4A tracks—or captures live microphone audio—straight inside your browser using the Web Audio API.",
      "Inspect the rendered waveform, drag trim start and end points, audition the trimmed segment, and download a clean 16-bit PCM .WAV file without uploading audio anywhere.",
    ],
    features: [
      "Interactive Canvas waveform renderer with highlighted trim window",
      "Upload local audio files or record microphone clips directly in-browser",
      "Live Play Trim preview using native Web Audio playback",
      "Pure client-side 16-bit PCM .WAV export with zero server uploads",
    ],
    faqs: [
      {
        q: "Are my voice recordings uploaded to any cloud server?",
        a: "Never. Recording, waveform decoding, trimming, and WAV encoding run 100% locally in your browser's memory.",
      },
      {
        q: "Which audio formats can I load?",
        a: "Any audio format supported by your browser's Web Audio decoder, including MP3, WAV, OGG, WebM, and M4A.",
      },
    ],
  },
  {
    slug: "browser-screen-recorder",
    name: "Browser Screen & Mic Recorder",
    tagline: "Record any browser tab, app window, or monitor with optional microphone narration into zero-upload .WebM video.",
    description:
      "Zero-watermark local screen recorder powered by MediaRecorder and getDisplayMedia with pause/resume, optional mic mixing, instant playback preview, and .WebM download.",
    category: "Utility Tools",
    icon: "Video",
    badge: "New",
    accent: ["#dc2626", "#ea580c"],
    keywords: [
      "screen recorder online",
      "browser screen capture",
      "free screen recorder no watermark",
      "record screen webm",
    ],
    intro: [
      "Browser Screen & Mic Recorder captures tutorials, bug reports, and product demos directly in your browser—no Chrome extensions, sign-ups, or watermarks required.",
      "Optionally mix microphone narration with tab or system audio, pause and resume mid-recording, review your video instantly inside the built-in player, and download the .WebM file locally.",
    ],
    features: [
      "Capture browser tab, application window, or entire screen at 30fps",
      "Optional microphone and tab/system audio mixing via Web Audio API",
      "Pause, Resume, live recording timer, and in-session clip library",
      "Instant local .WebM video playback and watermark-free download",
    ],
    faqs: [
      {
        q: "Does this screen recorder add a watermark or time limit?",
        a: "No. Everything records locally using your browser's MediaRecorder API with zero watermarks or artificial time caps.",
      },
      {
        q: "Where are my recorded videos stored?",
        a: "Videos stay strictly in your browser tab's memory until you download them or close the tab.",
      },
    ],
  },
  {
    slug: "pomodoro-focus-timer",
    name: "Pomodoro Focus Timer & Ambient Noise Mixer",
    tagline: "Stay in deep focus with customizable Pomodoro cycles, local task checklist, and offline Brown/Pink/White noise.",
    description:
      "Distraction-free Pomodoro countdown timer with circular progress ring, customizable Focus/Break intervals, localStorage task list, and Web Audio synthesized Brown, Pink, and White focus noise.",
    category: "Utility Tools",
    icon: "Timer",
    badge: "New",
    accent: ["#ea580c", "#f59e0b"],
    keywords: [
      "pomodoro timer online",
      "focus timer brown noise",
      "study timer with tasks",
      "pink noise generator",
    ],
    intro: [
      "Pomodoro Focus Timer & Ambient Noise Mixer pairs a clean circular Focus / Short Break / Long Break countdown with a real-time Web Audio noise synthesizer—generating smooth Brown, Pink, or White noise with zero external audio downloads.",
      "Track completed focus sessions and manage a persistent local task checklist that stays saved in your browser between visits.",
    ],
    features: [
      "Customizable Focus, Short Break, and Long Break intervals with progress ring",
      "Synthesized offline Brown Noise, Pink Noise, and White Noise ambient mixer",
      "Gentle Web Audio session completion chime and session counter",
      "Persistent localStorage task checklist for deep work sessions",
    ],
    faqs: [
      {
        q: "Does the ambient noise require internet streaming?",
        a: "No. Brown, Pink, and White noise buffers are synthesized mathematically on the fly via the Web Audio API, so playback is instant and completely offline.",
      },
      {
        q: "Are my tasks saved if I refresh the page?",
        a: "Yes. Your checklist is persisted in your browser's localStorage automatically.",
      },
    ],
  },
  {
    slug: "freelance-rate-calculator",
    name: "Freelance Hourly Rate & Project Calculator",
    tagline: "Calculate profitable hourly, daily, and fixed-scope freelance rates across PKR, USD, EUR, GBP, and AED.",
    description:
      "Plan sustainable freelance pricing by factoring in net income goals, business overhead, taxes, billable hours, vacation weeks, and scope buffers with instant multi-currency rate cards.",
    category: "Utility Tools",
    icon: "Calculator",
    badge: "New",
    accent: ["#059669", "#0d9488"],
    keywords: [
      "freelance hourly rate calculator",
      "project quote calculator",
      "freelance pricing pkr usd",
      "day rate calculator",
    ],
    intro: [
      "Freelance Hourly Rate & Project Calculator turns your annual take-home target into realistic hourly rates, 8-hour day rates, weekly retainers, and fixed-scope project quotes.",
      "Adjust billable hours per week, paid/unpaid vacation weeks, monthly software/office overhead, tax rate, and profit buffer across USD, PKR, EUR, GBP, and AED—then copy your formatted rate card in one click.",
    ],
    features: [
      "Multi-currency support: USD, PKR, EUR, GBP, and AED with smart defaults",
      "Calculates break-even floor rate, buffered recommended rate, day rate & fixed project quote",
      "Visual annual revenue split bar (Take-Home vs Estimated Tax vs Overhead Expenses)",
      "One-click Copy Rate Card summary for client proposals",
    ],
    faqs: [
      {
        q: "Why should billable hours per week be lower than 40?",
        a: "Most freelancers spend 25–35% of their week on non-billable tasks like client calls, proposals, accounting, and learning. Budgeting ~25–30 billable hours/week prevents underpricing.",
      },
      {
        q: "What is the scope buffer percentage?",
        a: "A 15–25% buffer protects your margins against unexpected revisions, scope creep, and currency/payment gateway fees.",
      },
    ],
  },
  {
    slug: "barcode-generator",
    name: "Barcode Generator (Code 128, Code 39 & EAN-13)",
    tagline: "Generate scannable vector Code 128B, Code 39, and EAN-13 retail barcodes locally with SVG & 2× PNG download.",
    description:
      "Standards-compliant browser-native barcode maker supporting Code 128B, Code 39, and EAN-13 (with automatic check digit calculation), custom colors, dimensions, and SVG/PNG exports.",
    category: "Utility Tools",
    icon: "Barcode",
    badge: "New",
    accent: ["#111215", "#ea580c"],
    keywords: [
      "barcode generator online",
      "code 128 generator",
      "ean 13 barcode maker",
      "free svg barcode",
    ],
    intro: [
      "Barcode Generator encodes product SKUs, shipping labels, inventory tags, and retail EAN-13 numbers into crisp, scannable vector barcodes right in your browser.",
      "Switch between Code 128B, Code 39, and EAN-13 (with automatic modulo-10 check digit calculation), customize bar width, height, and colors, and download lossless SVG or retina 2× PNG files.",
    ],
    features: [
      "Standards-compliant Code 128B, Code 39, and EAN-13 encoders built in pure TypeScript",
      "Automatic EAN-13 check digit calculation from any 12-digit prefix",
      "Customizable bar width, height, foreground/background colors, and human-readable label",
      "Instant vector .SVG and 2× crisp .PNG downloads with zero watermarks",
    ],
    faqs: [
      {
        q: "Which barcode format should I choose for internal inventory or SKUs?",
        a: "Code 128B is the most versatile and compact choice—it encodes letters, numbers, and dashes with a built-in checksum.",
      },
      {
        q: "Do I need to compute the 13th EAN-13 check digit myself?",
        a: "No. Enter any 12 digits in EAN-13 mode and the generator automatically calculates and appends the official 13th check digit.",
      },
    ],
  },
  {
    slug: "loan-compound-calculator",
    name: "EMI Loan & Compound Interest Calculator",
    tagline: "Calculate monthly loan EMIs with yearly amortization tables or project compound savings growth across 5 currencies.",
    description:
      "Multi-currency (USD, PKR, EUR, GBP, AED) financial calculator featuring Loan/Mortgage EMI with amortization schedules and Compound Interest projections with a yearly growth chart.",
    category: "Utility Tools",
    icon: "Landmark",
    badge: "New",
    accent: ["#059669", "#ea580c"],
    keywords: [
      "emi loan calculator",
      "mortgage calculator pkr usd",
      "compound interest calculator",
      "amortization schedule calculator",
    ],
    intro: [
      "EMI Loan & Compound Interest Calculator combines two everyday financial planning models in a fast, private browser workspace supporting USD, PKR, EUR, GBP, and AED.",
      "Compare monthly loan EMIs, total interest cost, and year-by-year principal payoff schedules—or switch tabs to project compound savings growth with monthly contributions and a visual stacked bar chart.",
    ],
    features: [
      "Loan / Mortgage EMI mode with monthly payment, total interest & yearly amortization table",
      "Compound Interest mode with initial deposit, monthly contributions & stacked bar growth chart",
      "Multi-currency support: USD, PKR, EUR, GBP, and AED with realistic defaults",
      "One-click Copy Summary for financial notes and comparisons",
    ],
    faqs: [
      {
        q: "How is the monthly EMI computed?",
        a: "It uses the standard reducing-balance amortization formula: EMI = P × r × (1 + r)^n / ((1 + r)^n - 1), where r is the monthly interest rate.",
      },
      {
        q: "Does the Compound Interest tab compound monthly?",
        a: "Yes. Interest compounds monthly alongside any recurring monthly contribution you configure.",
      },
    ],
  },
  {
    slug: "python-online-compiler",
    name: "Python Online Compiler",
    tagline: "Write, run, and step-by-step visualize Python 3.12 code with live call stack, variables, and stdin.",
    description:
      "Free online Python 3 compiler and editor in ZestBench. Run Python scripts, test algorithms with standard input, and download .py files with zero setup.",
    category: "Online Compilers",
    icon: "Terminal",
    badge: "New",
    accent: ["#2563eb", "#3b82f6"],
    keywords: ["python online compiler", "run python online", "python editor", "python 3 ide"],
    intro: [
      "Python Online Compiler lets you write, edit, and run Python 3.12 programs straight from your browser without installing interpreters or virtual environments.",
      "Switch between curated starter examples, pass custom standard input (stdin) for input() prompts, inspect runtime and memory metrics, and save your .py file anytime.",
    ],
    features: [
      "Python 3.12 execution with live stdout, stderr, and runtime metrics",
      "Standard input (stdin) box for interactive input() programs",
      "Starter examples, dark/light editor theme, and Ctrl+Enter shortcut",
      "One-click code copy and .py file download",
    ],
    faqs: [
      {
        q: "How do I pass input to Python's input() function?",
        a: "Type each expected input value on its own line inside the Standard Input (stdin) panel before clicking Run Code.",
      },
      {
        q: "Which Python version is used?",
        a: "Your scripts run on modern Python 3.12 with standard library support.",
      },
    ],
  },
  {
    slug: "html-online-editor",
    name: "HTML / CSS / JS Online Editor",
    tagline: "Build and preview HTML, CSS, and JavaScript live with responsive viewports and console logs.",
    description:
      "Interactive browser-native HTML, CSS, and JavaScript playground with live auto-refresh preview, Desktop/Tablet/Mobile viewports, console output, and single-file HTML export.",
    category: "Online Compilers",
    icon: "Code2",
    badge: "New",
    accent: ["#ea580c", "#f97316"],
    keywords: ["html online editor", "html css js playground", "live html preview", "online web editor"],
    intro: [
      "HTML / CSS / JS Online Editor gives you separate index.html, style.css, and script.js tabs paired with a live sandboxed preview iframe right inside your browser.",
      "Test responsive layouts across Desktop, Tablet, and Mobile widths, inspect captured console.log() messages, and export a clean standalone index.html file in one click.",
    ],
    features: [
      "100% client-side sandboxed iframe preview with optional Auto-Run",
      "Dedicated index.html, style.css, and script.js file tabs",
      "Desktop, Tablet (768px), and Mobile (375px) viewport toggles",
      "Built-in JavaScript console drawer and standalone HTML export",
    ],
    faqs: [
      {
        q: "Does my HTML/CSS/JS code leave my browser?",
        a: "Never. Everything renders locally inside a sandboxed iframe in your current browser tab.",
      },
      {
        q: "Can I download my work as a single HTML file?",
        a: "Yes. Click Export to download a ready-to-open index.html combining your HTML, CSS, and JS.",
      },
    ],
  },
  {
    slug: "sql-online-compiler",
    name: "SQL Online Compiler",
    tagline: "Run real SQL queries locally on SQLite WebAssembly with pre-loaded tables and CSV/JSON export.",
    description:
      "Practice SQL queries in your browser using local SQLite WebAssembly (sql.js) with pre-loaded Customers, Orders, and Shippings tables, live schema viewer, and CSV/JSON export.",
    category: "Online Compilers",
    icon: "Database",
    badge: "New",
    accent: ["#0d9488", "#14b8a6"],
    keywords: ["sql online compiler", "online sql editor", "sqlite playground", "practice sql queries"],
    intro: [
      "SQL Online Compiler runs a real SQLite database engine locally in your browser via WebAssembly — zero server wait time and complete privacy.",
      "Explore the pre-loaded Customers, Orders, and Shippings tables, test JOINs, GROUP BY aggregations, INSERTs, or CREATE TABLE statements, and export query results as CSV or JSON.",
    ],
    features: [
      "100% browser-native SQLite execution powered by sql.js WebAssembly",
      "Live schema sidebar showing tables, columns, data types, and row counts",
      "One-click sample queries for SELECT, JOIN, GROUP BY, and INSERT",
      "Export query results directly to CSV or JSON and reset the DB anytime",
    ],
    faqs: [
      {
        q: "Can I create my own tables and insert rows?",
        a: "Yes. Full SQLite DDL and DML statements (CREATE TABLE, INSERT, UPDATE, DELETE, JOIN, CTEs) work immediately, and the sidebar updates automatically.",
      },
      {
        q: "How do I restore the original sample tables?",
        a: "Click the Reset button in the SQLite Tables sidebar to rebuild the fresh default dataset.",
      },
    ],
  },
  {
    slug: "javascript-online-compiler",
    name: "JavaScript Online Compiler",
    tagline: "Run and step-by-step visualize ES2024 JavaScript locally in your browser or on Node.js 22.",
    description:
      "Write and run JavaScript online with instant zero-latency browser sandbox execution or Node.js 22 runtime, async/await support, and clean console output.",
    category: "Online Compilers",
    icon: "Terminal",
    badge: "New",
    accent: ["#ca8a04", "#eab308"],
    keywords: ["javascript online compiler", "run js online", "online node compiler", "js playground"],
    intro: [
      "JavaScript Online Compiler runs modern ES2024 code immediately in a local browser sandbox with zero network latency — or switch to Node.js 22 whenever you want server-side runtime testing.",
      "Inspect console.log, console.warn, console.error, and async/await results with execution timing and one-click .js download.",
    ],
    features: [
      "Switchable Browser Sandbox (instant, offline) and Node.js 22 runtime",
      "Full async/await, Promises, and modern ES2024 syntax support",
      "Formatted console output with clear runtime error diagnostics",
      "Starter examples, Tab indentation, and Ctrl+Enter run shortcut",
    ],
    faqs: [
      {
        q: "What is the difference between Browser and Node.js 22 mode?",
        a: "Browser mode executes locally in milliseconds with zero network call; Node.js 22 mode runs on a Node runtime and supports standard input (stdin).",
      },
    ],
  },
  {
    slug: "typescript-online-compiler",
    name: "TypeScript Online Compiler",
    tagline: "Compile and execute TypeScript 5.6 code online with full static type checking.",
    description:
      "Run TypeScript 5.6 online with type-checking diagnostics, interfaces, generics, starter examples, and instant console output.",
    category: "Online Compilers",
    icon: "Terminal",
    badge: "New",
    accent: ["#2563eb", "#0284c7"],
    keywords: ["typescript online compiler", "run typescript online", "ts playground", "online ts compiler"],
    intro: [
      "TypeScript Online Compiler lets you test interfaces, generics, discriminated unions, and TypeScript 5.6 features right in your browser without configuring tsconfig.json.",
      "See compiler type diagnostics alongside runtime output, load ready-made examples, and save your .ts source file anytime.",
    ],
    features: [
      "TypeScript 5.6 compilation with clear compiler error reporting",
      "Generics, interfaces, and union type starter examples",
      "Standard input (stdin), dark/light editor mode, and .ts export",
    ],
    faqs: [
      {
        q: "Does this show TypeScript type errors?",
        a: "Yes. Any compiler type errors appear clearly in the Compiler Output block before execution.",
      },
    ],
  },
  {
    slug: "c-online-compiler",
    name: "C Online Compiler",
    tagline: "Compile, run, and visualize C programs step-by-step with GCC 14.1, variables inspector, and stdin.",
    description:
      "Free online C compiler powered by GCC 14. Write, compile, and test C programs with pointers, stdio, standard input, and instant console output.",
    category: "Online Compilers",
    icon: "Cpu",
    badge: "New",
    accent: ["#475569", "#64748b"],
    keywords: ["c online compiler", "online gcc compiler", "run c code online", "c programming compiler"],
    intro: [
      "C Online Compiler compiles and executes standard C code with GCC 14 directly from your browser — ideal for learning pointers, structs, memory, and algorithms without local toolchain setup.",
      "Provide input values for scanf() via the Standard Input box and inspect compiler warnings, stdout, execution time, and memory usage.",
    ],
    features: [
      "GCC 14.1 C compilation with clear compiler diagnostics",
      "Standard input (stdin) support for scanf() and fgets()",
      "Starter examples for loops, pointers, and stdin processing",
    ],
    faqs: [
      {
        q: "Can I use scanf() in the C compiler?",
        a: "Yes. Enter your test input values in the Standard Input (stdin) panel before clicking Run Code.",
      },
    ],
  },
  {
    slug: "cpp-online-compiler",
    name: "C++ Online Compiler",
    tagline: "Compile, run, and visualize modern C++ code with G++ 14.1, STL containers, and stdin support.",
    description:
      "Online C++ compiler with G++ 14 and full STL support (vector, map, algorithm). Test competitive programming solutions and C++ classes directly in your browser.",
    category: "Online Compilers",
    icon: "Cpu",
    badge: "New",
    accent: ["#1d4ed8", "#2563eb"],
    keywords: ["c++ online compiler", "cpp compiler online", "online g++ compiler", "run cpp online"],
    intro: [
      "C++ Online Compiler builds and runs modern C++ programs using G++ 14 with full STL support including vectors, algorithms, strings, and smart pointers.",
      "Great for quick prototyping, interview practice, and competitive programming snippets with stdin support and millisecond timing.",
    ],
    features: [
      "Modern G++ 14.1 C++ compilation with full STL support",
      "Standard input (stdin) panel for std::cin and std::getline",
      "Execution time and memory consumption readout",
    ],
    faqs: [
      {
        q: "Are STL headers like <vector> and <algorithm> available?",
        a: "Yes, the full GNU C++ Standard Library is available out of the box.",
      },
    ],
  },
  {
    slug: "java-online-compiler",
    name: "Java Online Compiler",
    tagline: "Compile, run, and visualize Java (JDK 17) programs online with variable tracing and Scanner stdin.",
    description:
      "Free online Java compiler running OpenJDK 17. Test classes, Collections, Streams, and Scanner input straight from your browser.",
    category: "Online Compilers",
    icon: "Terminal",
    badge: "New",
    accent: ["#dc2626", "#f97316"],
    keywords: ["java online compiler", "run java online", "jdk 17 online", "java editor"],
    intro: [
      "Java Online Compiler compiles and executes Main.java using JDK 17 — no JDK installation or IDE setup required.",
      "Experiment with Java Streams, HashMaps, OOP classes, and Scanner input with clear compiler error reporting.",
    ],
    features: [
      "JDK 17 compilation and execution for public class Main",
      "Scanner / System.in support via Standard Input (stdin)",
      "Curated Java examples and one-click Main.java download",
    ],
    faqs: [
      {
        q: "What should my main class be named?",
        a: "Keep your entry class named public class Main with public static void main(String[] args).",
      },
    ],
  },
  {
    slug: "csharp-online-compiler",
    name: "C# Online Compiler",
    tagline: "Compile and run C# code with LINQ, collections, and Console input directly online.",
    description:
      "Free C# online compiler for testing .NET syntax, LINQ queries, classes, and algorithms right in your browser.",
    category: "Online Compilers",
    icon: "Terminal",
    badge: "New",
    accent: ["#7c3aed", "#8b5cf6"],
    keywords: ["c# online compiler", "csharp compiler online", "run c# online", "dotnet playground"],
    intro: [
      "C# Online Compiler lets you compile and run C# programs including System.Linq, generics, and Console.ReadLine() straight from your browser.",
      "Switch between starter examples, inspect compiler diagnostics, and save Program.cs anytime.",
    ],
    features: [
      "C# compilation with System and System.Linq support",
      "Standard input support for Console.ReadLine()",
      "Clean output console with runtime metrics",
    ],
    faqs: [
      {
        q: "Can I use LINQ in the C# compiler?",
        a: "Yes, import using System.Linq; to use Max, Average, Where, Select, and other LINQ operators.",
      },
    ],
  },
  {
    slug: "php-online-compiler",
    name: "PHP Online Compiler",
    tagline: "Execute PHP 8.3 scripts online with arrow functions, JSON helpers, and stdin support.",
    description:
      "Run PHP 8.3 code directly in your browser without Apache or XAMPP. Test array functions, JSON encoding, and backend snippets instantly.",
    category: "Online Compilers",
    icon: "Terminal",
    badge: "New",
    accent: ["#4f46e5", "#6366f1"],
    keywords: ["php online compiler", "run php online", "php 8 sandbox", "online php editor"],
    intro: [
      "PHP Online Compiler runs modern PHP 8.3 scripts instantly — no local server, Docker container, or XAMPP setup needed.",
      "Test array pipelines, JSON serialization, string helpers, and STDIN scripts with clear error traces.",
    ],
    features: [
      "PHP 8.3 execution with modern syntax & arrow functions",
      "STDIN support for fgets(STDIN) interactive scripts",
      "Download index.php or copy output in one click",
    ],
    faqs: [
      {
        q: "Do I need <?php at the top of my script?",
        a: "Yes, start your PHP code with the standard <?php opening tag.",
      },
    ],
  },
  {
    slug: "go-online-compiler",
    name: "Go Online Compiler",
    tagline: "Compile and run Go 1.23 programs with goroutines, channels, and standard library packages.",
    description:
      "Online Golang compiler running Go 1.23. Test slices, structs, goroutines, channels, and fmt output directly from your browser.",
    category: "Online Compilers",
    icon: "Cpu",
    badge: "New",
    accent: ["#0284c7", "#06b6d4"],
    keywords: ["go online compiler", "golang playground", "run go online", "online go editor"],
    intro: [
      "Go Online Compiler builds and executes Go 1.23 programs with fast compile times and full standard library access.",
      "Experiment with slices, maps, interfaces, goroutines, and buffered channels right in your browser.",
    ],
    features: [
      "Go 1.23 compilation with goroutine and channel support",
      "Standard input (stdin) support for fmt.Scanln",
      "Fast error reporting and main.go file export",
    ],
    faqs: [
      {
        q: "Can I run goroutines and channels?",
        a: "Yes. Check the included Goroutines & Channels example to run concurrent Go code immediately.",
      },
    ],
  },
  {
    slug: "rust-online-compiler",
    name: "Rust Online Compiler",
    tagline: "Compile and test Rust 1.85 code with iterators, enums, pattern matching, and borrow checker feedback.",
    description:
      "Free online Rust compiler (rustc 1.85). Practice ownership, pattern matching, iterators, and systems algorithms with full compiler diagnostics.",
    category: "Online Compilers",
    icon: "Cpu",
    badge: "New",
    accent: ["#c2410c", "#ea580c"],
    keywords: ["rust online compiler", "rust playground", "run rust online", "online rustc"],
    intro: [
      "Rust Online Compiler compiles and executes Rust 1.85 code with rustc's detailed borrow-checker and type diagnostics right in your browser.",
      "Test iterators, match expressions, enums, structs, and stdin readers with zero local cargo setup.",
    ],
    features: [
      "Rust 1.85 compilation with full rustc diagnostic messages",
      "Standard input support for std::io::stdin()",
      "Starter examples for iterators, enums, and stdin",
    ],
    faqs: [
      {
        q: "Are rustc borrow-checker messages displayed?",
        a: "Yes. Full compiler errors and helpful suggestions are shown directly inside the Compiler Output box.",
      },
    ],
  },
  {
    slug: "swift-online-compiler",
    name: "Swift Online Compiler",
    tagline: "Write and run Swift code online on any OS — no macOS or Xcode required.",
    description:
      "Free online Swift compiler that runs Swift structs, closures, recursion, and readLine() input right from Windows, Linux, or mobile browsers.",
    category: "Online Compilers",
    icon: "Terminal",
    badge: "New",
    accent: ["#ea580c", "#f97316"],
    keywords: ["swift online compiler", "run swift online", "swift playground online", "online swift"],
    intro: [
      "Swift Online Compiler lets you test Swift syntax, value structs, optionals, and algorithms from any operating system without needing Xcode or a Mac.",
      "Run code with Ctrl+Enter, pass stdin for readLine(), and export main.swift anytime.",
    ],
    features: [
      "Run Swift from Windows, Linux, macOS, or mobile browsers",
      "Supports structs, optionals, closures, and readLine() stdin",
      "Clean output console with runtime metrics",
    ],
    faqs: [
      {
        q: "Can I run Swift code from Windows or Android?",
        a: "Yes. Compilation runs remotely on Linux Swift toolchains so you can practice Swift on any device.",
      },
    ],
  },
  {
    slug: "kotlin-online-compiler",
    name: "Kotlin Online Compiler",
    tagline: "Compile and run Kotlin 2.1 programs with data classes, null safety, and collections.",
    description:
      "Online Kotlin 2.1 compiler and playground. Run data classes, when expressions, lambdas, and readln() input directly in your browser.",
    category: "Online Compilers",
    icon: "Terminal",
    badge: "New",
    accent: ["#9333ea", "#a855f7"],
    keywords: ["kotlin online compiler", "run kotlin online", "kotlin playground", "online kotlin"],
    intro: [
      "Kotlin Online Compiler compiles and executes modern Kotlin 2.1 code with zero Android Studio or IntelliJ overhead.",
      "Try out data classes, extension functions, null-safe operators, and collection pipelines right away.",
    ],
    features: [
      "Kotlin 2.1 compiler with concise diagnostics",
      "Starter examples for data classes, when expressions, and stdin",
      "One-click Main.kt download and copy",
    ],
    faqs: [
      {
        q: "Does Kotlin require a class wrapper around main()?",
        a: "No. Top-level fun main() works directly in Kotlin 2.1.",
      },
    ],
  },
  {
    slug: "ruby-online-compiler",
    name: "Ruby Online Compiler",
    tagline: "Execute Ruby scripts online with blocks, enumerables, tally, and clean console output.",
    description:
      "Free online Ruby compiler and editor. Run Ruby scripts, test Enumerable blocks, string processing, and gets input right in your browser.",
    category: "Online Compilers",
    icon: "Terminal",
    badge: "New",
    accent: ["#e11d48", "#f43f5e"],
    keywords: ["ruby online compiler", "run ruby online", "ruby playground", "online ruby editor"],
    intro: [
      "Ruby Online Compiler runs Ruby scripts in seconds so you can test blocks, hashes, regular expressions, and expressive one-liners without installing rbenv or RVM.",
      "Includes interactive gets stdin support and starter examples.",
    ],
    features: [
      "Instant Ruby script execution with stdout and stderr traces",
      "Standard input (stdin) support for gets",
      "Download main.rb or copy output in one click",
    ],
    faqs: [
      {
        q: "Can I read user input with gets?",
        a: "Yes. Enter input lines in the Standard Input box before clicking Run Code.",
      },
    ],
  },
  {
    slug: "r-online-compiler",
    name: "R Online Compiler",
    tagline: "Run R 4.4 statistical scripts, vectors, data frames, and matrix operations online.",
    description:
      "Free online R programming compiler running R 4.4. Compute summary statistics, manipulate data frames, and test matrices right in your browser.",
    category: "Online Compilers",
    icon: "Terminal",
    badge: "New",
    accent: ["#2563eb", "#60a5fa"],
    keywords: ["r online compiler", "run r online", "online r studio", "r programming compiler"],
    intro: [
      "R Online Compiler runs R 4.4 scripts straight in your browser — ideal for checking vector math, summary statistics, matrices, and data frame transforms without opening RStudio.",
      "Load built-in statistics and data frame examples and download your .R script anytime.",
    ],
    features: [
      "R 4.4 execution with base stats, vectors, matrices, and data frames",
      "Clean monospace console formatting for printed tables",
      "Starter examples and one-click main.R export",
    ],
    faqs: [
      {
        q: "How do I print values cleanly in R?",
        a: "Use print() for data frames and matrices, or cat() for formatted single-line text output.",
      },
    ],
  },
  {
    slug: "scala-online-compiler",
    name: "Scala Online Compiler",
    tagline: "Compile and run Scala 3 programs with @main methods, case classes, and functional collections.",
    description:
      "Online Scala 3.4 compiler and editor. Practice functional programming, case classes, LazyLists, and pattern matching directly in your browser.",
    category: "Online Compilers",
    icon: "Terminal",
    badge: "New",
    accent: ["#dc2626", "#ef4444"],
    keywords: ["scala online compiler", "scala 3 playground", "run scala online", "online scala"],
    intro: [
      "Scala Online Compiler builds and executes modern Scala 3 code using indentation-based syntax and @main entry points.",
      "Explore functional collections, case classes, and lazy streams without installing sbt or Metals.",
    ],
    features: [
      "Scala 3.4 compilation with @main entry point support",
      "Starter examples for collections, case classes, and LazyList",
      "Execution timing and Main.scala file download",
    ],
    faqs: [
      {
        q: "Does it support Scala 3 @main syntax?",
        a: "Yes. You can write concise Scala 3 @main def hello(): Unit = ... directly.",
      },
    ],
  },
  {
    slug: "dart-online-compiler",
    name: "Dart Online Compiler",
    tagline: "Write and run Dart programs online with null safety, collections, classes, and getters.",
    description:
      "Free online Dart compiler and editor. Test Dart syntax, classes, spread operators, maps, and Flutter business logic straight from your browser.",
    category: "Online Compilers",
    icon: "Terminal",
    badge: "New",
    accent: ["#0284c7", "#38bdf8"],
    keywords: ["dart online compiler", "run dart online", "dartpad alternative", "online dart editor"],
    intro: [
      "Dart Online Compiler executes Dart programs right in your browser — perfect for testing Dart collections, sound null safety, classes, and Flutter helper functions.",
      "Start with included examples, test your code with Ctrl+Enter, and save main.dart anytime.",
    ],
    features: [
      "Sound null-safe Dart execution with clear diagnostics",
      "Examples covering collections, classes, getters, and maps",
      "Fast Run shortcut and one-click main.dart download",
    ],
    faqs: [
      {
        q: "Can I test Dart logic before adding it to a Flutter app?",
        a: "Yes. Any pure Dart logic, models, parsers, and algorithms run cleanly right here.",
      },
    ],
  },
  {
    slug: "dsa-algorithm-visualizer",
    name: "DSA & Sorting Algorithm Visualizer",
    tagline: "Step through Bubble, Selection, Insertion, Merge, Quick Sort, and Binary Search with animated bars and Big-O stats.",
    description:
      "Interactive data structures and algorithms visualizer with play/pause/step timeline controls, live comparisons & swaps counters, plain-English narration, and Big-O complexity tables.",
    category: "Online Compilers",
    icon: "BarChart3",
    badge: "New",
    accent: ["#ea580c", "#f59e0b"],
    keywords: [
      "sorting visualizer",
      "dsa visualizer",
      "algorithm visualizer",
      "quick sort animation",
      "merge sort visualizer",
      "binary search visualizer",
    ],
    intro: [
      "DSA & Sorting Algorithm Visualizer lets you watch Bubble Sort, Selection Sort, Insertion Sort, Merge Sort, Quick Sort, and Binary Search unfold step by step with color-coded bars and plain-English explanations.",
      "Scrub backward or forward through every recorded step, test Random, Nearly Sorted, and Reversed datasets, adjust speed and array size, and inspect exact Best, Average, Worst, and Space Big-O complexities.",
    ],
    features: [
      "6 classic algorithms: Bubble, Selection, Insertion, Merge, Quick Sort & Binary Search",
      "Play, Pause, Step Backward/Forward, Replay, and full timeline scrubber",
      "Live Comparisons and Swaps/Writes counters with plain-English step narration",
      "Random, Nearly Sorted, and Reversed array presets plus Big-O complexity reference",
    ],
    faqs: [
      {
        q: "Can I step backward to inspect a tricky swap or partition?",
        a: "Yes. All algorithm steps are pre-recorded cleanly so you can scrub or step backward and forward with zero lag.",
      },
      {
        q: "How does Binary Search handle unsorted arrays?",
        a: "When you pick Binary Search, the visualizer automatically sorts the active array and highlights the shrinking [low..high] search interval.",
      },
    ],
  },
];

export const toolMap = new Map(tools.map((tool) => [tool.slug, tool]));

export function getTool(slug: string): Tool | undefined {
  return toolMap.get(slug);
}

export function relatedTools(slug: string, count = 3): Tool[] {
  const current = getTool(slug);
  if (!current) return tools.slice(0, count);
  const sameCategory = tools.filter(
    (tool) => tool.slug !== slug && tool.category === current.category,
  );
  const others = tools.filter(
    (tool) => tool.slug !== slug && tool.category !== current.category,
  );
  return [...sameCategory, ...others].slice(0, count);
}

export const toolCount = tools.length;

export const categoryList: ToolCategory[] = [
  "CSS Generators",
  "Content Tools",
  "Image Tools",
  "Developer Tools",
  "PDF Tools",
  "Utility Tools",
  "Online Compilers",
];

export const categoryCounts = categoryList.map((category) => ({
  category,
  count: tools.filter((tool) => tool.category === category).length,
  ...categoryInfo[category],
}));
