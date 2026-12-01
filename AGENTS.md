# PN Mart --- Frontend Design and Implementation Rules

## Project goal

Build a distinctive, premium grocery e-commerce experience for **PN
Mart**, using the approved homepage mockup as the visual direction. The
result should feel like a thoughtful, premium Indian grocery brand---not
a generic marketplace or default Shopify template.

The reference direction is: - Warm ivory / soft off-white surfaces -
Deep forest green for primary actions, navigation accents, and the
footer - Elegant editorial serif headlines paired with clean, highly
readable sans-serif UI text - Large, appetizing, high-quality grocery
photography - Calm spacing, clear hierarchy, subtle borders, and
restrained shadows - Friendly, trustworthy, modern Indian grocery-store
personality

If the reference image is available in the project, inspect it before
implementation. Suggested project location:
`design-reference/pn-mart-homepage.png`

Do not invent a different visual direction. Use the reference as the
source of truth while adapting it responsively.

## First steps --- inspect before changing

1.  Inspect the existing repository, package files, routes, components,
    styling system, and available assets.
2.  Identify the current framework and follow the existing architecture.
    Do not migrate frameworks or replace working infrastructure.
3.  Reuse existing product data, categories, cart logic, authentication,
    APIs, and design assets wherever possible.
4.  Before editing, summarize the implementation plan and identify any
    missing assets or functionality.
5.  Do not delete existing working features simply to match the mockup.

## Brand and design system

### Color palette

Use CSS variables or the project's existing token system. Suggested
starting values:

-   `--color-forest`: `#123D2B` --- primary brand green
-   `--color-forest-deep`: `#09291D` --- deep green / footer
-   `--color-forest-soft`: `#E8F0E9` --- soft green surfaces
-   `--color-ivory`: `#F8F6F0` --- primary warm background
-   `--color-paper`: `#FFFFFF` --- cards and clean content surfaces
-   `--color-ink`: `#202720` --- primary text
-   `--color-muted`: `#777D75` --- secondary text
-   `--color-border`: `#E8E4DA` --- subtle dividers and borders
-   `--color-sale`: `#B94B3C` --- restrained sale accent only

Avoid using bright green as the dominant color. Avoid excessive
gradients, glassmorphism, neon colors, heavy shadows, and unnecessary
rounded-pill UI.

### Typography

-   Use an editorial serif for large hero and section headlines.
-   Use a modern sans-serif for navigation, descriptions, product
    information, buttons, and forms.
-   Establish a consistent type scale and readable line heights.
-   Keep headings confident and concise; do not make every text element
    oversized.
-   Use available project fonts if they fit. Otherwise use suitable
    web-safe/system fallbacks or add a font only if the project already
    permits external font loading.

### Layout and components

-   Use a consistent centered content container with generous desktop
    gutters.
-   Keep section spacing consistent and avoid cramped layouts.
-   Use subtle 1px borders and soft shadows only where they improve
    separation.
-   Product imagery should have consistent aspect ratios and object-fit
    behavior.
-   Keep interactive targets comfortably sized and keyboard accessible.
-   Prefer reusable components over duplicated markup.

## Homepage structure

Implement the homepage in this order, following the reference
composition.

### 1. Announcement bar

A slim deep-forest-green strip at the top. Include concise delivery
messaging such as free delivery above the configured order threshold and
pan-India delivery, if those claims are valid for the business. Do not
hardcode an unverified offer as a real business promise.

### 2. Main header

-   PN Mart logo / wordmark on the left
-   Prominent product and category search field
-   Account / sign-in action
-   Cart icon with live item count and cart total where available
-   Clean white or ivory background with subtle bottom border
-   Header should remain usable on mobile; collapse secondary navigation
    appropriately

Use the existing logo asset if available. Do not recreate or distort an
existing logo.

### 3. Category navigation

A clear category entry point and horizontal navigation for key
categories, such as: - All Products - Fresh Produce - Grains, Rice &
Pulses - Cold-Pressed Oils & Ghee - Dairy, Eggs & Bakery - Spices & Raw
Honey - Offers

Use the actual categories present in the store data. Do not create dead
links.

### 4. Hero section

Create a strong, spacious two-column hero: - Left: small uppercase
eyebrow, large serif headline, short supporting copy, primary and
secondary CTA buttons - Right: large, high-quality image of fresh
vegetables / produce in a natural market setting - Add a compact trust /
delivery message over the image only if it remains legible and does not
obscure the subject - Under the copy, show a short row of trust benefits
with simple line icons, if supported by the existing icon library

Suggested headline: **"Good groceries. Better living."**

Suggested supporting copy: "Handpicked everyday essentials and gourmet
foods, delivered fresh to your doorstep."

Primary CTA: "Shop Fresh Groceries" Secondary CTA: "Browse Categories"

Use a real project asset or a properly licensed / generated image. Do
not use broken image URLs or unrelated placeholder imagery.

### 5. Category shortcuts

Show a horizontal category strip with attractive image thumbnails or
illustrations, category names, and optional item counts when those
counts are real. Categories should be easy to scan and tap. On smaller
screens, allow horizontal scrolling without breaking the page.

### 6. Best sellers / customer favorites

-   Use a clear editorial section heading and a "View all products" link
-   Display a responsive product grid or horizontal carousel
-   Product cards should include consistent product images, category
    label, product name, current price, optional original price, and a
    restrained badge such as Bestseller, Fresh, or Sale when accurate
-   Include an "Add to Cart" action where cart functionality exists
-   Show meaningful loading, empty, and error states
-   Do not invent product names, prices, ratings, discounts, stock, or
    badges

Use real product data from the existing backend or seed data. If the
project currently has no product API, use clearly identifiable temporary
local mock data and keep it isolated so it can be replaced.

### 7. Promotional collection panels

Create three visually distinct editorial promotion panels, inspired by
the reference: - Seasonal fresh produce - Cold-pressed oils / pure
goodness - Grains and pantry staples

Use different image compositions while keeping the same brand system.
All CTAs must navigate to real category or collection destinations. Do
not present unverified health, purity, sourcing, or discount claims as
facts.

### 8. Why shop with PN Mart

A compact trust-benefits section with simple icons and short
descriptions. Possible themes: - Carefully sourced products - Quality
and freshness - Reliable delivery - Secure payments - Easy returns /
customer support

Only promise services that the business actually provides. Keep claims
configurable or omit unsupported ones.

### 9. Newsletter section

Use a warm, editorial newsletter block with a concise heading, one-line
explanation, email input, and subscribe action. Validate the email and
provide clear success/error feedback. Connect it to an existing
subscription endpoint if one exists; otherwise make the UI state
explicit and do not pretend a subscription was saved.

### 10. Footer

Use a deep forest-green footer with: - PN Mart brand / short
description - Shop category links - Customer service links - About /
policy links - Contact information only when supplied by the project -
Social links only when real URLs are available - Copyright line

Do not invent phone numbers, email addresses, office addresses, social
handles, app-store links, or legal policy URLs.

## Product card behavior

-   Entire card should not accidentally trigger conflicting actions.
-   Product image and title should navigate to the product detail page
    if one exists.
-   Add-to-cart should update the real cart state and provide feedback.
-   Disable or clearly label unavailable products.
-   Display prices in Indian Rupees using consistent formatting.
-   Show original price only when a genuine comparison price exists.
-   Avoid fake countdowns, fake scarcity, and fake review counts.

## Responsive behavior

Design mobile-first and verify at common widths: - Mobile: 360--430px -
Tablet: 768px - Desktop: 1280px and wider

On mobile: - Collapse the desktop navigation into a usable menu or
category drawer. - Keep search, account, and cart access discoverable. -
Stack the hero with a strong image and readable copy. - Use horizontally
scrollable category/product rows only where appropriate. - Prevent
horizontal page overflow. - Ensure product cards remain readable and
tappable.

## Accessibility and quality

-   Use semantic landmarks, headings, buttons, links, and form labels.
-   Provide meaningful alt text for informative images; decorative
    images should not create noise for screen readers.
-   Ensure keyboard navigation and visible focus states.
-   Maintain sufficient text/background contrast.
-   Respect reduced-motion preferences.
-   Do not rely on color alone to communicate sale, availability, or
    errors.
-   Optimize image sizes and use lazy loading below the fold.
-   Avoid layout shifts by reserving image dimensions.

## Engineering constraints

-   Follow the repository's existing framework, routing, component
    patterns, linting, and formatting.
-   Do not introduce a new UI library or dependency unless necessary;
    explain the reason first.
-   Keep business logic separate from presentation.
-   Reuse existing API clients and state management.
-   Do not hardcode secrets, credentials, or private endpoints.
-   Do not break admin pages, product detail pages, checkout,
    authentication, or existing routes.
-   Keep components small, typed where the project supports TypeScript,
    and easy to maintain.
-   Do not use emojis as substitutes for interface icons.
-   Avoid excessive animation. Use subtle hover/focus transitions only;
    support reduced motion.

## Implementation workflow

1.  Audit the current homepage and identify reusable components and data
    sources.
2.  Establish or map the design tokens.
3.  Build the header and navigation.
4.  Build the hero and category shortcuts.
5.  Build reusable product cards and product collections.
6.  Build promotional panels, trust section, newsletter, and footer.
7.  Wire every visible interaction to real functionality or clearly mark
    it as a non-functional placeholder.
8.  Test desktop, tablet, and mobile layouts.
9.  Run the project's lint, type-check, and build commands where
    available.
10. Fix regressions and summarize files changed, functionality
    completed, and any remaining backend/data dependencies.

## Definition of done

The homepage is complete only when: - It clearly follows the PN Mart
premium ivory-and-forest-green visual direction. - It looks intentional
and polished rather than like a generic template. - It uses real project
data and assets wherever available. - Every visible link and button has
a meaningful action or is explicitly identified as pending. - Cart,
search, and newsletter interactions behave honestly and predictably. -
It works without horizontal overflow on mobile, tablet, and desktop. -
Existing routes and features remain intact. - The project passes its
available checks/build.

## Important instruction to the coding agent

Do not stop after producing a static visual. Implement the homepage in
the existing application, preserve working functionality, and verify it
in the browser. If the supplied reference image and existing application
behavior conflict, preserve correct business functionality while
matching the visual direction as closely as possible.
