/**
 * =====================================================================================
 * | eCommerce Chaos Blog Autopilot                                                        |
 * =====================================================================================
 * | Version: 6.0 - "Hyperrealistic Corporate Photography"                              |
 * | Author: AI Assistant                                                              |
 * | Date: December 19, 2025                                                           |
 * -----------------------------------------------------------------------------------
 * | Automates blog post generation with a 3-stage pipeline:
 * | 1. Context Gathering: Fetches 5 random RSS feeds & selects top relevant articles.
 * | 2. Deep Analysis & Writing: Writes as eCommerce Chaos Tech Writer. 
 * |    - Forced HTML-only content (no Markdown).
 * |    - No Title duplication.
 * |    - Natural [INSERT_IMAGE] placeholders.
 * | 3. Visuals: Generates hyperrealistic corporate photography images.
 * |    **UPDATE:** Uses 'scene_description' for the image caption text.
 * =====================================================================================
 */

// =====================================================================================
// | CONFIGURATION                                                                     |
// =====================================================================================
const CONFIG = {
  // --- API & Auth ---
  GEMINI_API_KEY: PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY'),

  // --- Google Sheet & Drive ---
  SPREADSHEET_ID: SpreadsheetApp.getActiveSpreadsheet().getId(),
  SHEET_NAME_POSTS: 'BlogPosts',
  SHEET_NAME_RESOURCES: 'Context Resources',
  SHEET_NAME_KEYWORDS: 'All Keywords and Landings In', 
  DRIVE_FOLDER_ID: '1DN7ZAFy4EsqVXPpVJUHgdmJHo9ZZeTpg',
  SITE_URL: 'ecommercechaos.com',

  // --- Models ---
  TEXT_MODEL: 'gemini-3.6-flash', 
  IMAGE_MODEL: 'gemini-3.1-flash-lite-image', 

  // --- Post Settings ---
  AUTHOR_NAME: 'eCommerce Chaos Team',
  PUBLISH_DATE_RANGE_HOURS: { min: 6, max: 32 },
  IMAGE_THUMBNAIL_WIDTH: 750,
  
  // Tokens
  MAX_OUTPUT_TOKENS: 32192 
};

// =====================================================================================
// | TRIGGERS (Bind these to Time-Driven Triggers)                                     |
// =====================================================================================

function triggerTrendsNews() { runPipelineForCategory('trends-news-insights'); }
function triggerAppsTools() { runPipelineForCategory('apps-tools'); }
function triggerProductivityTips() { runPipelineForCategory('productivity-tips'); }
function triggerDevIntegrations() { runPipelineForCategory('development-integrations'); }

// =====================================================================================
// | PIPELINE ORCHESTRATOR                                                        |
// =====================================================================================

function runPipelineForCategory(categorySlug) {
  Logger.log(`---------- STARTING: Pipeline for '${categorySlug}' ----------`);
  
  try {
    // --- Stage 1: Context Gathering ---
    Logger.log('[Stage 1] Selecting relevant articles from RSS feeds...');
    const topArticles = _stage1_fetchAndSelectContext(categorySlug);
    
    if (!topArticles || topArticles.length === 0) {
      throw new Error(`No relevant articles found for category: ${categorySlug}. Check 'Context Resources' sheet or RSS availability.`);
    }
    
    // --- Stage 1.5: Fetch SEO Keywords ---
    Logger.log('[SEO Step] Fetching and filtering keyword candidates...');
    const seoCandidates = _fetchSEOKeywords();
    if (seoCandidates.length > 0) {
      Logger.log(`[SEO Step] Selected 10 candidates: ${JSON.stringify(seoCandidates)}`);
    } else {
      Logger.log('[SEO Step] No valid keywords found (checking for "in" status). Proceeding without specific optimization.');
    }

    // --- Stage 2: Content Generation ---
    Logger.log('[Stage 2] Fetching full content and generating article...');
    const contentPlan = _stage2_generateContent(categorySlug, topArticles, seoCandidates);
    
    if (!contentPlan) {
      throw new Error('Failed to generate content plan (Stage 2 returned null after retries).');
    }
    Logger.log(`[Stage 2] Content generated: "${contentPlan.PageTitle}"`);

    // --- Stage 3: Illustration & Finalization ---
    Logger.log('[Stage 3] Generating illustrations and finalizing...');
    _stage3_processImagesAndSave(contentPlan, categorySlug);
    
    Logger.log(`---------- FINISHED: Pipeline for '${categorySlug}' ----------`);

  } catch (e) {
    Logger.log(`CRITICAL ERROR in pipeline: ${e.toString()}\n${e.stack}`);
  }
}

// =====================================================================================
// | STAGE 1: CONTEXT GATHERING                                                        |
// =====================================================================================

function _stage1_fetchAndSelectContext(categorySlug) {
  // 1. Get Feed URLs from Sheet
  const feeds = _getFeedsForCategory(categorySlug);
  if (feeds.length === 0) {
    Logger.log(`[Stage 1] No feeds found for category '${categorySlug}' in '${CONFIG.SHEET_NAME_RESOURCES}'.`);
    return null;
  }

  // 2. Randomly select up to 5 feeds
  const selectedFeeds = _shuffleArray(feeds).slice(0, 5);
  Logger.log(`[Stage 1] Selected the following ${selectedFeeds.length} RSS feeds for scanning:\n${selectedFeeds.join('\n')}`);
  
  // 3. Fetch items from these feeds
  let allRssItems = [];
  for (const feedUrl of selectedFeeds) {
    try {
      const items = _fetchRssItems(feedUrl);
      if (items.length > 0) {
        Logger.log(`[Stage 1] Fetched ${items.length} items from: ${feedUrl}`);
        allRssItems = allRssItems.concat(items);
      } else {
        Logger.log(`[Stage 1] WARNING: No items parsed from: ${feedUrl}`);
      }
    } catch (e) {
      Logger.log(`[Stage 1] ERROR fetching feed ${feedUrl}: ${e.message}`);
    }
  }

  if (allRssItems.length === 0) {
    Logger.log(`[Stage 1] Total fetched items is 0. Aborting context gathering.`);
    return null;
  }

  Logger.log(`[Stage 1] Total aggregated articles to analyze: ${allRssItems.length}`);

  // 4. Call Gemini to select the top 5 most relevant
  const prompt = `
    You are an expert tech editor.
    Category: "${categorySlug}".
    
    **TASK:** Review the "RAW_ARTICLES" list below and compile a curated list of the 5 most relevant resources.
    
    **CRITERIA:**
    - Select the 5 articles that best fit the category "${categorySlug}".
    - If exact matches are not found, select the closest available options (e.g., general tech or business news).
    - You MUST return 5 articles if the input list has 5 or more items.
    
    **RAW_ARTICLES:**
    ${JSON.stringify(allRssItems.slice(0, 50))} 
    
    **OUTPUT FORMAT (JSON ONLY):**
    {
      "selected_articles": [
        { "title": "Exact Title From Input", "url": "Exact URL From Input" }
      ]
    }
  `;

  const response = _callGeminiText(prompt, true);
  
  if (response && response.selected_articles && response.selected_articles.length > 0) {
    Logger.log(`[Stage 1] Gemini selected the following context URLs:\n${response.selected_articles.map(a => a.url).join('\n')}`);
    return response.selected_articles;
  } else {
    Logger.log(`[Stage 1] Gemini returned valid JSON but 'selected_articles' was empty.`);
    return null;
  }
}

function _getFeedsForCategory(categorySlug) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CONFIG.SHEET_NAME_RESOURCES);
  if (!sheet) throw new Error(`Sheet '${CONFIG.SHEET_NAME_RESOURCES}' not found.`);
  
  const data = sheet.getDataRange().getValues();
  const headers = data.shift();
  
  const urlIdx = headers.indexOf('RSS / Feed URL');
  const catIdx = headers.indexOf('Categories');
  
  if (urlIdx === -1 || catIdx === -1) throw new Error("Missing 'RSS / Feed URL' or 'Categories' columns in Resources sheet.");

  const validFeeds = data.filter(row => {
    const cats = row[catIdx].toString().toLowerCase().split(',').map(s => s.trim());
    return cats.includes(categorySlug) && row[urlIdx] && row[urlIdx].startsWith('http');
  }).map(row => row[urlIdx]);

  return validFeeds;
}

function _fetchRssItems(url) {
  try {
    const response = UrlFetchApp.fetch(url, {muteHttpExceptions: true});
    if (response.getResponseCode() !== 200) return [];
    
    const xml = response.getContentText();
    const document = XmlService.parse(xml);
    const root = document.getRootElement();
    let items = [];
    
    // Handle RSS 2.0
    let channel = root.getChild('channel');
    if (channel) {
      const children = channel.getChildren('item');
      items = children.map(item => ({
        title: item.getChild('title').getText(),
        link: item.getChild('link').getText(),
        description: item.getChild('description') ? item.getChild('description').getText().substring(0, 300) : ''
      }));
    } 
    // Handle Atom
    else if (root.getName() === 'feed') {
      const entries = root.getChildren('entry');
      items = entries.map(entry => {
        const link = entry.getChild('link');
        return {
          title: entry.getChild('title').getText(),
          link: link ? link.getAttribute('href').getValue() : '',
          description: entry.getChild('summary') ? entry.getChild('summary').getText().substring(0, 300) : ''
        };
      });
    }
    return items.slice(0, 8); 
  } catch (e) {
    Logger.log(`[Stage 1] Failed to parse RSS from ${url}: ${e.message}`);
    return [];
  }
}

// =====================================================================================
// | STAGE 2: DEEP ANALYSIS & CONTENT GEN                                              |
// =====================================================================================

function _stage2_generateContent(categorySlug, articles, seoKeywords) {
  // 1. Calculate Current Date
  const now = new Date();
  const currentDateString = now.toLocaleDateString('en-US', { 
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' 
  });

  // 2. Fetch Content from selected URLs
  let contextText = "";
  for (const article of articles) {
    const rawContent = _fetchUrlContent(article.url);
    if (rawContent) {
      contextText += `\n--- SOURCE START: ${article.title} (${article.url}) ---\n${rawContent.substring(0, 2500)}\n--- SOURCE END ---\n`;
    }
  }

  if (!contextText) {
    Logger.log("[Stage 2] Warning: Could not fetch content. Proceeding with metadata only.");
    contextText = JSON.stringify(articles);
  }

  // 3. Fetch Recent Blog Posts for Internal Linking
  const recentPosts = _fetchRecentPublishedPosts();
  let internalLinkingPrompt = "";
  
  if (recentPosts.length > 0) {
    internalLinkingPrompt = `
    **INTERNAL LINKING (SEO):**
    - Below is a list of "RECENT_BLOG_POSTS" published on our site (ecommercechaos.com).
    - You MUST select the **2 most relevant** posts from this list.
    - Organically weave HTML links to them into the content (<a href="URL">Title/Keywords</a>).
    - Do NOT force them; place them where they add value or context to the reader.
    
    **RECENT_BLOG_POSTS:**
    ${JSON.stringify(recentPosts, null, 2)}
    `;
  }

  // 4. SEO Keyword Prompt
  let seoPrompt = "";
  if (seoKeywords && seoKeywords.length > 0) {
    seoPrompt = `
    **SEO KEYWORD OPTIMIZATION:**
    - Below is a set of "CANDIDATE_KEYWORDS" (a random selection of 10).
    - **TASK:** Select exactly **2 keywords** from this list that are relevant to the article context.
    - **ACTION:** Organically optimize the article content for these 2 specific keywords.
    - **IMPORTANT:** Use the keywords naturally within the body text or headers. Do NOT disrupt the general theme or flow of the article.
    
    **CANDIDATE_KEYWORDS:**
    ${JSON.stringify(seoKeywords)}
    `;
  }

  // 5. Random Title Strategy
  const titleStrategies = [
    "Provocative/Contrarian: Challenge a common belief or ask a hard question (e.g., 'Is [Trend] Dead?').",
    "Direct/Benefit-Driven: Focus on the outcome or solution (e.g., 'How to Scale [X] Without [Y]').",
    "Forward-Looking/Trend: Focus on future impact (e.g., 'The Future of [X]: What to Expect in 2025').",
    "Listicle/Strategic: Numbered or comparison based (e.g., '5 Strategies for...', '[X] vs [Y]')."
  ];
  const selectedTitleStyle = titleStrategies[Math.floor(Math.random() * titleStrategies.length)];
  
  // 6. Illustrations
  const illustrationCount = Math.floor(Math.random() * 2) + 2; 
  const totalIllustrations = illustrationCount + 1; 

  // 7. Build Prompt
  const masterPrompt = `
    Act as a Senior Tech Writer at eCommerce Chaos - Developer of Software Solutions for Business Success

    **ABOUT eCommerce Chaos:**
    eCommerce Chaos is a software development company that creates powerful tools to help businesses succeed. Our product portfolio includes:
    - devactivity: AI-powered developer analytics platform for engineering teams
    - workalizer: AI-powered work analytics and performance review tool for Google Workspace
    - cart2cart: Automated shopping cart migration service for e-commerce platforms
    - eshopman: Comprehensive e-commerce development and design services
    
    We develop software solutions that solve real business problems, save time, and streamline processes.
    
    **TASK:** Write a deep-dive, authoritative, and highly readable blog post for the category: "${categorySlug}".

    **HEADLINE STYLE:**
    - **Use this specific style:** ${selectedTitleStyle}
    - **AVOID this specific pattern:** "Navigating [Topic]: [A], [B], and [C] in [Year]". Do not use colons followed by a list of 3 items.

    **TEMPORAL CONTEXT:**
    - **Current Date:** ${currentDateString}
    - Ensure all references to "this year", "trends", etc., align with this date.

    **TONE & STYLE:**
    - **Human & Opinionated:** Avoid AI fluff. Start with a hook. Write with conviction.
    - **Data-Driven:** Weave statistics, percentages, and dollar amounts from the source materials into the narrative.
    - **Professional:** Speak to HR Leaders, Engineering Managers, and C-Suite Executives who care about organizational efficiency.

    **USE OF CONTEXT:**
    - Analyze the "SOURCE MATERIALS" below. Extract case studies and benchmarks.
    - **External Links:** Include 3-5 organic HTML links (<a href="..." rel="nofollow" target="_blank">) to the original source URLs provided. Link the data source naturally.

    ${internalLinkingPrompt}

    ${seoPrompt}

    **SOURCE MATERIALS:**
    ${contextText}

    **CRITICAL OUTPUT INSTRUCTIONS:**
    1. **JSON ONLY:** Return a single valid JSON object. Do not wrap in markdown blocks if possible.
    2. **VALIDITY:** Ensure the JSON is valid and NOT truncated. Ensure all quotes are escaped properly.
    3. **Structure:** Use <h2> for main sections and <h3> for subsections. NO <h1> in MainContent.
    4. **HTML ONLY (NO MARKDOWN):** 
       - The 'MainContent' field must be **STRICT HTML**.
       - Use <strong> for bold, NOT **text**.
       - Use <em> for italics, NOT *text*.
       - Use <ul> and <li> for lists, NOT hyphens (-) or asterisks (*).
       - Do NOT use Markdown headers (#). Use <h2> and <h3> tags.
    5. **NO TITLE DUPLICATION:** Do NOT repeat the "PageTitle" at the beginning of the "MainContent". Start directly with the introduction paragraph.
    6. **IMAGE PLACEMENT:** I want you to insert placeholders like **[INSERT_IMAGE]** naturally within the flow of the MainContent where an illustration would add value (e.g., after a major section introduction). Do not use real <img> tags, just the text marker [INSERT_IMAGE].
    7. **Visuals:** Generate an 'illustrations' array with EXACTLY ${totalIllustrations} items.
       - Item 1: Featured Image.
       - Items 2-${totalIllustrations}: In-content illustrations corresponding to the [INSERT_IMAGE] markers.
    8. **Length:** 1000-1500 words.

    **OUTPUT SCHEMA:**
    {
      "PageTitle": "...",
      "MetaTitle": "...",
      "MetaDescription": "...",
      "PrimaryKeyword": "The main topic keyword",
      "SelectedSEOKeywords": ["The 2 specific keywords selected from list"],
      "SecondaryKeywords": ["Other semantic keywords..."],
      "Tags": ["..."],
      "MainContent": "HTML content including [INSERT_IMAGE] markers...",
      "illustrations": [
        { "scene_description": "...", "alt_text": "..." }
      ]
    }
  `;

  return _callGeminiText(masterPrompt, true);
}

function _fetchUrlContent(url) {
  try {
    const finalUrl = _resolveRedirectUrl(url);
    const response = UrlFetchApp.fetch(finalUrl, {muteHttpExceptions: true});
    if (response.getResponseCode() !== 200) return null;
    let html = response.getContentText();
    html = html.replace(/<script[^>]*>([\S\s]*?)<\/script>/gmi, "");
    html = html.replace(/<style[^>]*>([\S\s]*?)<\/style>/gmi, "");
    html = html.replace(/<[^>]+>/g, " ");
    html = html.replace(/\s+/g, " ").trim();
    return html;
  } catch (e) {
    Logger.log(`[Stage 2] Failed to fetch content from ${url}: ${e.message}`);
    return null;
  }
}

function _resolveRedirectUrl(url) {
  try {
    const response = UrlFetchApp.fetch(url, { followRedirects: false, muteHttpExceptions: true });
    const headers = response.getAllHeaders();
    for (let key in headers) {
      if (key.toLowerCase() === 'location') return headers[key];
    }
    return url;
  } catch (e) {
    return url;
  }
}

// =====================================================================================
// | HELPERS: POSTS & SEO                                                              |
// =====================================================================================

function _fetchRecentPublishedPosts() {
  try {
    const sheet = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID).getSheetByName(CONFIG.SHEET_NAME_POSTS);
    if (!sheet) return [];

    const data = sheet.getDataRange().getValues();
    const headers = data.shift(); 

    const titleIdx = headers.indexOf('PageTitle');
    const slugIdx = headers.indexOf('PageSlug');
    const parentSlugIdx = headers.indexOf('ParentPageSlug');
    const statusIdx = headers.indexOf('Status');

    if (titleIdx === -1 || slugIdx === -1 || parentSlugIdx === -1 || statusIdx === -1) {
      Logger.log("[Helper] Missing columns for fetching recent posts.");
      return [];
    }

    const publishedPosts = data.filter(row => row[statusIdx] === 'Published').reverse();
    return publishedPosts.slice(0, 5).map(row => ({
      title: row[titleIdx],
      url: `https://${CONFIG.SITE_URL}/blog/${row[parentSlugIdx]}/${row[slugIdx]}`
    }));
  } catch (e) {
    Logger.log(`[Helper] Error fetching recent posts: ${e.message}`);
    return [];
  }
}

function _fetchSEOKeywords() {
  try {
    const sheet = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID).getSheetByName(CONFIG.SHEET_NAME_KEYWORDS);
    if (!sheet) {
      Logger.log(`[SEO Helper] Sheet '${CONFIG.SHEET_NAME_KEYWORDS}' not found.`);
      return [];
    }

    const data = sheet.getDataRange().getValues();
    const headers = data.shift();

    const kwIdx = headers.indexOf('Keywords');
    const devactivityIdx = headers.indexOf('devactivity.com');

    if (kwIdx === -1 || devactivityIdx === -1) {
      Logger.log("[SEO Helper] Missing 'Keywords' or 'devactivity.com' columns.");
      return [];
    }

    const filteredKeywords = data
      .filter(row => {
        const devactivityValue = row[devactivityIdx];
        const kwValue = row[kwIdx];
        
        const devactivityStr = devactivityValue ? devactivityValue.toString().trim().toLowerCase() : '';
        const kwStr = kwValue ? kwValue.toString().trim() : '';
        
        return devactivityStr === 'in' && kwStr !== '';
      })
      .map(row => row[kwIdx].toString().trim());

    if (filteredKeywords.length === 0) {
      Logger.log("[SEO Helper] No keywords found where devactivity.com == 'in'.");
      return [];
    }

    const shuffled = _shuffleArray(filteredKeywords);
    return shuffled.slice(0, 10);

  } catch (e) {
    Logger.log(`[SEO Helper] Error: ${e.message}`);
    return [];
  }
}

// =====================================================================================
// | STAGE 3: VISUALS & SAVING                                                         |
// =====================================================================================

function _stage3_processImagesAndSave(contentPlan, categorySlug) {
  const sheet = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID).getSheetByName(CONFIG.SHEET_NAME_POSTS);
  if (!sheet) throw new Error(`Sheet '${CONFIG.SHEET_NAME_POSTS}' not found.`);

  let featuredImageUrl = '';
  const illustrationsJSON = [];
  const validImageHtmlBlocks = []; // To store successful image HTML

  // --- Image Processing ---
  // 1. Generate Featured Image (Index 0)
  if (contentPlan.illustrations && contentPlan.illustrations.length > 0) {
    const featPlan = contentPlan.illustrations[0];
    Logger.log(`[Stage 3] Generating featured image...`);
    const featBase64 = _callGeminiImage(featPlan.scene_description);
    if (featBase64) {
      const fName = `${_slugify(contentPlan.PageTitle)}-featured.png`;
      const fFile = _saveImageToDrive(featBase64, fName);
      if (fFile) featuredImageUrl = fFile.publicUrl;
    }

    // 2. Generate In-Content Images (Index 1 to N)
    for (let i = 1; i < contentPlan.illustrations.length; i++) {
      const illust = contentPlan.illustrations[i];
      Logger.log(`[Stage 3] Generating in-content image ${i}...`);
      const base64 = _callGeminiImage(illust.scene_description);
      if (base64) {
        const name = `${_slugify(contentPlan.PageTitle)}-img-${i}.png`;
        const file = _saveImageToDrive(base64, name);
        if (file) {
          illustrationsJSON.push({
            scene_description: illust.scene_description,
            alt_text: illust.alt_text,
            publicUrl: file.publicUrl
          });
          
          // [UPDATE] Using illust.scene_description for caption
          validImageHtmlBlocks.push(
            `<figure style="margin: 2em 0;"><img src="${file.publicUrl}" alt="${illust.alt_text}" style="display: block; margin: 0 auto; max-width: 100%; height: auto; border-radius: 4px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);"><figcaption style="text-align: center; font-style: italic; font-size: 0.9em; color: #666; margin-top: 0.5em;">${illust.scene_description}</figcaption></figure>`
          );
        }
      }
    }
  }

  // --- Content Assembly: Replace Placeholders with Images ---
  let finalContent = contentPlan.MainContent;

  // 1. Loop through valid images and replace placeholders one by one
  for (const imgHtml of validImageHtmlBlocks) {
    // Regex matches [INSERT_IMAGE] or a raw <img ...> tag that DOES NOT contain 'drive.google.com' (to avoid replacing what we just inserted)
    // We replace only the FIRST occurrence found in this iteration
    const placeholderRegex = /(\[INSERT_IMAGE\]|<img(?![^>]*drive\.google\.com)[^>]*>)/i;
    
    if (placeholderRegex.test(finalContent)) {
      finalContent = finalContent.replace(placeholderRegex, imgHtml);
    } else {
      // Fallback: If no placeholder found, append before a random H2 or at end
      // For simplicity, we'll append to end of a section if no placeholder exists
      Logger.log("[Stage 3] No placeholder found for image, checking H2 fallback...");
      if (finalContent.includes('<h2>')) {
         finalContent = finalContent.replace('<h2>', imgHtml + '<h2>'); // Simple fallback to first H2 if natural flow fails
      } else {
         finalContent += imgHtml;
      }
    }
  }

  // 2. Final Cleanup: Remove any REMAINING placeholders or hallucinated image tags
  // This strips out [INSERT_IMAGE] markers that didn't get an image, AND any <img src="image1.jpg"> type junk.
  // It specifically ignores <img> tags that have 'drive.google.com' in them (our valid ones).
  Logger.log("[Stage 3] Cleaning up unused placeholders...");
  finalContent = finalContent.replace(/\[INSERT_IMAGE\]/gi, ''); 
  finalContent = finalContent.replace(/<img(?![^>]*drive\.google\.com)[^>]*>/gi, '');


  // --- Append to Sheet ---
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const pageSlug = _slugify(contentPlan.PageTitle);
  const now = new Date();
  const randomOffset = Math.floor(Math.random() * (CONFIG.PUBLISH_DATE_RANGE_HOURS.max - CONFIG.PUBLISH_DATE_RANGE_HOURS.min)) + CONFIG.PUBLISH_DATE_RANGE_HOURS.min;
  const publishDate = Utilities.formatDate(
  new Date(now.getTime() + randomOffset * 60 * 60 * 1000),
  Session.getScriptTimeZone(),
  "dd.MM.yyyy"
);


  let secondaryKeywordsList = contentPlan.SecondaryKeywords || [];
  if (contentPlan.SelectedSEOKeywords) {
      secondaryKeywordsList = [...contentPlan.SelectedSEOKeywords, ...secondaryKeywordsList];
  }

  const rowData = {
    'PageSlug': pageSlug,
    'Status': 'Published',
    'PublishDate': publishDate,
    'UpdateDate': publishDate,
    'ParentPageSlug': categorySlug,
    'MetaTitle': contentPlan.MetaTitle,
    'Meta Description': contentPlan.MetaDescription,
    'Robots Meta Tag': 'index, follow',
    'Canonical URL': `https://${CONFIG.SITE_URL}/blog/${categorySlug}/${pageSlug}/`,
    'Schema Type': 'BlogPosting',
    'Primary Keyword': contentPlan.PrimaryKeyword,
    'Secondary Keywords': secondaryKeywordsList.join(', '),
    'PageTitle': contentPlan.PageTitle,
    'MainContent': finalContent,
    'AuthorName': CONFIG.AUTHOR_NAME,
    'Tags': contentPlan.Tags.join(', '),
    'Featured Image': featuredImageUrl,
    'Illustrations': JSON.stringify(illustrationsJSON, null, 2)
  };

  const newRow = headers.map(h => rowData[h] || '');
  sheet.appendRow(newRow);
  Logger.log('[Stage 3] Post saved to sheet successfully.');
}

// =====================================================================================
// | API HELPERS                                                                       |
// =====================================================================================

function _callGeminiText(prompt, expectJson = false) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${CONFIG.TEXT_MODEL}:generateContent?key=${CONFIG.GEMINI_API_KEY}`;
  
  const payload = {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.7,
      maxOutputTokens: CONFIG.MAX_OUTPUT_TOKENS
    }
  };
  
  if (expectJson) {
    payload.generationConfig.responseMimeType = "application/json";
  }

  const options = { method: 'post', contentType: 'application/json', payload: JSON.stringify(payload), muteHttpExceptions: true };

  let attempts = 0;
  const maxAttempts = 3;

  while (attempts < maxAttempts) {
    try {
      const response = UrlFetchApp.fetch(url, options);
      const responseCode = response.getResponseCode();

      // Case 1: Success
      if (responseCode === 200) {
        try {
          const outer = JSON.parse(response.getContentText());
          let text = outer.candidates[0].content.parts[0].text;
          
          if (expectJson) {
            const startIndex = text.indexOf('{');
            const endIndex = text.lastIndexOf('}');
            if (startIndex !== -1 && endIndex !== -1) {
              text = text.substring(startIndex, endIndex + 1);
            }
            return JSON.parse(text);
          }
          return text;
        } catch (parseError) {
          Logger.log(`[Gemini Text API] Malformed JSON response. Retrying in 10s... (Attempt ${attempts + 1}/${maxAttempts})\nError: ${parseError.message}`);
          Utilities.sleep(10000);
          attempts++;
          continue; 
        }
      } 
      // Case 2: Rate Limit / Service Unavailable
      else if (responseCode === 429 || responseCode === 503) {
        Logger.log(`[Gemini Text API] Quota/Service Error (${responseCode}). Retrying in 10s... (Attempt ${attempts + 1}/${maxAttempts})`);
        Utilities.sleep(10000);
        attempts++;
      }
      // Case 3: Other Errors
      else {
        Logger.log(`Gemini Text API Error: ${response.getContentText()}`);
        return null;
      }
    } catch (e) {
      Logger.log(`Fetch Exception: ${e.message}`);
      return null;
    }
  }

  Logger.log("[Gemini Text API] Failed after max retries.");
  return null;
}

function _callGeminiImage(sceneDescription) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${CONFIG.IMAGE_MODEL}:generateContent?key=${CONFIG.GEMINI_API_KEY}`;
  
  const prompt = `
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
    ${sceneDescription}
  `;

  const payload = {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: {
        responseModalities: ["IMAGE"],
        imageConfig: { aspectRatio: "16:9" }
    }
  };

  const options = { method: 'post', contentType: 'application/json', payload: JSON.stringify(payload), muteHttpExceptions: true };

  let attempts = 0;
  const maxAttempts = 3;

  while (attempts < maxAttempts) {
    try {
      const response = UrlFetchApp.fetch(url, options);
      const responseCode = response.getResponseCode();

      if (responseCode === 200) {
        try {
          const json = JSON.parse(response.getContentText());
          const imgPart = json.candidates[0].content.parts.find(p => p.inlineData);
          return imgPart ? imgPart.inlineData.data : null;
        } catch (e) {
          Logger.log(`Image parsing error: ${e.message}`);
          return null;
        }
      } 
      else if (responseCode === 429 || responseCode === 503) {
        Logger.log(`[Gemini Image API] Quota/Service Error (${responseCode}). Retrying in 10s... (Attempt ${attempts + 1}/${maxAttempts})`);
        Utilities.sleep(10000);
        attempts++;
      }
      else {
        Logger.log(`Gemini Image API Error: ${response.getContentText()}`);
        return null;
      }
    } catch (e) {
      Logger.log(`Fetch Exception: ${e.message}`);
      return null;
    }
  }
  
  Logger.log("[Gemini Image API] Failed after max retries.");
  return null;
}

// =====================================================================================
// | UTILS                                                                             |
// =====================================================================================

function _saveImageToDrive(base64, filename) {
  try {
    const blob = Utilities.newBlob(Utilities.base64Decode(base64), 'image/png', filename);
    const root = DriveApp.getFolderById(CONFIG.DRIVE_FOLDER_ID);
    
    const siteFolder = _getOrCreateFolder(root, CONFIG.SITE_URL);
    const uploads = _getOrCreateFolder(siteFolder, 'uploads');
    const now = new Date();
    const year = _getOrCreateFolder(uploads, now.getFullYear().toString());
    const month = _getOrCreateFolder(year, (now.getMonth() + 1).toString().padStart(2, '0'));
    
    const file = month.createFile(blob);
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    
    return {
      fileId: file.getId(),
      publicUrl: `https://drive.google.com/thumbnail?id=${file.getId()}&sz=w${CONFIG.IMAGE_THUMBNAIL_WIDTH}`
    };
  } catch (e) {
    Logger.log(`Drive Save Error: ${e.message}`);
    return null;
  }
}

function _getOrCreateFolder(parent, name) {
  const folders = parent.getFoldersByName(name);
  return folders.hasNext() ? folders.next() : parent.createFolder(name);
}

function _slugify(text) {
  return text.toString().toLowerCase().trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w\-]+/g, '')
    .replace(/\-\-+/g, '-');
}

function _shuffleArray(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}