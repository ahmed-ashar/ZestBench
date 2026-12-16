export type ToolCategory = "CSS Generators" | "Content Tools" | "Image Tools";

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
];

export const categoryCounts = categoryList.map((category) => ({
  category,
  count: tools.filter((tool) => tool.category === category).length,
  ...categoryInfo[category],
}));
