# Vide styling for Regan.ng

The reference is the running Vide 0.3.4 app, especially its Export settings, and the current drawing code in `crates/vide/src/ui.rs` and `ui/settings.rs`. [ArtCraft](https://getartcraft.com/) supplies the broader idea of numbered sections and a repeated grid. Vide determines the typography, colors, controls and spacing.

- Use the bundled JetBrains Mono variable font throughout. Apply uppercase in CSS so authored text, URLs and form submissions keep their original case.
- Follow the settings pane's hierarchy. A small gray number and slash precede each section label. A one-pixel rule fills the space after it. Use larger type for the name and page headings and comfortable line spacing for long passages.
- Use square corners throughout. Group related controls and rows with shared edges. Align to a 4px spacing scale, usually 12–20px inside panels.
- Use the canvas `#121316`, panels `#101014`, inset controls `#060607` and hover fill `#1f1f24`. Rules are `#2c2c30` or `#54545a`. Omit shadows, blur, grain and glows.
- Use white for headings, `#f2f1ee` for primary text, `#a0a09e` and `#86868a` for secondary labels. Reserve violet `#9333ea` for focus and selection.
- Use `#f6f6f4` with `#0b0b0c` text for primary actions and selected segments. Darken to `#cecdca` on hover. Vide's landing action spans its panel with the label on the left and the arrow on the right.
- Give pointer hover and keyboard focus the same feedback. Fade colors over 150ms and allow 220ms for underlines, arrows and the mobile menu. Keep panel edges and text stationary. Respect reduced motion.
- Center controls by the visible capital letters. Align dates and row numbers to the first line of their title. Check the large name's left edge against the introduction label and paragraph.
- Preserve the intro and portrait, three information panels, about section, work history and projects in order. Use original media.

## Project navigation

Each entry in `src/data/projects.ts` builds a detail page at `/projects/<id>/`. Keep IDs unique and stable. The home page shows the first six previews at `/#projects`. Additional groups build at `/projects/page/2/` and onward. The page size and links are in `src/lib/projects.ts`. Use a video poster for lightweight previews when available.

Projects and reviews use the same navigation cards in `src/components/Pager.astro`. Projects show “← Previous” and “Next →” above the neighboring titles. Reviews use “← Older” and “Newer →”.
