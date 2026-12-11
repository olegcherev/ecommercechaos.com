export interface SlackPackPageCopy {
  subtitle: string;
  installHtml: string;
  license: string;
}

const DEFAULT_SUBTITLE =
  '17 free cut-paper character reactions — 10 animated GIFs + 7 static PNGs, all Slack-ready at 128×128 px and under 128 KB.';

const DEFAULT_LICENSE =
  'Free to use in your Slack or Discord workspace — from eCommerce Chaos.';

const DEFAULT_INSTALL_HTML = `<h2>How to add to Slack</h2>
<ol>
<li>Open your Slack workspace → click the workspace name → <strong>Tools &amp; settings</strong> → <strong>Customize workspace</strong>.</li>
<li>Open the <strong>Emoji</strong> tab and choose <strong>Add Custom Emoji</strong>.</li>
<li>Upload the GIF or PNG and paste the matching <code>:shortcode:</code> (e.g. <code>:ecc-panic:</code>).</li>
</ol>
<p>They also work in Discord — upload each file as a custom emoji in Server Settings → Emoji.</p>`;

function stripTags(html: string): string {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

/**
 * Parses MainContent from the Google Sheets pages row into page sections.
 */
export function parseSlackPackContent(mainContent?: string | null): SlackPackPageCopy {
  const html = String(mainContent || '').trim();
  if (!html) {
    return {
      subtitle: DEFAULT_SUBTITLE,
      installHtml: DEFAULT_INSTALL_HTML,
      license: DEFAULT_LICENSE,
    };
  }

  const subtitleMatch = html.match(
    /<p[^>]*class=["'][^"']*slack-pack-subtitle[^"']*["'][^>]*>([\s\S]*?)<\/p>/i
  );
  const licenseMatch = html.match(
    /<p[^>]*class=["'][^"']*slack-pack-license[^"']*["'][^>]*>([\s\S]*?)<\/p>/i
  );

  let installHtml = html
    .replace(subtitleMatch?.[0] || '', '')
    .replace(licenseMatch?.[0] || '', '')
    .trim();

  // Drop a leading empty paragraph leftovers
  installHtml = installHtml.replace(/^(?:\s*<p>\s*<\/p>\s*)+/i, '').trim();

  return {
    subtitle: subtitleMatch ? stripTags(subtitleMatch[1]) : DEFAULT_SUBTITLE,
    installHtml: installHtml || DEFAULT_INSTALL_HTML,
    license: licenseMatch ? stripTags(licenseMatch[1]) : DEFAULT_LICENSE,
  };
}
