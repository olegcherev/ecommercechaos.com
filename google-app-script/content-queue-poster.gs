/**
 * =====================================================================================
 * | eCommerce Chaos Content Queue Poster                                                     |
 * =====================================================================================
 * Trigger-driven workflow:
 * - Reads sheet "Content Queue"
 * - Finds first row with Status = "Pending"
 * - Uses Gemini to generate a blog post + illustration prompts
 * - Generates 1-2 illustrations (Gemini Flash Image), saves to Drive
 * - Writes Illustrations (JSON), Published URL, Publish Date
 * - Sets Status = "Published"
 *
 * Script Properties required:
 * - GEMINI_API_KEY
 * Optional:
 * - DRIVE_FOLDER_ID (where to store generated illustrations)
 * - SITE_BASE_URL (default: https://ecommercechaos.com)
 *
 * Columns in Content Queue:
 * Task ID | Content Type | Status | Keyword | Inbound Link | Outbound Link | Task Added |
 * Prompt Customization | Illustrations | Published URL | Publish Date
 *
 * Content Type is treated as Blog Category (slug).
 * =====================================================================================
 */

const PL_CONFIG = {
  CONTENT_QUEUE_SHEET_NAME: 'Content Queue',
  BLOG_POSTS_SHEET_NAME: 'BlogPosts',
  STATUS_PENDING: 'Pending',
  STATUS_PUBLISHED: 'Published',
  SITE_BASE_URL: PropertiesService.getScriptProperties().getProperty('SITE_BASE_URL') || 'https://ecommercechaos.com',
  GEMINI_API_KEY: PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY'),
  // Align with google-app-script/internal-content-poster.gs
  DRIVE_FOLDER_ID: PropertiesService.getScriptProperties().getProperty('DRIVE_FOLDER_ID') || '1DN7ZAFy4EsqVXPpVJUHgdmJHo9ZZeTpg',
  GEMINI_TEXT_MODEL: 'gemini-3.6-flash',
  GEMINI_IMAGE_MODEL: 'gemini-3.1-flash-lite-image',
  DRIVE_IMAGE_THUMBNAIL_WIDTH: 755,
  MAX_CONTENT_CHARS: 45000,
  DEFAULT_PROMPT_CUSTOMIZATION:
    'Write an engaging, practical blog post for eCommerce Chaos (software solutions for business success). ' +
    'Be specific and actionable for business leaders, product teams, and operators. Include at least two <h2> sections. ' +
    'Use <ul>/<li> where appropriate. Avoid fluff and keep it concrete.'
};

const PL_LOG = '[eCommerce Chaos][ContentQueue]';

function pl_triggerRunOnePendingTask() {
  Logger.log(PL_LOG + ' START');
  try {
    pl_processOnePendingTask();
  } catch (e) {
    Logger.log(PL_LOG + ' ERROR: ' + e.toString());
  }
  Logger.log(PL_LOG + ' END');
}

function pl_processOnePendingTask() {
  if (!PL_CONFIG.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY not found in Script Properties.');
  }

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(PL_CONFIG.CONTENT_QUEUE_SHEET_NAME);
  if (!sheet) throw new Error('Sheet "' + PL_CONFIG.CONTENT_QUEUE_SHEET_NAME + '" not found.');

  const data = sheet.getDataRange().getValues();
  if (data.length < 2) {
    Logger.log(PL_LOG + ' No data rows.');
    return;
  }

  const headers = data[0].map(h => String(h).trim());
  const col = name => headers.indexOf(name);
  const statusIdx = col('Status');
  if (statusIdx === -1) throw new Error('Column "Status" not found.');

  const now = new Date();
  let rowIdx = -1;
  let row = null;

  for (let r = 1; r < data.length; r++) {
    const s = String(data[r][statusIdx] || '').trim();
    if (s.toLowerCase() !== PL_CONFIG.STATUS_PENDING.toLowerCase()) continue;
    rowIdx = r;
    row = data[r].slice();
    break;
  }

  if (rowIdx === -1) {
    Logger.log(PL_LOG + ' No Pending tasks.');
    return;
  }

  const task = pl_rowToTask(headers, row);
  Logger.log(PL_LOG + ' Processing Task ID=' + (task.taskId || '(none)') + ' row=' + (rowIdx + 1));

  // Ensure Task Added is set
  const taskAddedIdx = col('Task Added');
  if (taskAddedIdx !== -1 && (row[taskAddedIdx] == null || row[taskAddedIdx] === '')) {
    sheet.getRange(rowIdx + 1, taskAddedIdx + 1).setValue(now);
  }

  const generated = pl_generateBlogPostWithIllustrations(task);
  if (!generated || !generated.title || !generated.contentHtml) {
    throw new Error('Gemini generation returned empty result.');
  }

  const publishDate = pl_resolvePublishDate(task.publishDateValue);
  const categorySlug = pl_slugify(task.contentType || 'blog');
  const slug = pl_slugify(generated.title);
  const publishedUrl = PL_CONFIG.SITE_BASE_URL.replace(/\/$/, '') + '/blog/' + categorySlug + '/' + slug + '/';

  const illustrationItems = pl_generateAndStoreIllustrations(generated.illustrations, categorySlug, slug);
  const finalMainContent = pl_incorporateIllustrationsIntoHtml(generated.contentHtml, illustrationItems);

  pl_appendToBlogPostsSheet(ss, {
    categorySlug,
    pageSlug: slug,
    pageTitle: generated.title,
    mainContent: finalMainContent,
    keyword: task.keyword,
    publishedUrl,
    publishDate,
    illustrationsJson: JSON.stringify(illustrationItems, null, 2)
  });

  pl_writeTaskResult(sheet, headers, rowIdx, {
    status: PL_CONFIG.STATUS_PUBLISHED,
    illustrationsJson: JSON.stringify(illustrationItems, null, 2),
    publishedUrl: publishedUrl,
    publishDate: publishDate
  });

  Logger.log(PL_LOG + ' Published: ' + publishedUrl);
}

function pl_appendToBlogPostsSheet(ss, post) {
  const blogSheet = pl_getOrCreateBlogPostsSheet(ss);
  const headers = blogSheet.getRange(1, 1, 1, blogSheet.getLastColumn()).getValues()[0].map(h => String(h).trim());

  const metaDescription = pl_buildMetaDescription(post.mainContent);
  const tags = pl_buildTags(post.keyword, post.categorySlug);
  const featuredImage = pl_pickFeaturedImageFromIllustrationsJson(post.illustrationsJson);

  const rowData = {
    'PageSlug': post.pageSlug,
    'Status': 'Published',
    'PublishDate': post.publishDate,
    'UpdateDate': post.publishDate,
    'ParentPageSlug': post.categorySlug,
    'MetaTitle': post.pageTitle,
    'Meta Description': metaDescription,
    'Robots Meta Tag': 'index, follow',
    'Canonical URL': (function (u) { u = String(u || '').trim().replace(/\/+$/, ''); return u ? u + '/' : ''; })(post.publishedUrl),
    'Schema Type': 'BlogPosting',
    'Primary Keyword': post.keyword || '',
    'Secondary Keywords': '',
    'PageTitle': post.pageTitle,
    'MainContent': post.mainContent,
    'AuthorName': 'eCommerce Chaos Team',
    'Tags': tags,
    'Featured Image': featuredImage,
    'Illustrations': post.illustrationsJson || ''
  };

  const newRow = headers.map(h => (rowData[h] != null ? rowData[h] : ''));
  blogSheet.appendRow(newRow);
  Logger.log(PL_LOG + ' Appended post to BlogPosts: ' + post.pageTitle);
}

function pl_getOrCreateBlogPostsSheet(ss) {
  let sheet = ss.getSheetByName(PL_CONFIG.BLOG_POSTS_SHEET_NAME);
  if (sheet) return sheet;

  sheet = ss.insertSheet(PL_CONFIG.BLOG_POSTS_SHEET_NAME);
  const headers = [
    'PageSlug',
    'Status',
    'PublishDate',
    'UpdateDate',
    'ParentPageSlug',
    'MetaTitle',
    'Meta Description',
    'Robots Meta Tag',
    'Canonical URL',
    'Schema Type',
    'Primary Keyword',
    'Secondary Keywords',
    'PageTitle',
    'MainContent',
    'AuthorName',
    'Tags',
    'Featured Image',
    'Illustrations'
  ];
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  Logger.log(PL_LOG + ' Created BlogPosts sheet with headers.');
  return sheet;
}

function pl_buildMetaDescription(html) {
  const text = pl_stripHtml(String(html || '')).replace(/\s+/g, ' ').trim();
  if (!text) return '';
  return text.length > 160 ? text.substring(0, 157).trim() + '...' : text;
}

function pl_driveThumbnailUrl(fileId, width) {
  if (!fileId) return '';
  const w = width || PL_CONFIG.DRIVE_IMAGE_THUMBNAIL_WIDTH;
  return 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(String(fileId)) + '&sz=w' + encodeURIComponent(String(w));
}

function pl_escapeHtmlAttr(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function pl_buildTags(keyword, categorySlug) {
  const tags = [];
  const k = String(keyword || '').trim();
  const c = String(categorySlug || '').trim();
  if (c) tags.push(c);
  if (k) tags.push(k);
  tags.push('business software');
  tags.push('productivity');
  tags.push('software development');

  const seen = {};
  const cleaned = [];
  for (let i = 0; i < tags.length; i++) {
    const t = String(tags[i] || '').trim();
    if (!t) continue;
    const key = t.toLowerCase();
    if (seen[key]) continue;
    seen[key] = true;
    cleaned.push(t);
  }
  return cleaned.join(', ');
}

function pl_pickFeaturedImageFromIllustrationsJson(illustrationsJson) {
  if (!illustrationsJson) return '';
  try {
    const arr = JSON.parse(String(illustrationsJson));
    if (!Array.isArray(arr) || arr.length === 0) return '';
    const first = arr[0] || {};
    if (first.publicUrl) return String(first.publicUrl).trim();
    if (first.driveFileId) return pl_driveThumbnailUrl(first.driveFileId);
    if (first.driveUrl) return String(first.driveUrl).trim();
    return '';
  } catch (e) {
    return '';
  }
}

function pl_rowToTask(headers, row) {
  const get = name => {
    const i = headers.indexOf(name);
    return i >= 0 ? (row[i] != null ? row[i] : '') : '';
  };
  return {
    taskId: String(get('Task ID') || '').trim(),
    contentType: String(get('Content Type') || '').trim(),
    status: String(get('Status') || '').trim(),
    keyword: String(get('Keyword') || '').trim(),
    inboundLink: String(get('Inbound Link') || '').trim(),
    outboundLink: String(get('Outbound Link') || '').trim(),
    promptCustomization: String(get('Prompt Customization') || '').trim(),
    publishDateValue: get('Publish Date')
  };
}

function pl_resolvePublishDate(val) {
  if (val != null && val !== '') {
    const d = new Date(val);
    if (!isNaN(d.getTime())) return d;
  }
  return new Date();
}

function pl_writeTaskResult(sheet, headers, rowIdx, result) {
  const idx = name => headers.indexOf(name);
  const statusIdx = idx('Status');
  const illIdx = idx('Illustrations');
  const urlIdx = idx('Published URL');
  const dateIdx = idx('Publish Date');

  if (statusIdx !== -1) sheet.getRange(rowIdx + 1, statusIdx + 1).setValue(result.status || '');
  if (illIdx !== -1) sheet.getRange(rowIdx + 1, illIdx + 1).setValue(result.illustrationsJson || '');
  if (urlIdx !== -1) sheet.getRange(rowIdx + 1, urlIdx + 1).setValue(result.publishedUrl || '');
  if (dateIdx !== -1) sheet.getRange(rowIdx + 1, dateIdx + 1).setValue(result.publishDate || new Date());
}

function pl_generateBlogPostWithIllustrations(task) {
  const keyword = task.keyword;
  const inbound = task.inboundLink;
  const outbound = task.outboundLink;
  const category = task.contentType || '';
  const custom = task.promptCustomization || '';
  const instructions = custom || PL_CONFIG.DEFAULT_PROMPT_CUSTOMIZATION;

  const masterPrompt = [
    'You are a senior B2B tech writer for ecommercechaos.com.',
    '',
    'Write a blog post that targets the keyword while staying helpful and accurate for business readers.',
    '',
    'INPUTS:',
    '- Keyword: ' + keyword,
    '- Blog category (Content Type): ' + category,
    '- Inbound link (link to our relevant page where appropriate): ' + inbound,
    '- Outbound link (cite/mention as a helpful resource where appropriate): ' + outbound,
    '',
    'INSTRUCTIONS:',
    instructions,
    '',
    'Hard rules:',
    '- Output MUST be JSON only.',
    '- Content MUST be simple HTML only: <p>, <h2>, <h3>, <ul>, <li>, <strong>, <em>, <a>.',
    '- Include at least 2 <h2> sections.',
    '- Use the keyword naturally in the intro and in one subheading (if it fits).',
    '- Linking requirements (STRICT):',
    '  - You MUST include the Keyword as an <a> link EXACTLY TWO (2) times total in the contentHtml.',
    '  - Each time, the anchor text MUST be EXACTLY the Keyword string (no extra words, no different casing).',
    '  - Placement: Link #1 MUST be in the first <p> (opening paragraph). Link #2 MUST be in the last <p> (closing paragraph) of contentHtml.',
    '  - If BOTH Inbound link and Outbound link are provided:',
    '    - Link #1: <a href="INBOUND_URL">KEYWORD</a> (href must be EXACTLY the inbound URL).',
    '    - Link #2: <a href="OUTBOUND_URL">KEYWORD</a> (href must be EXACTLY the outbound URL).',
    '  - If ONLY one of the links is provided (inbound OR outbound):',
    '    - Use that provided URL for BOTH Keyword links (so the Keyword is linked twice to the same URL).',
    '  - Do not include any other <a> links in the contentHtml.',
    '  - CRITICAL: Do NOT use descriptive anchor text like "read more" or a page title. The anchor must be the Keyword EXACTLY.',
    '  - Required literal output examples (use the real values from INPUTS):',
    '    - <a href="' + inbound + '">' + keyword + '</a>',
    '    - <a href="' + outbound + '">' + keyword + '</a>',
    '- Avoid fluff and repetition.',
    '',
    'JSON schema:',
    '{',
    '  "title": "...",',
    '  "contentHtml": "<p>...</p>...",',
    '  "illustrations": [',
    '    {"scene_description":"...","alt_text":"..."}',
    '  ]',
    '}',
    '',
    'Illustrations rules:',
    '- Provide 1 or 2 illustrations. No text in the image.',
    '- Scenes should match the post topic (business tools, teams, workflows, dashboards, modern office settings).'
  ].join('\n');

  const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + PL_CONFIG.GEMINI_TEXT_MODEL + ':generateContent?key=' + PL_CONFIG.GEMINI_API_KEY;
  const payload = {
    contents: [{ parts: [{ text: masterPrompt }] }],
    generationConfig: { temperature: 0.4, maxOutputTokens: 8192, responseMimeType: 'application/json' }
  };

  let parsed = null;
  let lastErr = null;
  const maxTextAttempts = 3;
  for (let attempt = 1; attempt <= maxTextAttempts; attempt++) {
    try {
      Logger.log(PL_LOG + ' Gemini text attempt ' + attempt + '/' + maxTextAttempts);
      const resp = UrlFetchApp.fetch(url, { method: 'post', contentType: 'application/json', payload: JSON.stringify(payload), muteHttpExceptions: true });
      const code = resp.getResponseCode();
      const text = resp.getContentText();
      if (code !== 200) throw new Error('Gemini text error ' + code + ': ' + text);

      const outer = JSON.parse(text);
      const raw = outer && outer.candidates && outer.candidates[0] && outer.candidates[0].content && outer.candidates[0].content.parts && outer.candidates[0].content.parts[0] && outer.candidates[0].content.parts[0].text;
      if (!raw) throw new Error('Gemini response missing text.');

      parsed = pl_parseJsonObject(raw);
      if (!parsed || !parsed.title || !parsed.contentHtml) throw new Error('Gemini JSON missing title or contentHtml.');
      break;
    } catch (e) {
      lastErr = e;
      Logger.log(PL_LOG + ' Gemini text attempt ' + attempt + ' failed: ' + e.toString());
      if (attempt < maxTextAttempts) {
        const msg = String(e && e.toString ? e.toString() : e);
        const is429 = msg.indexOf(' 429:') !== -1 || msg.indexOf('error 429') !== -1 || msg.indexOf(' 429 ') !== -1;
        const delayMs = is429 ? 6000 : 3000;
        Logger.log(PL_LOG + ' Waiting ' + (delayMs / 1000) + 's before retry' + (is429 ? ' (429 rate limit)' : '') + '.');
        Utilities.sleep(delayMs);
        continue;
      }
    }
  }
  if (!parsed) throw lastErr || new Error('Gemini text generation failed.');

  const title = String(parsed.title || '').trim();
  let contentHtml = String(parsed.contentHtml || '').trim();
  const illustrations = Array.isArray(parsed.illustrations) ? parsed.illustrations.slice(0, 2) : [];

  if (contentHtml.length > PL_CONFIG.MAX_CONTENT_CHARS) {
    contentHtml = contentHtml.substring(0, PL_CONFIG.MAX_CONTENT_CHARS);
  }

  return { title, contentHtml, illustrations };
}

function pl_parseJsonObject(raw) {
  let s = String(raw).trim();
  s = s.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/i, '').trim();
  const start = s.indexOf('{');
  const end = s.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) throw new Error('No JSON object found in model output.');
  return JSON.parse(s.substring(start, end + 1));
}

function pl_generateAndStoreIllustrations(illustrations, categorySlug, postSlug) {
  if (!Array.isArray(illustrations) || illustrations.length === 0) return [];

  const out = [];
  for (let i = 0; i < illustrations.length; i++) {
    const ill = illustrations[i] || {};
    const scene = String(ill.scene_description || '').trim();
    const alt = String(ill.alt_text || '').trim();
    if (!scene) continue;

    const imagePrompt = `
GOAL:
- Produce a hyperrealistic corporate photography image ideal for a modern B2B software blog focused on business tools and productivity.

VISUAL STYLE / MEDIUM:
- Hyperrealistic Photography, Editorial Corporate Photography, Commercial Lifestyle Shoot, High-end Stock Photo Aesthetic.
- Full-frame DSLR or mirrorless camera look, 35–85mm focal length, natural depth of field.
- Crisp focus on subjects with soft background bokeh, professional composition (rule of thirds, leading lines).

LIGHTING:
- Soft natural light or diffused studio lighting, realistic shadows, balanced exposure, no harsh highlights.
- Daylight-balanced tones for clarity and trust. Subtle rim lighting to separate subjects from background.

COLOR TREATMENT:
- HubSpot-inspired corporate palette translated into real-world tones:
  * Warm coral & sunset orange as subtle accents (clothing details, UI elements, notebooks, screens)
  * Deep navy, cool gray, and light sand for environments and wardrobe
  * Muted teal used sparingly in backgrounds or props
  * Clean whites and neutral surfaces
  * Natural skin tones, accurate color reproduction
- Minimal color grading, slight warmth for approachability.

ENVIRONMENT & MATERIALS:
- Modern office spaces, coworking environments, glass meeting rooms, home-office setups, tech-enabled workplaces.
- Realistic materials: matte laptops, glass walls, soft textiles, natural wood, minimal decor.

SUBJECTS & COMPOSITION:
- Diverse professionals (age, gender, ethnicity) in realistic business scenarios.
- Candid, unstaged moments: collaboration, focused work, discussion, problem-solving.
- Confident yet approachable body language. No exaggerated poses.

MOOD / VIBE:
- Professional, Trustworthy, Human-centered, Optimistic, Forward-thinking, Calm confidence.
- Corporate but warm — polished without feeling stocky or artificial.

POST-PROCESSING:
- Light retouching only (skin texture preserved), subtle contrast, clean sharpness.
- No filters, no illustration effects, no surreal elements.

RESTRICTIONS (NEGATIVE STYLE CUES):
- NO flat illustration, NO vector art, NO cartoon style, NO exaggerated colors, NO unrealistic lighting, NO AI-art look.
- Must look like a real professional photograph taken with a high-end camera.

SCENE DESCRIPTION:
${scene}
`.trim();

    Logger.log(PL_LOG + ' Generating illustration ' + (i + 1) + '/' + illustrations.length);
    const base64 = pl_callGeminiForImageBase64(imagePrompt);
    if (!base64) continue;

    const fileName = `${categorySlug}-${postSlug}-ill-${i + 1}.png`;
    const saved = pl_saveImageToDrive(base64, fileName);
    if (!saved) continue;

    out.push({
      alt_text: alt,
      scene_description: scene,
      driveFileId: saved.driveFileId,
      driveUrl: saved.driveUrl,
      publicUrl: saved.publicUrl
    });

    Utilities.sleep(1500);
  }

  return out;
}

function pl_callGeminiForImageBase64(imagePrompt) {
  const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + PL_CONFIG.GEMINI_IMAGE_MODEL + ':generateContent?key=' + PL_CONFIG.GEMINI_API_KEY;
  const payload = {
    contents: [{ parts: [{ text: imagePrompt }] }],
    generationConfig: { responseModalities: ['TEXT', 'IMAGE'], imageConfig: { aspectRatio: '16:9' } }
  };
  let lastErr = null;
  const maxImageAttempts = 3;
  for (let attempt = 1; attempt <= maxImageAttempts; attempt++) {
    try {
      Logger.log(PL_LOG + ' Gemini image attempt ' + attempt + '/' + maxImageAttempts);
      const resp = UrlFetchApp.fetch(url, { method: 'post', contentType: 'application/json', payload: JSON.stringify(payload), muteHttpExceptions: true });
      const code = resp.getResponseCode();
      const text = resp.getContentText();
      if (code !== 200) throw new Error('Image generation error ' + code + ': ' + text);
      const json = JSON.parse(text);
      const parts = (json && json.candidates && json.candidates[0] && json.candidates[0].content && json.candidates[0].content.parts) ? json.candidates[0].content.parts : [];
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        if (p.inlineData && p.inlineData.mimeType && String(p.inlineData.mimeType).startsWith('image/') && p.inlineData.data) {
          return p.inlineData.data;
        }
      }
      throw new Error('No image inlineData found in response.');
    } catch (e) {
      lastErr = e;
      Logger.log(PL_LOG + ' Gemini image attempt ' + attempt + ' failed: ' + e.toString());
      if (attempt < maxImageAttempts) {
        const msg = String(e && e.toString ? e.toString() : e);
        const is429 = msg.indexOf(' 429:') !== -1 || msg.indexOf('error 429') !== -1 || msg.indexOf(' 429 ') !== -1;
        const delayMs = is429 ? 6000 : 3000;
        Logger.log(PL_LOG + ' Waiting ' + (delayMs / 1000) + 's before retry' + (is429 ? ' (429 rate limit)' : '') + '.');
        Utilities.sleep(delayMs);
        continue;
      }
    }
  }
  Logger.log(PL_LOG + ' Image generation ultimately failed: ' + (lastErr ? lastErr.toString() : 'unknown'));
  return null;
}

function pl_getOrCreateDriveRootFolder() {
  if (PL_CONFIG.DRIVE_FOLDER_ID) {
    try {
      return DriveApp.getFolderById(PL_CONFIG.DRIVE_FOLDER_ID);
    } catch (e) {
      Logger.log(PL_LOG + ' Invalid DRIVE_FOLDER_ID, falling back to root: ' + e.message);
    }
  }
  return DriveApp.getRootFolder();
}

function pl_getSiteHost() {
  const s = String(PL_CONFIG.SITE_BASE_URL || '').trim();
  const m = s.match(/^https?:\/\/([^\/?#]+)(?:[\/?#]|$)/i);
  return m && m[1] ? m[1] : 'ecommercechaos.com';
}

function pl_getOrCreateFolder(parent, name) {
  const folders = parent.getFoldersByName(name);
  return folders.hasNext() ? folders.next() : parent.createFolder(name);
}

function pl_saveImageToDrive(base64, filename) {
  const maxAttempts = 4;
  let lastErr = null;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const blob = Utilities.newBlob(Utilities.base64Decode(base64), 'image/png', filename);
      const root = pl_getOrCreateDriveRootFolder();

      const siteFolder = pl_getOrCreateFolder(root, pl_getSiteHost());
      const uploads = pl_getOrCreateFolder(siteFolder, 'uploads');
      const now = new Date();
      const year = pl_getOrCreateFolder(uploads, now.getFullYear().toString());
      const month = pl_getOrCreateFolder(year, (now.getMonth() + 1).toString().padStart(2, '0'));

      const file = month.createFile(blob);
      try {
        file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      } catch (shareErr) {
        Logger.log(PL_LOG + ' Drive Share Warning: ' + (shareErr && shareErr.message ? shareErr.message : shareErr));
      }

      return {
        driveFileId: file.getId(),
        driveUrl: file.getUrl(),
        publicUrl: pl_driveThumbnailUrl(file.getId())
      };
    } catch (e) {
      lastErr = e;
      Logger.log(PL_LOG + ' Drive Save Error (attempt ' + attempt + '/' + maxAttempts + '): ' + (e && e.message ? e.message : e));
      if (attempt < maxAttempts) Utilities.sleep(1500 * attempt);
    }
  }

  Logger.log(PL_LOG + ' Drive Save Error: giving up after ' + maxAttempts + ' attempts. Last error: ' + (lastErr && lastErr.message ? lastErr.message : lastErr));
  return null;
}

function pl_incorporateIllustrationsIntoHtml(html, illustrationItems) {
  const content = String(html || '');
  if (!content) return '';
  if (!Array.isArray(illustrationItems) || illustrationItems.length === 0) return content;

  const featured = illustrationItems[0] || {};
  const featuredUrl = String(featured.publicUrl || featured.driveUrl || '').trim();
  const featuredAlt = String(featured.alt_text || '').trim();
  const featuredHtml = featuredUrl
    ? `<figure style="margin: 2em 0;"><img src="${pl_escapeHtmlAttr(featuredUrl)}" alt="${pl_escapeHtmlAttr(featuredAlt)}" style="display: block; margin: 0 auto; max-width: 100%; height: auto; border-radius: 6px; box-shadow: 0 10px 30px rgba(0,0,0,0.12);" />${featuredAlt ? `<figcaption style="text-align: center; font-style: italic; font-size: 0.92em; color: #6b7280; margin-top: 0.65em;">${pl_escapeHtmlAttr(featuredAlt)}</figcaption>` : ''}</figure>`
    : '';

  const blocks = [];
  for (let i = 1; i < illustrationItems.length; i++) {
    const it = illustrationItems[i] || {};
    const url = String(it.publicUrl || it.driveUrl || '').trim();
    const alt = String(it.alt_text || '').trim();
    if (!url) continue;
    blocks.push(
      `<figure style="margin: 2em 0;"><img src="${pl_escapeHtmlAttr(url)}" alt="${pl_escapeHtmlAttr(alt)}" style="display: block; margin: 0 auto; max-width: 100%; height: auto; border-radius: 6px; box-shadow: 0 10px 30px rgba(0,0,0,0.12);" />${alt ? `<figcaption style="text-align: center; font-style: italic; font-size: 0.92em; color: #6b7280; margin-top: 0.65em;">${pl_escapeHtmlAttr(alt)}</figcaption>` : ''}</figure>`
    );
  }

  let withFeatured = featuredHtml ? (featuredHtml + content) : content;
  if (blocks.length === 0) return withFeatured;

  const middleBlock = blocks[0];
  const remainingBlocks = blocks.slice(1);

  let withMiddle = withFeatured;
  const paragraphs = withFeatured.split('</p>');
  if (paragraphs.length >= 3) {
    const midIdx = Math.floor(paragraphs.length / 2);
    paragraphs.splice(midIdx, 0, middleBlock);
    withMiddle = paragraphs.join('</p>');
  } else {
    const parts = withFeatured.split('<h2>');
    if (parts.length >= 3) {
      const midH2Idx = Math.floor(parts.length / 2);
      parts.splice(midH2Idx, 0, middleBlock);
      withMiddle = parts.join('<h2>');
    } else {
      withMiddle = withFeatured + middleBlock;
    }
  }

  if (remainingBlocks.length === 0) return withMiddle;

  const parts2 = withMiddle.split('<h2>');
  if (parts2.length <= 1) return withMiddle + remainingBlocks.join('');

  let assembled = parts2[0];
  for (let i = 1; i < parts2.length; i++) {
    if (remainingBlocks[i - 1]) assembled += remainingBlocks[i - 1];
    assembled += '<h2>' + parts2[i];
  }
  for (let j = parts2.length - 1; j < remainingBlocks.length; j++) {
    if (remainingBlocks[j]) assembled += remainingBlocks[j];
  }
  return assembled;
}

function pl_slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w\-]+/g, '')
    .replace(/\-\-+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '');
}

function pl_stripHtml(html) {
  return String(html || '').replace(/<[^>]+>/g, ' ');
}

