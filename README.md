# Satellites - Multi-Site Static Site Generator

A system for generating multiple Next.js static sites from Google Sheets content. Each site is managed independently with its own configuration and content sources.

## Project Structure

```
satellites/              # Project root
├── scripts/             # Root-level sync scripts
│   ├── sync.ts         # Main sync script
│   ├── create-site.ts  # Site creation script
│   ├── generate-layouts.ts  # Layout generator
│   └── utils/          # Utility functions
│       ├── sheets-fetcher.ts
│       ├── content-processor.ts
│       ├── config-loader.ts
│       ├── generate-sitemap.ts
│       └── generate-redirects.ts
├── cherevatyy.com/     # Site directories (directly in root)
│   ├── site-config.json  # Site configuration
│   ├── data/             # Synced content (JSON files)
│   ├── app/              # Next.js app directory
│   ├── components/       # React components
│   └── lib/              # Site-specific utilities
├── cart2cart.net/      # Another site
│   └── ...
└── package.json        # Root package.json for scripts
```

## Setup

### 1. Install Dependencies

At the root level:

```bash
npm install
```

For each site (e.g., `satellites/cherevatyy.com/`):

```bash
cd satellites/cherevatyy.com
npm install
```

## Scripts Overview

All scripts are run from the project root directory:

### `npm run sync`
Syncs content from Google Sheets for all sites.

```bash
npm run sync
```

### `npm run sync:site [site-name]`
Syncs content for a specific site.

```bash
npm run sync:site cherevatyy.com
npm run sync:site cart2cart.net
```

**What it does:**
1. Reads `site-config.json` for the site
2. Fetches data from all configured Google Sheets
3. Saves JSON files to `[site-name]/data/`
4. Generates XML sitemap (`public/sitemap.xml`)
5. Generates `robots.txt` (`public/robots.txt`)
6. Generates `_redirects` file for www to non-www redirects
7. Auto-generates layout components

### `npm run create-site [site-name]`
Creates a new site from the template.

```bash
npm run create-site example.com
```

**What it does:**
1. Creates `[site-name]/` directory
2. Copies complete template structure:
   - All Next.js app components
   - Dark theme styling
   - Header/Footer components
   - ContentDisplay with pagination support
   - Pagination component
   - Breadcrumbs with Schema.org markup
   - Contact form with spam protection
   - All utility functions
3. Creates basic `site-config.json`
4. Auto-generates layout components
5. Creates `data/` directory

### `npm run generate-layouts [site-name]`
Manually generates layout components for a site.

```bash
npm run generate-layouts cherevatyy.com
```

**When to use:**
- After adding new content types to `site-config.json`
- If layout files are missing or corrupted

## Creating a New Site

### Step 1: Create the Site

```bash
npm run create-site example.com
```

This creates the site structure with all necessary files.

### Step 2: Configure the Site

Edit `example.com/site-config.json`:

```json
{
  "siteName": "Example Site",
  "siteDomain": "example.com",
  "spreadsheetId": "YOUR_SPREADSHEET_ID",
  "sheets": [
    {
      "name": "pages",
      "gid": "0",
      "layout": "default",
      "itemsPerPage": 12
    },
    {
      "name": "products",
      "gid": "123456789",
      "layout": "products",
      "itemsPerPage": 9
    },
    {
      "name": "blogposts",
      "gid": "987654321",
      "layout": "blogposts",
      "itemsPerPage": 6
    }
  ]
}
```

**Configuration Fields:**
- `siteName`: Display name for the site
- `siteDomain`: Domain name (used for sitemap, breadcrumbs, redirects)
- `spreadsheetId`: Google Sheets spreadsheet ID (same for all sheets)
- `sheets`: Array of content type configurations
  - `name`: Content type name (becomes JSON filename in `data/`)
  - `gid`: Google Sheet tab ID (unique per sheet)
  - `layout`: Layout component name (auto-generated)
  - `itemsPerPage`: (Optional) Number of items per page for pagination

### Step 3: Find Spreadsheet ID and GID

1. **Spreadsheet ID**: Found in the URL (same for all sheets):
   ```
   https://docs.google.com/spreadsheets/d/SPREADSHEET_ID/edit#gid=GID
   ```

2. **GID (Sheet ID)**: Found in the URL after `gid=`, or:
   - Click on different sheet tabs in your spreadsheet
   - The GID changes in the URL for each sheet
   - Right-click on the sheet tab → "Copy link" to get the GID
   - Each content type (sheet) has its own GID

### Step 4: Sync Content

```bash
npm run sync:site example.com
```

This fetches content from Google Sheets and saves it to `example.com/data/`.

### Step 5: Install Site Dependencies

```bash
cd example.com
npm install
```

### Step 6: Start Development

```bash
npm run dev
```

Visit `http://localhost:3000` to see your site.

## Updating Content

### Sync from Google Sheets

To update content from Google Sheets:

```bash
# Sync all sites
npm run sync

# Sync a specific site
npm run sync:site cherevatyy.com
```

**Important:** Make sure your Google Sheet is **published to the web** (File → Share → Publish to web) for the public export URL to work.

### Content Status

Only rows with `Status: Published` will appear on the site. Use other statuses (e.g., "Draft", "Archived") to hide content without deleting it.

### After Syncing

After syncing, you may need to:
1. Rebuild the site: `cd [site-name] && npm run build`
2. Restart dev server if running: Stop and run `npm run dev` again

## Configuration (site-config.json)

### Basic Structure

```json
{
  "siteName": "Site Name",
  "siteDomain": "example.com",
  "spreadsheetId": "YOUR_SPREADSHEET_ID",
  "sheets": [
    {
      "name": "pages",
      "gid": "0",
      "layout": "default",
      "itemsPerPage": 12
    }
  ]
}
```

### Adding Content Types

Add new content types by adding entries to the `sheets` array:

```json
{
  "sheets": [
    {
      "name": "pages",
      "gid": "0",
      "layout": "default",
      "itemsPerPage": 12
    },
    {
      "name": "blogposts",
      "gid": "123456789",
      "layout": "blogposts",
      "itemsPerPage": 6
    },
    {
      "name": "products",
      "gid": "987654321",
      "layout": "products",
      "itemsPerPage": 9
    }
  ]
}
```

After adding new content types:
1. Run `npm run sync:site [site-name]` to fetch content
2. Layouts are auto-generated
3. Content appears in the site hierarchy

### Pagination Configuration

Set `itemsPerPage` for any content type to enable pagination:

```json
{
  "sheets": [
    {
      "name": "blogposts",
      "gid": "123",
      "layout": "blogposts",
      "itemsPerPage": 6  // Shows 6 posts per page
    }
  ]
}
```

- If `itemsPerPage` is not set or is `null`, all items are shown on one page
- Pagination uses route-based URLs: `/blog/page/2`, `/blog/page/3`, etc.
- Page 1 uses the base path: `/blog`
- Up to 10 pagination pages are generated statically

## Pagination

Pagination automatically works for any content type that has `itemsPerPage` configured in `site-config.json`.

### How It Works

1. **Configuration**: Set `itemsPerPage` in `site-config.json` for a content type
2. **Automatic Detection**: The system detects when a page has children and checks if pagination is configured
3. **Content Type Detection**: Pagination uses the children's content type (not the parent page's type)
   - Example: `/blog` page might be type "pages", but its children are "blogcategories"
   - Pagination config is looked up based on "blogcategories" type
4. **URL Structure**: Uses route-based pagination:
   - Page 1: `/blog`
   - Page 2: `/blog/page/2`
   - Page 3: `/blog/page/3`
5. **Static Generation**: All pagination pages are generated at build time (up to 10 pages per listing)

### Example

With 3 blog categories and `itemsPerPage: 1`:
- Page 1 (`/blog`): Shows category 1
- Page 2 (`/blog/page/2`): Shows category 2
- Page 3 (`/blog/page/3`): Shows category 3

### Pagination Controls

The pagination component shows:
- Previous/Next buttons
- Page numbers with ellipsis for large ranges
- Current page highlighting
- Responsive design with glassmorphism styling

## Google Sheets Format

Your Google Sheets should have the following columns (first row is headers):

### Required Columns

- `PageSlug` - URL path (e.g., `/`, `about`, `blog/post-1`)
- `Status` - Must be "Published" for pages to appear
- `ParentPageSlug` - Parent page slug (empty or "/" for root pages)

### Common Columns

- `PublishDate` - Publication date
- `UpdateDate` - Last update date
- `MetaTitle` - SEO title
- `Meta Description` - SEO description
- `Robots Meta Tag` - Robots directive
- `Canonical URL` - Canonical URL
- `Schema Type` - Schema.org type
- `Primary Keyword` - Primary SEO keyword
- `Secondary Keywords` - Secondary SEO keywords
- `PageTitle` - Page display title
- `MainContent` - Main content (supports HTML)
- `AuthorName` - Author name (for blog posts)
- `Category` - Category (legacy, use ParentPageSlug instead)
- `Tags` - Tags (comma-separated)

**Additional columns** can be added for any content type - they will all be displayed on the page.

## Features

### Dynamic Breadcrumbs

- Automatically generated based on page hierarchy
- Includes Schema.org JSON-LD markup for SEO
- Works for all content types dynamically
- Shows full navigation path from home to current page

### Contact Form

- Available on `/contact` page
- Includes spam protection:
  - Honeypot field
  - Time-based validation
  - Rate limiting
  - Pattern detection
- Styled with glassmorphism effects

### SEO Features

- **Sitemap**: Auto-generated `sitemap.xml` with all published pages
- **Robots.txt**: Auto-generated with sitemap reference
- **Meta Tags**: Supports meta title, description, robots, canonical URL
- **Schema.org**: BreadcrumbList markup for breadcrumbs
- **Structured Data**: Ready for additional schema types

### Redirects

- **www to non-www**: Automatically configured via `_redirects` file
- Generated during sync for each site
- Cloudflare Pages compatible

### Dark Mode

- Full dark mode support via Tailwind CSS
- Toggle available in header
- Persistent preference via localStorage

## Deployment

### Cloudflare Pages

For Cloudflare Pages deployment, configure the following:

**Build command:**
```bash
npm install && npm run sync:site [site-name] && cd [site-name] && npm install && npm run build
```

**Build output directory:**
```
[site-name]/out
```

**Root directory:**
```
[site-name]
```

**Example for `cart2cart.net`:**

**Build command:**
```bash
npm install && npm run sync:site cart2cart.net && cd cart2cart.net && npm install && npm run build
```

**Build output directory:**
```
cart2cart.net/out
```

**Root directory:**
```
cart2cart.net
```

**Build comments:**
- The build command installs root dependencies, syncs content, installs site dependencies, and builds the static site
- The output directory contains the static Next.js export
- Make sure to set the root directory to the site directory (not the project root)

### Build Process

1. **Root dependencies**: Installs root-level packages needed for sync scripts
2. **Content sync**: Fetches latest content from Google Sheets
3. **Site dependencies**: Installs site-specific Next.js dependencies
4. **Build**: Generates static site in `out/` directory

### Post-Deployment

After deployment:
- Sitemap is available at `/sitemap.xml`
- Robots.txt is available at `/robots.txt`
- www to non-www redirects work automatically
- All static pages are pre-rendered

## How It Works

### Content Hierarchy

Pages are organized hierarchically using `PageSlug` and `ParentPageSlug`:

- Root pages: `ParentPageSlug` is empty or "/"
- Child pages: `ParentPageSlug` points to parent's `PageSlug`

Example:
```
/ (root)
├── /about (child of /)
├── /blog (child of /)
│   ├── /blog/industry-news (child of /blog)
│   └── /blog/guides (child of /blog)
└── /contact (child of /)
```

### Routing

- Root page (`/`): `app/page.tsx`
- Dynamic pages: `app/[...slug]/page.tsx`
- All routes are statically generated at build time
- Pagination routes: `/[path]/page/[number]`

### Navigation

The header automatically builds navigation from the page hierarchy. Root-level pages appear in the main navigation.

### Content Display

Each page displays:
1. Breadcrumbs (if not root page)
2. Page title (`PageTitle`)
3. Main content (`MainContent`) with HTML support
4. All fields in a details section
5. Child pages listing (if any, with pagination if configured)
6. Contact form (if page slug is `/contact`)

### Content Types

All content types are merged into a single hierarchy. The `name` field determines the JSON filename in the `data/` directory. Each sheet in your spreadsheet has its own GID.

## Customization

### Styling

Edit `tailwind.config.js` in each site directory to customize:
- Colors (primary, secondary, accent, neutral)
- Typography
- Spacing
- Dark mode colors

Global styles are in `app/globals.css`.

### Components

- `components/Header.tsx` - Navigation header with mobile menu
- `components/Footer.tsx` - Footer with copyright and links
- `components/ContentDisplay.tsx` - Page content renderer with pagination
- `components/Pagination.tsx` - Pagination controls
- `components/ContactForm.tsx` - Contact form with spam protection

### Layouts

Layouts are automatically generated based on content types defined in `site-config.json`. Each content type (sheet) can specify a `layout` field:

```json
{
  "sheets": [
    {
      "name": "pages",
      "gid": "0",
      "layout": "default"
    },
    {
      "name": "platforms",
      "gid": "123",
      "layout": "platform"
    }
  ]
}
```

**Automatic Layout Generation:**

1. Run `npm run sync:site [site-name]` - layouts are generated automatically after syncing
2. Or manually: `npm run generate-layouts [site-name]`
3. Layouts are created in `components/layouts/` directory
4. Each layout is a React component that wraps page content
5. The system automatically selects the correct layout based on content type

**Customizing Layouts:**

1. Edit the generated layout files in `components/layouts/[layout-name].tsx`
2. Customize styling, structure, or add content-type-specific features
3. Layouts receive `children` (page content) and `page` (page data) as props

## Troubleshooting

### "Failed to fetch sheet"

- Ensure the Google Sheet is published to the web (File → Share → Publish to web)
- Check that the Spreadsheet ID and GID are correct
- Verify the sheet has data and headers in the first row
- Make sure the sheet is accessible publicly

### "Page not found" after build

- Make sure you've synced content before building (`npm run sync:site [site-name]`)
- Check that pages have `Status: Published`
- Verify `PageSlug` values are correct
- Ensure the page exists in the data files (`[site-name]/data/*.json`)

### Navigation not showing

- Ensure root pages have `ParentPageSlug` empty or "/"
- Check that pages have `Status: Published`
- Verify `PageTitle` is set for display
- Check that pages are in the correct JSON files

### Pagination not working

- Verify `itemsPerPage` is set in `site-config.json` for the content type
- Check that the content type name matches between config and data files
- Ensure children exist for the page
- Verify the page has more items than `itemsPerPage` value

### Build errors

- Make sure all dependencies are installed: `npm install` (root and site)
- Check that content is synced: `npm run sync:site [site-name]`
- Verify `site-config.json` is valid JSON
- Check for TypeScript errors: `cd [site-name] && npm run build`

## License

ISC
