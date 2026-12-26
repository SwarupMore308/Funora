import type { Palette, Theme } from "@/types";

const p = (bg: string, bg2: string, surface: string, ink: string, soft: string, a: string, b: string, c: string): Palette => ({ bg, bg2, surface, ink, soft, a, b, c });

/** Every theme works with every activity. Add one here, or from Admin > Templates. */
export const THEMES: Theme[] = [
  { key: "kite-day", name: "Kite Day", palette: p("#C9ECFF", "#FFE3EC", "#FFFFFF", "#2A1650", "#6A5A8C", "#E8276A", "#FFB81C", "#0B8FD6"), font: "playful", pattern: "kites", frame: "plain", effect: "confetti" },
  { key: "pastel-romance", name: "Pastel Romance", palette: p("#FFDDE6", "#EBD9FF", "#FFF8FA", "#5A1839", "#8D5670", "#D93A72", "#F7A1BC", "#9B6BD3"), font: "script", pattern: "petals", frame: "scallop", effect: "hearts" },
  { key: "royal-gold", name: "Royal Gold", palette: p("#3B0A2A", "#5A1238", "#4A0E31", "#FFEFC9", "#E3BF86", "#F2B632", "#FFD97A", "#E0507F"), font: "elegant", pattern: "jaali", frame: "double", effect: "sparkle" },
  { key: "minimal-elegant", name: "Minimal Elegant", palette: p("#E9EDEF", "#F6F7F8", "#FFFFFF", "#1C2B33", "#5B6C76", "#2F6F6B", "#B9CFCC", "#C98B5E"), font: "elegant", pattern: "none", frame: "line", effect: "none" },
  { key: "cute-cartoon", name: "Cute Cartoon", palette: p("#FFF0A8", "#BDF2DC", "#FFFFFF", "#34204F", "#6D5B87", "#FF6F61", "#FFC83D", "#18A999"), font: "playful", pattern: "dots", frame: "thick", effect: "balloons" },
  { key: "retro", name: "Retro", palette: p("#F7C98B", "#F2A65A", "#FFF3DC", "#43211A", "#81523F", "#C8402F", "#E9A21F", "#1F7A78"), font: "festive", pattern: "rays", frame: "thick", effect: "none" },
  { key: "neon-party", name: "Neon Party", palette: p("#1B0B3B", "#30105E", "#260F4C", "#F7EEFF", "#C3A9EE", "#FF3EA5", "#3DE8FF", "#FFE14A"), font: "playful", pattern: "confetti", frame: "glow", effect: "confetti" },
  { key: "floral", name: "Floral", palette: p("#DDF0DC", "#FCE4E1", "#FFFDFB", "#25432F", "#5B7862", "#D4526E", "#F3A6A0", "#4E9B63"), font: "calligraphy", pattern: "flowers", frame: "scallop", effect: "petals" },
  { key: "festive-traditional", name: "Festive Traditional", palette: p("#FF9F1C", "#F9623E", "#FFF7E3", "#5C1220", "#8F4B3E", "#C6173B", "#F7A400", "#128277"), font: "festive", pattern: "rangoli", frame: "toran", effect: "marigold" },
  { key: "modern-luxury", name: "Modern Luxury", palette: p("#12312E", "#0C2422", "#173D39", "#F2F4EC", "#A9C6BE", "#D9B36C", "#EBD6A6", "#6FC3B0"), font: "clean", pattern: "none", frame: "line", effect: "sparkle" },
  { key: "anime-inspired", name: "Anime Inspired", palette: p("#A9DBFF", "#FFC9E3", "#FFFFFF", "#232A66", "#5F67A0", "#F2508B", "#7FB8FF", "#FFCE45"), font: "clean", pattern: "speed", frame: "thick", effect: "petals" },
  { key: "monsoon-letter", name: "Monsoon Letter", palette: p("#BFD3E6", "#D9E4EC", "#FAFCFF", "#1F3350", "#58708D", "#2D6CB5", "#8FB6DC", "#E0705A"), font: "handwritten", pattern: "lines", frame: "tape", effect: "none" },
  { key: "crescent-night", name: "Crescent Night", palette: p("#0F2B46", "#123F55", "#14364F", "#FBF4DF", "#B9CCD3", "#F0C45C", "#5FC6B2", "#F3E3AE"), font: "elegant", pattern: "stars", frame: "arch", effect: "stars" },
  { key: "winter-pine", name: "Winter Pine", palette: p("#184A3A", "#0F3529", "#FFFBF2", "#143A2D", "#4F6F62", "#C22A35", "#E5B344", "#2E7D5B"), font: "festive", pattern: "snow", frame: "double", effect: "snow" },
  { key: "quiet-lotus", name: "Quiet Lotus", palette: p("#F6E6EE", "#E4E9F7", "#FFFDFE", "#3B2B55", "#6F6189", "#A8487C", "#E7B4CB", "#5E7DBB"), font: "calligraphy", pattern: "none", frame: "line", effect: "glow" },
  { key: "green-field", name: "Green Field", palette: p("#CDE9A8", "#FFF0B5", "#FFFFF7", "#243F16", "#55713F", "#3F8F2F", "#F0B429", "#D1573B"), font: "playful", pattern: "dots", frame: "plain", effect: "none" },
];

/** Palettes can be mixed with any theme's frame, pattern and type. */
export const PALETTES: { key: string; name: string; palette: Palette }[] = THEMES.map((t) => ({ key: t.key, name: t.name, palette: t.palette }));

export const FONTS: { key: string; name: string; display: string; body: string; indic: boolean }[] = [
  { key: "playful", name: "Playful", display: "'Baloo 2'", body: "'Mukta'", indic: true },
  { key: "clean", name: "Clean", display: "'Mukta'", body: "'Mukta'", indic: true },
  { key: "elegant", name: "Elegant", display: "'Rozha One'", body: "'Mukta'", indic: true },
  { key: "festive", name: "Festive", display: "'Yatra One'", body: "'Mukta'", indic: true },
  { key: "calligraphy", name: "Calligraphy", display: "'Amita'", body: "'Mukta'", indic: true },
  { key: "handwritten", name: "Handwritten", display: "'Kalam'", body: "'Kalam'", indic: true },
  { key: "script", name: "Love script", display: "'Dancing Script', 'Amita'", body: "'Mukta'", indic: false },
];

export const EFFECTS = [
  { value: "none", label: "Still" }, { value: "confetti", label: "Confetti" }, { value: "hearts", label: "Hearts" },
  { value: "petals", label: "Petals" }, { value: "marigold", label: "Marigolds" }, { value: "balloons", label: "Balloons" },
  { value: "snow", label: "Snow" }, { value: "stars", label: "Stars" }, { value: "sparkle", label: "Sparkle" }, { value: "glow", label: "Soft glow" },
];
export const REFLECTIVE_EFFECTS = ["none", "glow", "stars", "petals"];

export const MUSIC = [
  { value: "none", label: "No music" }, { value: "musicbox", label: "Music box" }, { value: "calm", label: "Calm" },
  { value: "bright", label: "Bright" }, { value: "festive", label: "Festive" },
];
