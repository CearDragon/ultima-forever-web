# Middle-era Style Guide

Use the restored Middle-era pages as the visual reference for new Ultima Forever pages. For modern editorial content, follow the shared shell and article treatment used by [The Time of Legends](time-of-legends/index.html). The source of truth for the implementation is [`middle/css/stylesheet.css`](middle/css/stylesheet.css); use its existing rules rather than duplicating them in page-specific CSS.

## Color palette

| Role | Color | Use |
| --- | --- | --- |
| Outer frame and dark sections | `#000000` | Page surround, masthead/footer base, and navigation areas |
| Text on dark surfaces | `#ffffff` | Masthead/navigation text |
| Content backdrop | `#c3c3c3` | Base behind the illustrated content texture |
| Article/panel surface | `#dedede` | Main content panels and article cards |
| Panel border | `#8e8e8e` | Edges around panels |
| Body copy | `#5b5b5b` | Text on light content surfaces |
| Headings | `#3e3e3e` | Editorial headings |
| Link blue | `#155fb0` | Underlined links in editorial content |
| Navigation accent | `#b15654` | Active/hover navigation and history callout edge |
| Warm gold | `#e4bb3e` | Legacy highlight and footer links |
| History note | `#f0e9d8` | Warm, quiet background for archive/context notes |
| Fine divider | `#b2b2b2` | Rules below headings and source notes |

The `When are we?` era selector is a separate component in [`era-selector.css`](era-selector.css), not part of the original Middle palette. Keep its dark blue-gray surface (`#101821`), warm ivory text (`#e6e1d3`), and gold active/focus accent (`#e6c46a`) consistent when using that component.

## Typography

- Use **Aller** for headings and prominent navigation, with `Arial, sans-serif` as the fallback. The font is declared in the shared stylesheet and served locally from [`middle/fonts/aller_rg-webfont.woff`](middle/fonts/aller_rg-webfont.woff) (with a TrueType fallback at [`middle/fonts/aller_rg-webfont.ttf`](middle/fonts/aller_rg-webfont.ttf)).
- Use **Arial** for body copy. The archive base is `14px` with `19px` line-height; the modern article treatment uses a more open `1.6` line-height for readability.
- Keep the article heading hierarchy clear: `h1` scales from `28px` to `38px`, `h2` is `26px` on wider screens and `22px` on small screens, and `h3` is `18px` (or `17px` on small screens). The shared stylesheet already provides these sizes for `.faq-container`.

## Image library

Use the original local artwork and backgrounds below; do not replace them with remote image URLs or stretch the logo. Background images are intentionally composed for their page regions and should retain their positioning and repeat behavior from the shared stylesheet.

| Asset | Purpose |
| --- | --- |
| [`middle/images/header_bg.jpg`](middle/images/header_bg.jpg) | Dark Britannia/world-map masthead background, centered at the top |
| [`middle/images/header_logo.png`](middle/images/header_logo.png) | Ultima Forever brand mark; preserve its aspect ratio |
| [`middle/images/content_bg.jpg`](middle/images/content_bg.jpg) | Pale illustrated tile behind the content area |
| [`middle/images/footer_bg.jpg`](middle/images/footer_bg.jpg) | Dark character-art footer background |
| [`middle/images/about-aboutimg.jpg`](middle/images/about-aboutimg.jpg) | Legacy About-page illustration, positioned to the right of its panel |
| [`middle/images/about-charimg.png`](middle/images/about-charimg.png), [`middle/images/about-weepimg.png`](middle/images/about-weepimg.png), [`middle/images/about-virtueimg.png`](middle/images/about-virtueimg.png) | Character and virtue illustrations for relevant legacy content |
| [`middle/images/home-slider-1.jpg`](middle/images/home-slider-1.jpg)–[`middle/images/home-slider-10.jpg`](middle/images/home-slider-10.jpg) | Original screenshot/gallery sequence |

![Ultima Forever Middle-era logo](middle/images/header_logo.png)

## Page structure and responsive behavior

For a new editorial page, reuse the Middle-era stylesheet and the existing centered article panel. The paths below match the nested `time-of-legends/` page; adjust relative paths for pages at a different directory depth.

```html
<link rel="stylesheet" href="../middle/css/stylesheet.css">
<link rel="stylesheet" href="../era-selector.css">

<header id="headerabout">
  <div class="logo"><img src="../middle/images/header_logo.png" alt="Ultima Forever Mobile RPG"></div>
</header>
<main id="contentbody">
  <article class="faq-container">
    <!-- Page content -->
  </article>
</main>
```

The shared `.faq-container` is centered, capped at `970px`, and uses a thin gray border with responsive padding. Keep content fluid: the stylesheet removes decorative panel imagery where needed on narrow screens and constrains images to the viewport. Test new layouts at both desktop and mobile widths; avoid fixed-width content that introduces horizontal scrolling.

## Before adding new styles

1. Check whether [`middle/css/stylesheet.css`](middle/css/stylesheet.css) or [`era-selector.css`](era-selector.css) already provides the needed layout or component.
2. Prefer the palette and local images in this guide; keep links underlined and headings semantically ordered.
3. If a new reusable visual token or component is needed, add it to the shared stylesheet and update this guide so future pages stay consistent.
