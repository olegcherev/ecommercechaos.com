/**
 * =====================================================================================
 * | SEO Tool - DataForSEO + GSC + Gemini                                              |
 * =====================================================================================
 *
 * Comprehensive SEO tracking tool built on DataForSEO API, Google Search Console,
 * Google Analytics (GA4), and Gemini AI. Tracks keyword positions, backlink profiles,
 * on-page health, competitor movements, LLM/AI presence, and keyword opportunities.
 * Sends a weekly HTML email report with trends and actionable insights.
 *
 * All functions use the seo_ prefix to avoid namespace collisions when this script
 * coexists with other .gs files in the same Apps Script project.
 *
 * =====================================================================================
 * | GETTING STARTED                                                                    |
 * =====================================================================================
 *
 * 1. SCRIPT PROPERTIES (File > Project properties > Script properties)
 *    Set the following keys:
 *      - DATAFORSEO_LOGIN    : Your DataForSEO API login (from https://app.dataforseo.com/api-access)
 *      - DATAFORSEO_PASSWORD : Your DataForSEO API password (NOT your account password)
 *      - GEMINI_API_KEY      : Google Gemini API key (for relevance scoring & on-page recommendations)
 *
 * 2. ADVANCED SERVICES (Extensions > Apps Script > Services)
 *    Enable if you want GA integration:
 *      - "Google Analytics Data API" (appears as AnalyticsData)
 *    This is optional; the tool works without it.
 *
 *    NOTE: Google Search Console is NOT an advanced service. The GSC integration
 *    uses UrlFetchApp with OAuth (ScriptApp.getOAuthToken()) to call the REST API
 *    directly. To authorize, either:
 *      a) Add this scope to your appsscript.json manifest under "oauthScopes":
 *         "https://www.googleapis.com/auth/webmasters.readonly"
 *      b) Or just run seo_runGSCFetch() once -- Apps Script will prompt for consent.
 *
 * 3. CONFIGURE SEO_CONFIG (below)
 *    Update at minimum:
 *      - SITE_DOMAIN           : Your target domain (no protocol, e.g. 'example.com')
 *      - KEYWORDS_FILTER_COLUMN: Column header in your keywords sheet matching SITE_DOMAIN
 *      - LOCATION_CODE         : DataForSEO location code (2840 = US, 2826 = UK, etc.)
 *      - LANGUAGE_CODE          : Two-letter language code ('en', 'de', 'fr', etc.)
 *
 * 4. INITIALIZE SHEETS
 *    Run seo_initializeSheets() once (from the "SEO Tool" menu or directly).
 *    This creates 14 sheets with proper headers and populates SEO Config with defaults.
 *
 * 5. FILL YOUR DATA
 *    - "All Keywords and Landings In" sheet: add your keywords in the "Keywords" column,
 *      landing pages in the "Landings" column, and set the SITE_DOMAIN column to
 *      "in" or "both" for keywords you want to track.
 *    - "SEO Config" sheet: set the "competitors" row value to a comma-separated list
 *      of competitor domains (e.g. "ahrefs.com, semrush.com, moz.com").
 *      Set "report_recipients" to comma-separated email addresses.
 *      Set "ga4_property_id" to your GA4 property ID if using GA integration.
 *
 * 6. SET UP TRIGGERS (or run seo_setupTriggers() from the menu)
 *    Recommended time-driven triggers:
 *
 *    +----------------------------------+------------------+-----------------------------+
 *    | Function                         | Type             | Frequency                   |
 *    +----------------------------------+------------------+-----------------------------+
 *    | seo_onOpen                       | From spreadsheet | On open                     |
 *    | seo_runWeeklyTracking            | Time-driven      | Weekly (e.g. Monday 6am)    |
 *    | seo_pollAndFetchResults          | Time-driven      | Every 5 minutes             |
 *    | seo_runLiveAnalysis              | Time-driven      | Weekly (e.g. Monday 8am)    |
 *    | seo_sendWeeklyReport             | Time-driven      | Weekly (e.g. Monday 10am)   |
 *    +----------------------------------+------------------+-----------------------------+
 *
 *    The poll trigger (every 5 min) handles the async DataForSEO workflow. It
 *    automatically stops consuming API calls when there are no pending tasks.
 *    Schedule seo_runLiveAnalysis after seo_runWeeklyTracking to allow async tasks
 *    time to complete before live analysis kicks in.
 *
 * =====================================================================================
 * | WEEKLY WORKFLOW                                                                     |
 * =====================================================================================
 *
 *   seo_runWeeklyTracking()      Posts async tasks (SERP positions, AI Mode, On-Page)
 *          |
 *          v
 *   seo_pollAndFetchResults()    Runs every 5 min; fetches completed tasks, writes
 *          |                     results to sheets, triggers above-position backlink
 *          |                     analysis when all SERP tasks are done
 *          v
 *   seo_runLiveAnalysis()        Runs live (synchronous) API calls: backlinks summary,
 *          |                     competitor positions, keyword ideas, LLM mentions
 *          v
 *   seo_sendWeeklyReport()       Builds and sends HTML email with all sections
 *
 * =====================================================================================
 * | MANUAL ACTIONS (available from the "SEO Tool" menu)                                |
 * =====================================================================================
 *
 *   - Evaluate a Site...     : Enter any URL to get authority, backlinks, traffic,
 *                              top referring domains. Results go to "SEO Site Evaluation".
 *   - Fetch Keyword Ideas    : Pulls keyword suggestions + related keywords from
 *                              DataForSEO Labs, merges People Also Ask & Related Searches
 *                              from latest SERP data, scores relevance via Gemini.
 *   - Fetch LLM Mentions     : Checks ChatGPT/Perplexity/Claude/Gemini for mentions
 *                              of your domain across your top keywords.
 *   - Fetch GSC Data         : Pulls last 7 days of Search Console data.
 *   - Fetch GA Data          : Pulls last 7 days of GA4 organic search data.
 *
 * =====================================================================================
 * | SHEETS CREATED BY seo_initializeSheets()                                           |
 * =====================================================================================
 *
 *   Sheet Name                  | Purpose
 *   ----------------------------+------------------------------------------------------
 *   SEO Position Tracking       | SERP position per keyword per run date, with PAA,
 *                               | related searches, AI Overview, above-position URLs
 *   SEO Backlinks Overview      | Domain-level backlink metrics over time (total,
 *                               | referring domains, rank, new/lost, dofollow/nofollow)
 *   SEO Backlinks Detail        | Backlink profiles for URLs ranking 1-2 positions
 *                               | above your site per keyword
 *   SEO Competitors             | Tracked competitor positions across your keywords
 *   SEO On-Page Audit           | Per-page SEO checks, scores, Gemini recommendations
 *   SEO On-Page Trends          | Historical issue counts (critical/warning/notice)
 *   SEO Keyword Ideas           | Suggestions, PAA, related searches with Gemini
 *                               | relevance scores (1-10)
 *   SEO LLM Presence            | AI Mode and LLM mention tracking per keyword
 *   SEO Site Evaluation         | Manual site analysis output (authority, traffic, etc.)
 *   SEO GSC Data                | Google Search Console clicks/impressions/CTR/position
 *   SEO Task Queue              | Async task tracking (task_id, type, status, timestamps)
 *   SEO Reports Log             | Archive of sent email reports
 *   SEO Config                  | Key-value runtime config (competitors, recipients, etc.)
 *
 * =====================================================================================
 * | DATAFORSEO API ENDPOINTS USED                                                      |
 * =====================================================================================
 *
 *   SERP (async):
 *     POST serp/google/organic/task_post          - keyword rank tracking
 *     GET  serp/google/organic/tasks_ready         - poll for completion
 *     GET  serp/google/organic/task_get/advanced/   - full SERP with PAA, Related, AI Overview
 *     POST serp/google/ai_mode/task_post           - Google AI Mode results
 *
 *   Backlinks (live):
 *     POST backlinks/summary/live                  - domain backlink overview
 *     POST backlinks/anchors/live                  - anchor text distribution
 *     POST backlinks/referring_domains/live         - referring domains breakdown
 *     POST backlinks/bulk_ranks/live               - authority scores (up to 1000 domains)
 *     POST backlinks/bulk_new_lost_backlinks/live  - new/lost backlink counts
 *
 *   On-Page (async):
 *     POST on_page/task_post                       - initiate site crawl
 *     GET  on_page/summary/{id}                    - crawl progress and summary
 *     POST on_page/pages                           - page-level SEO checks (60+ params)
 *
 *   DataForSEO Labs (live):
 *     POST dataforseo_labs/google/serp_competitors/live     - SERP competitors
 *     POST dataforseo_labs/google/keyword_suggestions/live  - keyword ideas
 *     POST dataforseo_labs/google/related_keywords/live     - related keywords
 *     POST dataforseo_labs/google/bulk_traffic_estimation/live - traffic estimates
 *
 *   AI Optimization (live):
 *     POST ai_optimization/llm_mentions/aggregated_metrics/live - LLM mention tracking
 *
 * =====================================================================================
 * | COST ESTIMATES (DataForSEO pay-as-you-go)                                          |
 * =====================================================================================
 *
 *   For ~100 keywords tracked weekly:
 *     SERP Standard tasks:  ~$0.06/week  (100 keywords x $0.0006)
 *     AI Overview add-on:   ~$0.06/week  (100 keywords x $0.0006)
 *     AI Mode tasks:        ~$0.01/week  (20 keywords x $0.0006)
 *     On-Page crawl (50pg): ~$0.06/week  (50 pages x $0.00125 with JS)
 *     Backlinks summary:    ~$0.02/week  (1 domain call)
 *     Above-position BLs:   ~$0.60/week  (30 URLs x $0.02)
 *     Labs competitors:     ~$0.10/week  (1 call)
 *     Labs keyword ideas:   ~$0.10/week  (5 seed keywords x 2 endpoints)
 *     LLM mentions:         ~$0.05/week  (10 keywords)
 *     ---
 *     Estimated total:      ~$1.06/week  (~$4.50/month)
 *
 * =====================================================================================
 * | REUSING FOR ANOTHER SITE                                                           |
 * =====================================================================================
 *
 *   1. Copy this .gs file into a new Google Sheets Apps Script project
 *   2. Set Script Properties (DATAFORSEO_LOGIN, DATAFORSEO_PASSWORD, GEMINI_API_KEY)
 *   3. Update SEO_CONFIG.SITE_DOMAIN and SEO_CONFIG.KEYWORDS_FILTER_COLUMN
 *   4. Run seo_initializeSheets() to create all sheets
 *   5. Populate "All Keywords and Landings In" and "SEO Config" sheets
 *   6. Create triggers (see table above or run seo_setupTriggers())
 *
 * =====================================================================================
 */

// =====================================================================================
// | CONFIGURATION                                                                      |
// =====================================================================================

const SEO_CONFIG = {
  SITE_DOMAIN: 'shopping-cart-migration.com',
  DATAFORSEO_LOGIN: PropertiesService.getScriptProperties().getProperty('DATAFORSEO_LOGIN'),
  DATAFORSEO_PASSWORD: PropertiesService.getScriptProperties().getProperty('DATAFORSEO_PASSWORD'),
  GEMINI_API_KEY: PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY'),
  DATAFORSEO_BASE: 'https://api.dataforseo.com/v3/',
  GEMINI_MODEL: 'gemini-2.5-flash',
  LOCATION_CODE: 2840,
  LANGUAGE_CODE: 'en',
  DEVICE: 'desktop',
  SERP_DEPTH: 30,
  KEYWORDS_SHEET: 'All Keywords and Landings In',
  KEYWORDS_FILTER_COLUMN: 'shopping-cart-migration.com',
  REPORT_RECIPIENTS: [],
  MAX_TASKS_PER_BATCH: 100,
  ONPAGE_MAX_CRAWL_PAGES: 50,
  LLM_PLATFORMS: ['chatgpt', 'perplexity', 'gemini', 'claude'],
};

// =====================================================================================
// | SHEET DEFINITIONS                                                                  |
// =====================================================================================

const SEO_SHEETS = {
  POSITION_TRACKING: {
    name: 'SEO Position Tracking',
    headers: [
      'Run Date', 'Keyword', 'Landing', 'Position', 'Previous Position', 'Change',
      'URL Found', 'Result Type', 'Above URL 1', 'Above URL 2',
      'Has AI Overview', 'SERP Features', 'People Also Ask', 'Related Searches'
    ]
  },
  BACKLINKS_OVERVIEW: {
    name: 'SEO Backlinks Overview',
    headers: [
      'Run Date', 'Domain', 'Total Backlinks', 'Referring Domains',
      'Rank', 'Dofollow', 'Nofollow', 'New Backlinks', 'Lost Backlinks',
      'New Ref Domains', 'Lost Ref Domains', 'Broken Backlinks'
    ]
  },
  BACKLINKS_DETAIL: {
    name: 'SEO Backlinks Detail',
    headers: [
      'Run Date', 'Keyword', 'Our Position', 'Competitor URL', 'Competitor Position',
      'Total Backlinks', 'Referring Domains', 'Rank', 'Top Anchors'
    ]
  },
  COMPETITORS: {
    name: 'SEO Competitors',
    headers: [
      'Run Date', 'Competitor Domain', 'Keyword', 'Position', 'URL',
      'Previous Position', 'Change', 'Estimated Traffic', 'Visibility'
    ]
  },
  ONPAGE_AUDIT: {
    name: 'SEO On-Page Audit',
    headers: [
      'Run Date', 'URL', 'Status Code', 'Title', 'Title Length',
      'Description', 'Description Length', 'H1', 'Canonical',
      'Is Indexable', 'OnPage Score', 'Issues JSON', 'Recommendations'
    ]
  },
  ONPAGE_TRENDS: {
    name: 'SEO On-Page Trends',
    headers: [
      'Run Date', 'Pages Crawled', 'Total Issues', 'Critical', 'Warnings',
      'Notices', 'Broken Links', 'Duplicate Titles', 'Duplicate Descriptions',
      'Missing H1', 'Missing Alt', 'Slow Pages'
    ]
  },
  KEYWORD_IDEAS: {
    name: 'SEO Keyword Ideas',
    headers: [
      'Run Date', 'Source Keyword', 'Suggested Keyword', 'Source',
      'Search Volume', 'CPC', 'Competition', 'Keyword Difficulty',
      'Search Intent', 'Relevance Score', 'Relevance Reasoning'
    ]
  },
  LLM_PRESENCE: {
    name: 'SEO LLM Presence',
    headers: [
      'Run Date', 'Keyword', 'Platform', 'Mentioned', 'Mention Count',
      'AI Search Volume', 'Impressions', 'Top URLs Cited', 'Context'
    ]
  },
  SITE_EVALUATION: {
    name: 'SEO Site Evaluation',
    headers: [
      'Date', 'URL', 'Rank', 'Total Backlinks', 'Referring Domains',
      'Organic Traffic', 'Dofollow', 'Nofollow', 'Top Referring Domains',
      'Spam Score', 'Domain Age'
    ]
  },
  GSC_DATA: {
    name: 'SEO GSC Data',
    headers: [
      'Date', 'Keyword', 'Page', 'Clicks', 'Impressions', 'CTR', 'Position'
    ]
  },
  TASK_QUEUE: {
    name: 'SEO Task Queue',
    headers: [
      'Task ID', 'Type', 'Status', 'Run Date', 'Created At',
      'Completed At', 'Keyword/Target', 'Extra Data'
    ]
  },
  REPORTS_LOG: {
    name: 'SEO Reports Log',
    headers: ['Date', 'Recipients', 'Subject', 'Status', 'Sections Included']
  },
  CONFIG: {
    name: 'SEO Config',
    headers: ['Key', 'Value']
  }
};

// =====================================================================================
// | INITIALIZATION & MENU                                                              |
// =====================================================================================

function seo_onOpen() {
  seo_createMenu();
}

function seo_createMenu() {
  var ui = SpreadsheetApp.getUi();
  ui.createMenu('SEO Tool')
    .addItem('Initialize All Sheets', 'seo_initializeSheets')
    .addSeparator()
    .addSubMenu(ui.createMenu('Weekly Tracking')
      .addItem('Post All Tasks', 'seo_runWeeklyTracking')
      .addItem('Poll & Fetch Results', 'seo_pollAndFetchResults')
      .addItem('Run Live Analysis', 'seo_runLiveAnalysis')
      .addItem('Send Weekly Report', 'seo_sendWeeklyReport'))
    .addSeparator()
    .addSubMenu(ui.createMenu('Manual Actions')
      .addItem('Evaluate a Site...', 'seo_evaluateSitePrompt')
      .addItem('Fetch Keyword Ideas', 'seo_fetchKeywordIdeas')
      .addItem('Fetch LLM Mentions', 'seo_fetchLLMMentions')
      .addItem('Fetch GSC Data', 'seo_runGSCFetch')
      .addItem('Fetch GA Data', 'seo_runGAFetch'))
    .addSeparator()
    .addItem('Setup Triggers', 'seo_setupTriggers')
    .addItem('Diagnose Configuration', 'seo_diagnose')
    .addToUi();
}

function seo_initializeSheets() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var created = [];

  Object.keys(SEO_SHEETS).forEach(function(key) {
    var def = SEO_SHEETS[key];
    var sheet = ss.getSheetByName(def.name);
    if (!sheet) {
      sheet = ss.insertSheet(def.name);
      created.push(def.name);
    }
    var existingHeaders = sheet.getRange(1, 1, 1, sheet.getMaxColumns()).getValues()[0]
      .filter(function(h) { return h !== ''; });
    if (existingHeaders.length === 0) {
      sheet.getRange(1, 1, 1, def.headers.length).setValues([def.headers]);
      sheet.setFrozenRows(1);
      sheet.getRange(1, 1, 1, def.headers.length)
        .setFontWeight('bold')
        .setBackground('#4a86c8')
        .setFontColor('#ffffff');
    }
  });

  var configSheet = ss.getSheetByName(SEO_SHEETS.CONFIG.name);
  var configData = configSheet.getDataRange().getValues();
  if (configData.length <= 1) {
    var defaults = [
      ['competitors', ''],
      ['report_recipients', ''],
      ['last_serp_run', ''],
      ['last_backlinks_run', ''],
      ['last_onpage_run', ''],
      ['last_llm_run', ''],
      ['last_gsc_run', ''],
      ['last_ga_run', ''],
    ];
    configSheet.getRange(2, 1, defaults.length, 2).setValues(defaults);
  }

  Logger.log('Initialized sheets: ' + (created.length > 0 ? created.join(', ') : 'all already existed'));
  SpreadsheetApp.getActiveSpreadsheet().toast(
    'Created: ' + (created.length > 0 ? created.join(', ') : 'none (all exist)'),
    'SEO Tool Initialized', 5
  );
}

function seo_setupTriggers() {
  var existing = ScriptApp.getProjectTriggers();
  existing.forEach(function(t) {
    if (t.getHandlerFunction() === 'seo_pollAndFetchResults') {
      ScriptApp.deleteTrigger(t);
    }
  });
  ScriptApp.newTrigger('seo_pollAndFetchResults')
    .timeBased()
    .everyMinutes(5)
    .create();
  SpreadsheetApp.getActiveSpreadsheet().toast('Poll trigger set to every 5 minutes', 'Triggers Configured', 5);
}

// =====================================================================================
// | API UTILITIES                                                                      |
// =====================================================================================

function seo_apiPost(endpoint, payload) {
  return seo_apiCall_('post', endpoint, payload);
}

function seo_apiGet(endpoint) {
  return seo_apiCall_('get', endpoint, null);
}

function seo_apiCall_(method, endpoint, payload) {
  var url = SEO_CONFIG.DATAFORSEO_BASE + endpoint;
  var credentials = Utilities.base64Encode(
    SEO_CONFIG.DATAFORSEO_LOGIN + ':' + SEO_CONFIG.DATAFORSEO_PASSWORD
  );
  var options = {
    method: method,
    contentType: 'application/json',
    headers: { 'Authorization': 'Basic ' + credentials },
    muteHttpExceptions: true
  };
  if (payload) {
    options.payload = JSON.stringify(payload);
  }
  var response = UrlFetchApp.fetch(url, options);
  var json = JSON.parse(response.getContentText());
  if (json.status_code !== 20000) {
    Logger.log('DataForSEO API Error [' + endpoint + ']: ' + json.status_code + ' ' + json.status_message);
  }
  return json;
}

function seo_geminiCall(prompt, schema) {
  var url = 'https://generativelanguage.googleapis.com/v1beta/models/'
    + SEO_CONFIG.GEMINI_MODEL + ':generateContent?key=' + SEO_CONFIG.GEMINI_API_KEY;
  var payload = {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: {}
  };
  if (schema) {
    payload.generationConfig.responseMimeType = 'application/json';
    payload.generationConfig.responseSchema = schema;
  }
  var response = UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  });
  var json = JSON.parse(response.getContentText());
  try {
    var text = json.candidates[0].content.parts[0].text;
    return schema ? JSON.parse(text) : text;
  } catch (e) {
    Logger.log('Gemini error: ' + e.message);
    return schema ? [] : '';
  }
}

// =====================================================================================
// | TASK QUEUE MANAGEMENT                                                              |
// =====================================================================================

function seo_addTasksToQueue(tasks) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = seo_getOrCreateSheet(ss, SEO_SHEETS.TASK_QUEUE);
  var rows = tasks.map(function(t) {
    return [
      t.taskId, t.type, 'posted', t.runDate,
      new Date().toISOString(), '', t.keywordOrTarget, t.extraData || ''
    ];
  });
  if (rows.length > 0) {
    sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
  }
}

function seo_getTasksByStatus(status, type) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SEO_SHEETS.TASK_QUEUE.name);
  if (!sheet || sheet.getLastRow() < 2) return [];
  var data = sheet.getDataRange().getValues();
  var headers = data[0];
  var result = [];
  for (var i = 1; i < data.length; i++) {
    var row = data[i];
    if (row[headers.indexOf('Status')] === status &&
        (!type || row[headers.indexOf('Type')] === type)) {
      result.push({
        rowIndex: i + 1,
        taskId: row[headers.indexOf('Task ID')],
        type: row[headers.indexOf('Type')],
        status: row[headers.indexOf('Status')],
        runDate: row[headers.indexOf('Run Date')],
        keywordOrTarget: row[headers.indexOf('Keyword/Target')],
        extraData: row[headers.indexOf('Extra Data')]
      });
    }
  }
  return result;
}

function seo_updateTaskStatus(rowIndex, newStatus) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SEO_SHEETS.TASK_QUEUE.name);
  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  var statusCol = headers.indexOf('Status') + 1;
  var completedCol = headers.indexOf('Completed At') + 1;
  sheet.getRange(rowIndex, statusCol).setValue(newStatus);
  if (newStatus === 'processed' || newStatus === 'error') {
    sheet.getRange(rowIndex, completedCol).setValue(new Date().toISOString());
  }
}

// =====================================================================================
// | DATA LOADING                                                                       |
// =====================================================================================

function seo_loadKeywords() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SEO_CONFIG.KEYWORDS_SHEET);
  if (!sheet) {
    Logger.log('Keywords sheet "' + SEO_CONFIG.KEYWORDS_SHEET + '" not found.');
    return [];
  }
  var data = sheet.getDataRange().getValues();
  if (data.length < 2) return [];
  var headers = data[0];
  var kwIdx = headers.indexOf('Keywords');
  var filterIdx = headers.indexOf(SEO_CONFIG.KEYWORDS_FILTER_COLUMN);
  var landingIdx = headers.indexOf('Landings');
  if (kwIdx === -1) { Logger.log('Keywords column not found'); return []; }

  var results = [];
  for (var i = 1; i < data.length; i++) {
    var keyword = String(data[i][kwIdx]).trim();
    if (!keyword) continue;
    if (filterIdx !== -1) {
      var filterVal = String(data[i][filterIdx]).toLowerCase().trim();
      if (filterVal !== 'in' && filterVal !== 'both') continue;
    }
    results.push({
      keyword: keyword,
      landing: landingIdx !== -1 ? String(data[i][landingIdx]).trim() : ''
    });
  }
  Logger.log('Loaded ' + results.length + ' keywords');
  return results;
}

function seo_loadCompetitors() {
  var competitors = [];
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var configSheet = ss.getSheetByName(SEO_SHEETS.CONFIG.name);
  if (configSheet) {
    var data = configSheet.getDataRange().getValues();
    for (var i = 1; i < data.length; i++) {
      if (String(data[i][0]).trim() === 'competitors' && data[i][1]) {
        var vals = String(data[i][1]).split(',').map(function(s) { return s.trim(); })
          .filter(function(s) { return s.length > 0; });
        competitors = competitors.concat(vals);
      }
    }
  }
  var unique = {};
  competitors.forEach(function(c) { unique[c.toLowerCase()] = c; });
  return Object.keys(unique).map(function(k) { return unique[k]; });
}

function seo_getConfigValue(key) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SEO_SHEETS.CONFIG.name);
  if (!sheet) return '';
  var data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][0]).trim() === key) return String(data[i][1]).trim();
  }
  return '';
}

function seo_setConfigValue(key, value) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SEO_SHEETS.CONFIG.name);
  if (!sheet) return;
  var data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][0]).trim() === key) {
      sheet.getRange(i + 1, 2).setValue(value);
      return;
    }
  }
  sheet.appendRow([key, value]);
}

// =====================================================================================
// | MASTER WORKFLOW                                                                    |
// =====================================================================================

function seo_runWeeklyTracking() {
  Logger.log('========== SEO WEEKLY TRACKING START ==========');
  var runDate = seo_dateStr(new Date());
  seo_setConfigValue('last_serp_run', runDate);

  seo_postSerpTasks(runDate);
  seo_postOnPageAudit(runDate);
  seo_postLLMPresenceTasks(runDate);

  SpreadsheetApp.getActiveSpreadsheet().toast(
    'Async tasks posted. Results will be fetched automatically.',
    'Weekly Tracking Started', 10
  );
  Logger.log('========== SEO WEEKLY TRACKING: TASKS POSTED ==========');
}

function seo_runLiveAnalysis() {
  Logger.log('========== SEO LIVE ANALYSIS START ==========');
  var runDate = seo_dateStr(new Date());

  seo_fetchBacklinksSummary(runDate);
  seo_fetchCompetitorPositions(runDate);
  seo_fetchKeywordIdeas();
  seo_fetchLLMMentions();

  SpreadsheetApp.getActiveSpreadsheet().toast(
    'Live analysis complete.', 'Analysis Done', 5
  );
  Logger.log('========== SEO LIVE ANALYSIS COMPLETE ==========');
}

function seo_pollAndFetchResults() {
  var postedTasks = seo_getTasksByStatus('posted');
  if (postedTasks.length === 0) return;

  var serpTasks = postedTasks.filter(function(t) { return t.type === 'serp'; });
  var aiModeTasks = postedTasks.filter(function(t) { return t.type === 'serp_ai_mode'; });
  var onpageTasks = postedTasks.filter(function(t) { return t.type === 'onpage'; });

  if (serpTasks.length > 0) seo_pollSerpTasks_(serpTasks);
  if (aiModeTasks.length > 0) seo_pollAIModeTasks_(aiModeTasks);
  if (onpageTasks.length > 0) seo_pollOnPageTasks_(onpageTasks);

  var remaining = seo_getTasksByStatus('posted');
  if (remaining.length === 0) {
    Logger.log('All async tasks processed. Running post-processing...');
    seo_runAbovePositionBacklinks_();
  }
}

// =====================================================================================
// | SERP / POSITION TRACKING                                                           |
// =====================================================================================

function seo_postSerpTasks(runDate) {
  var keywords = seo_loadKeywords();
  if (keywords.length === 0) { Logger.log('No keywords to track'); return; }

  var allQueueEntries = [];
  for (var batch = 0; batch < keywords.length; batch += SEO_CONFIG.MAX_TASKS_PER_BATCH) {
    var chunk = keywords.slice(batch, batch + SEO_CONFIG.MAX_TASKS_PER_BATCH);
    var tasks = chunk.map(function(kw, idx) {
      return {
        keyword: kw.keyword,
        location_code: SEO_CONFIG.LOCATION_CODE,
        language_code: SEO_CONFIG.LANGUAGE_CODE,
        device: SEO_CONFIG.DEVICE,
        depth: SEO_CONFIG.SERP_DEPTH,
        tag: runDate + '|' + kw.keyword,
        load_async_ai_overview: true,
        people_also_ask_click_depth: 1
      };
    });

    var resp = seo_apiPost('serp/google/organic/task_post', tasks);
    if (resp.status_code === 20000 && resp.tasks) {
      resp.tasks.forEach(function(task, idx) {
        if (task.status_code === 20100) {
          allQueueEntries.push({
            taskId: task.id,
            type: 'serp',
            runDate: runDate,
            keywordOrTarget: chunk[idx].keyword,
            extraData: chunk[idx].landing
          });
        } else {
          Logger.log('SERP task error for "' + chunk[idx].keyword + '": ' + task.status_message);
        }
      });
    }
  }
  seo_addTasksToQueue(allQueueEntries);
  Logger.log('Posted ' + allQueueEntries.length + ' SERP tasks');
}

function seo_pollSerpTasks_(tasks) {
  var readyResp = seo_apiGet('serp/google/organic/tasks_ready');
  if (readyResp.status_code !== 20000 || !readyResp.tasks) return;

  var readyIds = {};
  readyResp.tasks.forEach(function(t) {
    if (t.result) {
      t.result.forEach(function(r) { readyIds[r.id] = true; });
    }
  });

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var posSheet = seo_getOrCreateSheet(ss, SEO_SHEETS.POSITION_TRACKING);
  var compSheet = seo_getOrCreateSheet(ss, SEO_SHEETS.COMPETITORS);

  tasks.forEach(function(task) {
    if (!readyIds[task.taskId]) return;

    var resultResp = seo_apiGet('serp/google/organic/task_get/advanced/' + task.taskId);
    if (resultResp.status_code !== 20000 || !resultResp.tasks || !resultResp.tasks[0].result) {
      seo_updateTaskStatus(task.rowIndex, 'error');
      return;
    }

    var result = resultResp.tasks[0].result[0];
    seo_processSerpResult_(posSheet, compSheet, task, result);
    seo_updateTaskStatus(task.rowIndex, 'processed');
  });
}

function seo_processSerpResult_(posSheet, compSheet, task, result) {
  var items = result.items || [];
  var runDate = task.runDate;
  var keyword = task.keywordOrTarget;
  var landing = task.extraData || '';
  var competitors = seo_loadCompetitors();
  var siteDomain = SEO_CONFIG.SITE_DOMAIN.toLowerCase();

  var myPosition = null;
  var myUrl = '';
  var aboveUrl1 = '';
  var aboveUrl2 = '';
  var hasAIOverview = false;
  var serpFeatures = [];
  var paaQuestions = [];
  var relatedSearches = [];

  var organicResults = [];

  items.forEach(function(item) {
    if (item.type === 'organic') {
      organicResults.push(item);
    } else if (item.type === 'ai_overview') {
      hasAIOverview = true;
      serpFeatures.push('ai_overview');
    } else if (item.type === 'people_also_ask') {
      if (item.items) {
        item.items.forEach(function(paa) {
          paaQuestions.push(paa.title || '');
        });
      }
      serpFeatures.push('people_also_ask');
    } else if (item.type === 'related_searches') {
      if (item.items) {
        item.items.forEach(function(rs) {
          relatedSearches.push(rs.title || '');
        });
      }
      serpFeatures.push('related_searches');
    } else if (['featured_snippet', 'knowledge_graph', 'local_pack', 'video',
                 'top_stories', 'images', 'shopping'].indexOf(item.type) !== -1) {
      if (serpFeatures.indexOf(item.type) === -1) serpFeatures.push(item.type);
    }
  });

  organicResults.forEach(function(item) {
    var domain = (item.domain || '').toLowerCase();
    if (domain.indexOf(siteDomain) !== -1) {
      if (myPosition === null) {
        myPosition = item.rank_group;
        myUrl = item.url || '';
      }
    }
  });

  if (myPosition !== null) {
    organicResults.forEach(function(item) {
      var domain = (item.domain || '').toLowerCase();
      if (domain.indexOf(siteDomain) !== -1) return;
      if (item.rank_group === myPosition - 1) aboveUrl1 = item.url || '';
      if (item.rank_group === myPosition - 2) aboveUrl2 = item.url || '';
    });
  }

  var previousPos = seo_getPreviousPosition_(keyword);
  var change = (previousPos !== null && myPosition !== null) ? previousPos - myPosition : '';
  var resultType = myPosition !== null ? 'Own' : 'Not Found';

  posSheet.appendRow([
    runDate, keyword, landing, myPosition || 'N/A', previousPos || 'N/A',
    change, myUrl, resultType, aboveUrl1, aboveUrl2,
    hasAIOverview, serpFeatures.join(', '),
    paaQuestions.slice(0, 10).join(' | '),
    relatedSearches.slice(0, 10).join(' | ')
  ]);

  organicResults.forEach(function(item) {
    var domain = (item.domain || '').toLowerCase();
    var isCompetitor = competitors.some(function(c) {
      return domain.indexOf(c.toLowerCase()) !== -1;
    });
    if (isCompetitor) {
      var prevCompPos = seo_getPreviousCompetitorPosition_(domain, keyword);
      var compChange = (prevCompPos !== null) ? prevCompPos - item.rank_group : '';
      compSheet.appendRow([
        runDate, domain, keyword, item.rank_group, item.url || '',
        prevCompPos || 'N/A', compChange, '', ''
      ]);
    }
  });
}

function seo_getPreviousPosition_(keyword) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SEO_SHEETS.POSITION_TRACKING.name);
  if (!sheet || sheet.getLastRow() < 2) return null;
  var data = sheet.getDataRange().getValues();
  var today = seo_dateStr(new Date());
  for (var i = data.length - 1; i >= 1; i--) {
    if (String(data[i][1]).trim() === keyword && String(data[i][0]) !== today) {
      var pos = data[i][3];
      return (pos !== 'N/A' && pos !== '') ? Number(pos) : null;
    }
  }
  return null;
}

function seo_getPreviousCompetitorPosition_(domain, keyword) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SEO_SHEETS.COMPETITORS.name);
  if (!sheet || sheet.getLastRow() < 2) return null;
  var data = sheet.getDataRange().getValues();
  var today = seo_dateStr(new Date());
  for (var i = data.length - 1; i >= 1; i--) {
    if (String(data[i][1]).toLowerCase() === domain.toLowerCase() &&
        String(data[i][2]).trim() === keyword &&
        String(data[i][0]) !== today) {
      return Number(data[i][3]);
    }
  }
  return null;
}

// =====================================================================================
// | BACKLINKS MODULE                                                                   |
// =====================================================================================

function seo_fetchBacklinksSummary(runDate) {
  runDate = runDate || seo_dateStr(new Date());
  Logger.log('Fetching backlinks summary for ' + SEO_CONFIG.SITE_DOMAIN);

  var resp = seo_apiPost('backlinks/summary/live', [{
    target: SEO_CONFIG.SITE_DOMAIN,
    include_subdomains: true,
    backlinks_status_type: 'all'
  }]);

  if (resp.status_code !== 20000 || !resp.tasks || !resp.tasks[0].result) {
    Logger.log('Backlinks summary fetch failed');
    return;
  }

  var r = resp.tasks[0].result[0];
  var newLostResp = seo_apiPost('backlinks/bulk_new_lost_backlinks/live', [{
    targets: [SEO_CONFIG.SITE_DOMAIN]
  }]);

  var newBl = 0, lostBl = 0, newRef = 0, lostRef = 0;
  if (newLostResp.status_code === 20000 && newLostResp.tasks && newLostResp.tasks[0].result) {
    var nlr = newLostResp.tasks[0].result[0];
    newBl = nlr.new_backlinks || 0;
    lostBl = nlr.lost_backlinks || 0;
    newRef = nlr.new_referring_domains || 0;
    lostRef = nlr.lost_referring_domains || 0;
  }

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = seo_getOrCreateSheet(ss, SEO_SHEETS.BACKLINKS_OVERVIEW);
  sheet.appendRow([
    runDate, SEO_CONFIG.SITE_DOMAIN,
    r.backlinks || 0, r.referring_domains || 0,
    r.rank || 0, r.dofollow || 0, r.nofollow || 0,
    newBl, lostBl, newRef, lostRef, r.broken_backlinks || 0
  ]);

  seo_setConfigValue('last_backlinks_run', runDate);
  Logger.log('Backlinks summary saved: ' + (r.backlinks || 0) + ' backlinks, ' +
    (r.referring_domains || 0) + ' referring domains');
}

function seo_runAbovePositionBacklinks_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var posSheet = ss.getSheetByName(SEO_SHEETS.POSITION_TRACKING.name);
  if (!posSheet || posSheet.getLastRow() < 2) return;

  var data = posSheet.getDataRange().getValues();
  var headers = data[0];
  var runDateIdx = headers.indexOf('Run Date');
  var kwIdx = headers.indexOf('Keyword');
  var posIdx = headers.indexOf('Position');
  var above1Idx = headers.indexOf('Above URL 1');
  var above2Idx = headers.indexOf('Above URL 2');

  var latestRun = seo_getConfigValue('last_serp_run');
  var detailSheet = seo_getOrCreateSheet(ss, SEO_SHEETS.BACKLINKS_DETAIL);
  var processed = 0;

  for (var i = 1; i < data.length && processed < 30; i++) {
    if (String(data[i][runDateIdx]) !== latestRun) continue;
    var keyword = data[i][kwIdx];
    var ourPos = data[i][posIdx];
    var above1 = String(data[i][above1Idx]).trim();
    var above2 = String(data[i][above2Idx]).trim();
    var urls = [above1, above2].filter(function(u) { return u && u !== 'N/A' && u !== ''; });

    urls.forEach(function(url) {
      var domain = seo_extractDomain_(url);
      var resp = seo_apiPost('backlinks/summary/live', [{ target: domain, include_subdomains: true }]);
      if (resp.status_code === 20000 && resp.tasks && resp.tasks[0].result) {
        var r = resp.tasks[0].result[0];
        var anchorResp = seo_apiPost('backlinks/anchors/live', [{
          target: domain, limit: 5, order_by: ['backlinks,desc']
        }]);
        var topAnchors = '';
        if (anchorResp.status_code === 20000 && anchorResp.tasks && anchorResp.tasks[0].result) {
          var items = anchorResp.tasks[0].result[0].items || [];
          topAnchors = items.map(function(a) { return a.anchor || ''; }).join(', ');
        }

        var compPosition = (url === above1) ?
          (ourPos !== 'N/A' ? Number(ourPos) - 1 : '') :
          (ourPos !== 'N/A' ? Number(ourPos) - 2 : '');

        detailSheet.appendRow([
          latestRun, keyword, ourPos, url, compPosition,
          r.backlinks || 0, r.referring_domains || 0, r.rank || 0, topAnchors
        ]);
      }
      processed++;
    });
  }
  Logger.log('Processed above-position backlinks for ' + processed + ' URLs');
}

function seo_extractDomain_(url) {
  try {
    var match = url.match(/^https?:\/\/([^\/]+)/);
    return match ? match[1] : url;
  } catch (e) {
    return url;
  }
}

// =====================================================================================
// | ON-PAGE AUDIT                                                                      |
// =====================================================================================

function seo_postOnPageAudit(runDate) {
  runDate = runDate || seo_dateStr(new Date());
  Logger.log('Posting on-page audit for ' + SEO_CONFIG.SITE_DOMAIN);

  var resp = seo_apiPost('on_page/task_post', [{
    target: SEO_CONFIG.SITE_DOMAIN,
    max_crawl_pages: SEO_CONFIG.ONPAGE_MAX_CRAWL_PAGES,
    load_resources: true,
    enable_javascript: true,
    calculate_keyword_density: true,
    tag: runDate
  }]);

  if (resp.status_code === 20000 && resp.tasks && resp.tasks[0].id) {
    seo_addTasksToQueue([{
      taskId: resp.tasks[0].id,
      type: 'onpage',
      runDate: runDate,
      keywordOrTarget: SEO_CONFIG.SITE_DOMAIN
    }]);
    seo_setConfigValue('last_onpage_run', runDate);
    Logger.log('On-page audit task posted: ' + resp.tasks[0].id);
  } else {
    Logger.log('On-page audit post failed');
  }
}

function seo_pollOnPageTasks_(tasks) {
  tasks.forEach(function(task) {
    var summaryResp = seo_apiGet('on_page/summary/' + task.taskId);
    if (summaryResp.status_code !== 20000 || !summaryResp.tasks) return;

    var summaryResult = summaryResp.tasks[0].result;
    if (!summaryResult || !summaryResult[0]) return;

    var crawlProgress = summaryResult[0].crawl_progress;
    if (crawlProgress !== 'finished') {
      Logger.log('On-page crawl in progress: ' + crawlProgress);
      return;
    }

    seo_processOnPageResults_(task, summaryResult[0]);
    seo_updateTaskStatus(task.rowIndex, 'processed');
  });
}

function seo_processOnPageResults_(task, summary) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var auditSheet = seo_getOrCreateSheet(ss, SEO_SHEETS.ONPAGE_AUDIT);
  var trendsSheet = seo_getOrCreateSheet(ss, SEO_SHEETS.ONPAGE_TRENDS);
  var runDate = task.runDate;

  var pagesResp = seo_apiPost('on_page/pages', [{
    id: task.taskId,
    limit: 100,
    order_by: ['meta.external_links_count,desc']
  }]);

  var allIssues = { critical: 0, warnings: 0, notices: 0 };
  var brokenLinks = 0, dupTitles = 0, dupDescs = 0, missingH1 = 0, missingAlt = 0, slowPages = 0;
  var pageRows = [];

  if (pagesResp.status_code === 20000 && pagesResp.tasks && pagesResp.tasks[0].result) {
    var pages = pagesResp.tasks[0].result[0].items || [];
    pages.forEach(function(page) {
      var checks = page.checks || {};
      var issues = [];
      Object.keys(checks).forEach(function(key) {
        if (checks[key] === true) issues.push(key);
      });

      if (checks.is_broken) brokenLinks++;
      if (checks.duplicate_title) dupTitles++;
      if (checks.duplicate_description) dupDescs++;
      if (checks.no_h1_tag) missingH1++;
      if (checks.no_image_alt) missingAlt++;
      if (page.page_timing && page.page_timing.time_to_interactive > 5000) slowPages++;

      var severity = seo_classifyIssueSeverity_(issues);
      allIssues.critical += severity.critical;
      allIssues.warnings += severity.warnings;
      allIssues.notices += severity.notices;

      pageRows.push([
        runDate, page.url || '', page.status_code || '',
        (page.meta && page.meta.title) || '', (page.meta && page.meta.title) ? page.meta.title.length : 0,
        (page.meta && page.meta.description) || '',
        (page.meta && page.meta.description) ? page.meta.description.length : 0,
        (page.meta && page.meta.htags && page.meta.htags.h1) ? page.meta.htags.h1.join('; ') : '',
        (page.meta && page.meta.canonical) || '',
        page.meta ? (page.meta.is_indexable !== false) : true,
        page.onpage_score || 0,
        JSON.stringify(issues),
        ''
      ]);
    });
  }

  if (pageRows.length > 0) {
    auditSheet.getRange(auditSheet.getLastRow() + 1, 1, pageRows.length, pageRows[0].length)
      .setValues(pageRows);
  }

  var totalIssues = allIssues.critical + allIssues.warnings + allIssues.notices;
  trendsSheet.appendRow([
    runDate, summary.crawl_status ? summary.crawl_status.pages_crawled : 0,
    totalIssues, allIssues.critical, allIssues.warnings, allIssues.notices,
    brokenLinks, dupTitles, dupDescs, missingH1, missingAlt, slowPages
  ]);

  if (pageRows.length > 0) {
    seo_generateOnPageRecommendations(runDate);
  }
  Logger.log('On-page audit processed: ' + totalIssues + ' total issues across ' + pageRows.length + ' pages');
}

function seo_classifyIssueSeverity_(issues) {
  var critical = ['is_broken', 'is_redirect', 'no_index', 'duplicate_content',
    'canonical_to_broken', 'redirect_chain', 'is_orphan_page'];
  var warnings = ['duplicate_title', 'duplicate_description', 'no_h1_tag',
    'title_too_long', 'title_too_short', 'no_description', 'no_image_alt',
    'https_to_http_links', 'size_greater_than_3mb'];
  var result = { critical: 0, warnings: 0, notices: 0 };
  issues.forEach(function(issue) {
    if (critical.indexOf(issue) !== -1) result.critical++;
    else if (warnings.indexOf(issue) !== -1) result.warnings++;
    else result.notices++;
  });
  return result;
}

function seo_generateOnPageRecommendations(runDate) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SEO_SHEETS.ONPAGE_AUDIT.name);
  if (!sheet || sheet.getLastRow() < 2) return;
  var data = sheet.getDataRange().getValues();
  var headers = data[0];
  var runDateIdx = headers.indexOf('Run Date');
  var urlIdx = headers.indexOf('URL');
  var issuesIdx = headers.indexOf('Issues JSON');
  var recsIdx = headers.indexOf('Recommendations');

  var pagesToRecommend = [];
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][runDateIdx]) === runDate && !data[i][recsIdx]) {
      var issues;
      try { issues = JSON.parse(data[i][issuesIdx]); } catch (e) { issues = []; }
      if (issues.length > 0) {
        pagesToRecommend.push({ row: i + 1, url: data[i][urlIdx], issues: issues });
      }
    }
  }

  if (pagesToRecommend.length === 0) return;

  var batchSize = 10;
  for (var b = 0; b < pagesToRecommend.length; b += batchSize) {
    var batch = pagesToRecommend.slice(b, b + batchSize);
    var prompt = 'You are an SEO expert. For each page URL and its list of detected on-page issues, '
      + 'provide 2-3 concise, actionable recommendations to fix the most impactful issues. '
      + 'Focus on what will improve rankings most.\n\n';
    batch.forEach(function(p) {
      prompt += 'URL: ' + p.url + '\nIssues: ' + p.issues.join(', ') + '\n\n';
    });

    var schema = {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          url: { type: 'STRING' },
          recommendations: { type: 'STRING' }
        }
      }
    };

    var recs = seo_geminiCall(prompt, schema);
    if (Array.isArray(recs)) {
      recs.forEach(function(rec, idx) {
        if (batch[idx]) {
          sheet.getRange(batch[idx].row, recsIdx + 1).setValue(rec.recommendations || '');
        }
      });
    }
  }
}

// =====================================================================================
// | COMPETITORS MODULE                                                                 |
// =====================================================================================

function seo_fetchCompetitorPositions(runDate) {
  runDate = runDate || seo_dateStr(new Date());
  var keywords = seo_loadKeywords();
  var competitors = seo_loadCompetitors();
  if (keywords.length === 0 || competitors.length === 0) {
    Logger.log('No keywords or competitors configured');
    return;
  }

  var kwList = keywords.map(function(k) { return k.keyword; });
  var batchSize = 200;

  for (var b = 0; b < kwList.length; b += batchSize) {
    var batch = kwList.slice(b, b + batchSize);
    var resp = seo_apiPost('dataforseo_labs/google/serp_competitors/live', [{
      keywords: batch,
      location_code: SEO_CONFIG.LOCATION_CODE,
      language_code: SEO_CONFIG.LANGUAGE_CODE,
      filters: null,
      limit: 50
    }]);

    if (resp.status_code === 20000 && resp.tasks && resp.tasks[0].result) {
      var items = resp.tasks[0].result[0].items || [];
      var ss = SpreadsheetApp.getActiveSpreadsheet();
      var sheet = seo_getOrCreateSheet(ss, SEO_SHEETS.COMPETITORS);

      items.forEach(function(item) {
        var domain = (item.domain || '').toLowerCase();
        var isTracked = competitors.some(function(c) {
          return domain.indexOf(c.toLowerCase()) !== -1;
        });
        if (isTracked) {
          sheet.appendRow([
            runDate, domain, batch.join('; ').substring(0, 200) + '...',
            item.avg_position || '', '',
            '', '',
            item.etv || 0,
            item.visibility || 0
          ]);
        }
      });
    }
  }
  Logger.log('Competitor positions fetched');
}

// =====================================================================================
// | KEYWORD IDEAS                                                                      |
// =====================================================================================

function seo_fetchKeywordIdeas() {
  var keywords = seo_loadKeywords();
  if (keywords.length === 0) return;
  var runDate = seo_dateStr(new Date());
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = seo_getOrCreateSheet(ss, SEO_SHEETS.KEYWORD_IDEAS);

  var seedKeywords = keywords.slice(0, 5).map(function(k) { return k.keyword; });
  var allSuggestions = [];

  seedKeywords.forEach(function(seed) {
    var resp = seo_apiPost('dataforseo_labs/google/keyword_suggestions/live', [{
      keyword: seed,
      location_code: SEO_CONFIG.LOCATION_CODE,
      language_code: SEO_CONFIG.LANGUAGE_CODE,
      include_seed_keyword: false,
      limit: 20
    }]);

    if (resp.status_code === 20000 && resp.tasks && resp.tasks[0].result) {
      var items = resp.tasks[0].result[0].items || [];
      items.forEach(function(item) {
        var kwInfo = item.keyword_data ? item.keyword_data.keyword_info : {};
        var kwProps = item.keyword_data ? item.keyword_data.keyword_properties : {};
        var intent = item.keyword_data && item.keyword_data.search_intent_info
          ? item.keyword_data.search_intent_info.main_intent : '';
        allSuggestions.push({
          source: seed,
          keyword: item.keyword_data ? item.keyword_data.keyword : '',
          sourceType: 'suggestion',
          volume: kwInfo.search_volume || 0,
          cpc: kwInfo.cpc || 0,
          competition: kwInfo.competition || 0,
          difficulty: kwProps.keyword_difficulty || 0,
          intent: intent
        });
      });
    }

    var relResp = seo_apiPost('dataforseo_labs/google/related_keywords/live', [{
      keyword: seed,
      location_code: SEO_CONFIG.LOCATION_CODE,
      language_code: SEO_CONFIG.LANGUAGE_CODE,
      limit: 10
    }]);

    if (relResp.status_code === 20000 && relResp.tasks && relResp.tasks[0].result) {
      var relItems = relResp.tasks[0].result[0].items || [];
      relItems.forEach(function(item) {
        var kwInfo = item.keyword_data ? item.keyword_data.keyword_info : {};
        var kwProps = item.keyword_data ? item.keyword_data.keyword_properties : {};
        var intent = item.keyword_data && item.keyword_data.search_intent_info
          ? item.keyword_data.search_intent_info.main_intent : '';
        allSuggestions.push({
          source: seed,
          keyword: item.keyword_data ? item.keyword_data.keyword : '',
          sourceType: 'related',
          volume: kwInfo.search_volume || 0,
          cpc: kwInfo.cpc || 0,
          competition: kwInfo.competition || 0,
          difficulty: kwProps.keyword_difficulty || 0,
          intent: intent
        });
      });
    }
  });

  seo_addPAAAndRelatedFromPositionTracking_(allSuggestions, runDate);

  if (allSuggestions.length > 0) {
    var relevanceScores = seo_geminiEvaluateRelevance(allSuggestions);

    var rows = allSuggestions.map(function(s, idx) {
      var rel = relevanceScores[idx] || { score: 0, reasoning: '' };
      return [
        runDate, s.source, s.keyword, s.sourceType,
        s.volume, s.cpc, s.competition, s.difficulty,
        s.intent, rel.score, rel.reasoning
      ];
    });

    sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
    Logger.log('Saved ' + rows.length + ' keyword ideas');
  }
}

function seo_addPAAAndRelatedFromPositionTracking_(suggestions, runDate) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var posSheet = ss.getSheetByName(SEO_SHEETS.POSITION_TRACKING.name);
  if (!posSheet || posSheet.getLastRow() < 2) return;
  var data = posSheet.getDataRange().getValues();
  var headers = data[0];
  var latestRun = seo_getConfigValue('last_serp_run') || runDate;

  for (var i = 1; i < data.length; i++) {
    if (String(data[i][headers.indexOf('Run Date')]) !== latestRun) continue;
    var keyword = data[i][headers.indexOf('Keyword')];
    var paa = String(data[i][headers.indexOf('People Also Ask')]);
    var related = String(data[i][headers.indexOf('Related Searches')]);

    if (paa) {
      paa.split(' | ').forEach(function(q) {
        if (q.trim()) {
          suggestions.push({
            source: keyword, keyword: q.trim(), sourceType: 'people_also_ask',
            volume: 0, cpc: 0, competition: 0, difficulty: 0, intent: ''
          });
        }
      });
    }
    if (related) {
      related.split(' | ').forEach(function(q) {
        if (q.trim()) {
          suggestions.push({
            source: keyword, keyword: q.trim(), sourceType: 'related_search',
            volume: 0, cpc: 0, competition: 0, difficulty: 0, intent: ''
          });
        }
      });
    }
  }
}

function seo_geminiEvaluateRelevance(suggestions) {
  if (suggestions.length === 0) return [];

  var batchSize = 50;
  var allScores = [];

  for (var b = 0; b < suggestions.length; b += batchSize) {
    var batch = suggestions.slice(b, b + batchSize);
    var kwList = batch.map(function(s) {
      return '- "' + s.keyword + '" (volume: ' + s.volume + ', source: ' + s.sourceType + ')';
    }).join('\n');

    var prompt = 'You are an SEO strategist for ' + SEO_CONFIG.SITE_DOMAIN + ', '
      + 'a website about shopping cart migration and e-commerce platform switching.\n\n'
      + 'Rate the relevance of each keyword below on a scale of 1-10 '
      + '(10 = highly relevant to our business, 1 = not relevant). '
      + 'Provide brief reasoning.\n\n' + kwList;

    var schema = {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          keyword: { type: 'STRING' },
          score: { type: 'INTEGER' },
          reasoning: { type: 'STRING' }
        }
      }
    };

    var results = seo_geminiCall(prompt, schema);
    if (Array.isArray(results)) {
      allScores = allScores.concat(results);
    } else {
      batch.forEach(function() { allScores.push({ score: 0, reasoning: 'Evaluation failed' }); });
    }
  }
  return allScores;
}

// =====================================================================================
// | LLM PRESENCE                                                                       |
// =====================================================================================

function seo_postLLMPresenceTasks(runDate) {
  runDate = runDate || seo_dateStr(new Date());
  var keywords = seo_loadKeywords();
  if (keywords.length === 0) return;

  var topKeywords = keywords.slice(0, 20);
  var allQueueEntries = [];

  for (var batch = 0; batch < topKeywords.length; batch += SEO_CONFIG.MAX_TASKS_PER_BATCH) {
    var chunk = topKeywords.slice(batch, batch + SEO_CONFIG.MAX_TASKS_PER_BATCH);
    var tasks = chunk.map(function(kw) {
      return {
        keyword: kw.keyword,
        location_code: SEO_CONFIG.LOCATION_CODE,
        language_code: SEO_CONFIG.LANGUAGE_CODE,
        device: SEO_CONFIG.DEVICE,
        tag: runDate + '|aimode|' + kw.keyword
      };
    });

    var resp = seo_apiPost('serp/google/ai_mode/task_post', tasks);
    if (resp.status_code === 20000 && resp.tasks) {
      resp.tasks.forEach(function(task, idx) {
        if (task.status_code === 20100) {
          allQueueEntries.push({
            taskId: task.id,
            type: 'serp_ai_mode',
            runDate: runDate,
            keywordOrTarget: chunk[idx].keyword
          });
        }
      });
    }
  }
  seo_addTasksToQueue(allQueueEntries);
  Logger.log('Posted ' + allQueueEntries.length + ' AI Mode tasks');
}

function seo_pollAIModeTasks_(tasks) {
  var readyResp = seo_apiGet('serp/google/ai_mode/tasks_ready');
  if (readyResp.status_code !== 20000 || !readyResp.tasks) return;

  var readyIds = {};
  readyResp.tasks.forEach(function(t) {
    if (t.result) {
      t.result.forEach(function(r) { readyIds[r.id] = true; });
    }
  });

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = seo_getOrCreateSheet(ss, SEO_SHEETS.LLM_PRESENCE);

  tasks.forEach(function(task) {
    if (!readyIds[task.taskId]) return;

    var resultResp = seo_apiGet('serp/google/ai_mode/task_get/advanced/' + task.taskId);
    if (resultResp.status_code !== 20000 || !resultResp.tasks || !resultResp.tasks[0].result) {
      seo_updateTaskStatus(task.rowIndex, 'error');
      return;
    }

    var result = resultResp.tasks[0].result[0];
    var items = result.items || [];
    var mentioned = false;
    var citedUrls = [];
    var context = '';

    items.forEach(function(item) {
      if (item.type === 'ai_mode_response') {
        var text = item.text || '';
        if (text.toLowerCase().indexOf(SEO_CONFIG.SITE_DOMAIN.toLowerCase()) !== -1) {
          mentioned = true;
        }
        context = text.substring(0, 500);
        if (item.references) {
          item.references.forEach(function(ref) {
            citedUrls.push(ref.url || '');
          });
        }
      }
    });

    sheet.appendRow([
      task.runDate, task.keywordOrTarget, 'google_ai_mode',
      mentioned, citedUrls.length, '', '',
      citedUrls.slice(0, 5).join(' | '), context
    ]);
    seo_updateTaskStatus(task.rowIndex, 'processed');
  });
}

function seo_fetchLLMMentions() {
  var keywords = seo_loadKeywords();
  if (keywords.length === 0) return;
  var runDate = seo_dateStr(new Date());
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = seo_getOrCreateSheet(ss, SEO_SHEETS.LLM_PRESENCE);
  var topKeywords = keywords.slice(0, 10);

  topKeywords.forEach(function(kw) {
    var resp = seo_apiPost('ai_optimization/llm_mentions/aggregated_metrics/live', [{
      keyword: kw.keyword,
      location_code: SEO_CONFIG.LOCATION_CODE,
      language_code: SEO_CONFIG.LANGUAGE_CODE
    }]);

    if (resp.status_code === 20000 && resp.tasks && resp.tasks[0].result) {
      var items = resp.tasks[0].result[0].items || [];
      items.forEach(function(item) {
        var mentioned = false;
        if (item.top_domains) {
          mentioned = item.top_domains.some(function(d) {
            return (d.domain || '').toLowerCase().indexOf(SEO_CONFIG.SITE_DOMAIN.toLowerCase()) !== -1;
          });
        }
        sheet.appendRow([
          runDate, kw.keyword, item.platform || 'aggregated',
          mentioned, item.mentions_count || 0,
          item.ai_search_volume || 0, item.impressions || 0,
          item.top_domains ? item.top_domains.slice(0, 5).map(function(d) {
            return d.domain || '';
          }).join(' | ') : '',
          ''
        ]);
      });
    }
  });

  seo_setConfigValue('last_llm_run', runDate);
  Logger.log('LLM mentions fetched for ' + topKeywords.length + ' keywords');
}

// =====================================================================================
// | SITE EVALUATION (Manual Trigger)                                                   |
// =====================================================================================

function seo_evaluateSitePrompt() {
  var ui = SpreadsheetApp.getUi();
  var result = ui.prompt(
    'Evaluate a Site',
    'Enter domain or URL to evaluate (e.g., example.com):',
    ui.ButtonSet.OK_CANCEL
  );
  if (result.getSelectedButton() === ui.Button.OK) {
    var url = result.getResponseText().trim();
    if (url) {
      seo_evaluateSite(url);
      ui.alert('Evaluation complete! Check the "' + SEO_SHEETS.SITE_EVALUATION.name + '" sheet.');
    }
  }
}

function seo_evaluateSite(target) {
  Logger.log('Evaluating site: ' + target);
  var domain = seo_extractDomain_(target.indexOf('://') !== -1 ? target : 'https://' + target);
  var date = seo_dateStr(new Date());

  var summaryResp = seo_apiPost('backlinks/summary/live', [{
    target: domain, include_subdomains: true
  }]);

  var rankResp = seo_apiPost('backlinks/bulk_ranks/live', [{
    targets: [domain]
  }]);

  var trafficResp = seo_apiPost('dataforseo_labs/google/bulk_traffic_estimation/live', [{
    targets: [domain],
    location_code: SEO_CONFIG.LOCATION_CODE,
    language_code: SEO_CONFIG.LANGUAGE_CODE
  }]);

  var refDomainsResp = seo_apiPost('backlinks/referring_domains/live', [{
    target: domain, include_subdomains: true, limit: 10,
    order_by: ['rank,desc']
  }]);

  var totalBacklinks = 0, referringDomains = 0, rank = 0;
  var dofollow = 0, nofollow = 0, spamScore = 0;

  if (summaryResp.status_code === 20000 && summaryResp.tasks && summaryResp.tasks[0].result) {
    var s = summaryResp.tasks[0].result[0];
    totalBacklinks = s.backlinks || 0;
    referringDomains = s.referring_domains || 0;
    dofollow = s.dofollow || 0;
    nofollow = s.nofollow || 0;
    spamScore = s.backlinks_spam_score || 0;
  }

  if (rankResp.status_code === 20000 && rankResp.tasks && rankResp.tasks[0].result) {
    var rItems = rankResp.tasks[0].result[0].items || [];
    if (rItems.length > 0) rank = rItems[0].rank || 0;
  }

  var organicTraffic = 0;
  if (trafficResp.status_code === 20000 && trafficResp.tasks && trafficResp.tasks[0].result) {
    var tItems = trafficResp.tasks[0].result[0].items || [];
    if (tItems.length > 0) organicTraffic = tItems[0].organic_etv || 0;
  }

  var topRefDomains = '';
  if (refDomainsResp.status_code === 20000 && refDomainsResp.tasks && refDomainsResp.tasks[0].result) {
    var rdItems = refDomainsResp.tasks[0].result[0].items || [];
    topRefDomains = rdItems.map(function(rd) {
      return (rd.domain || '') + ' (rank:' + (rd.rank || 0) + ')';
    }).join(', ');
  }

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = seo_getOrCreateSheet(ss, SEO_SHEETS.SITE_EVALUATION);
  sheet.appendRow([
    date, domain, rank, totalBacklinks, referringDomains,
    organicTraffic, dofollow, nofollow, topRefDomains, spamScore, ''
  ]);

  Logger.log('Site evaluation saved for ' + domain + ': rank=' + rank +
    ', backlinks=' + totalBacklinks + ', traffic=' + organicTraffic);
}

// =====================================================================================
// | GSC / GA INTEGRATION                                                               |
// =====================================================================================

function seo_runGSCFetch() {
  var endDate = new Date();
  var startDate = new Date();
  startDate.setDate(startDate.getDate() - 7);
  seo_gscFetchData(startDate, endDate);
}

function seo_gscFetchData(startDate, endDate) {
  var siteUrl = 'sc-domain:' + SEO_CONFIG.SITE_DOMAIN;
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = seo_getOrCreateSheet(ss, SEO_SHEETS.GSC_DATA);

  try {
    var apiUrl = 'https://www.googleapis.com/webmasters/v3/sites/'
      + encodeURIComponent(siteUrl) + '/searchAnalytics/query';

    var payload = {
      startDate: seo_dateStr(startDate),
      endDate: seo_dateStr(endDate),
      dimensions: ['query', 'page'],
      rowLimit: 5000,
      startRow: 0
    };

    var response = UrlFetchApp.fetch(apiUrl, {
      method: 'post',
      contentType: 'application/json',
      headers: { 'Authorization': 'Bearer ' + ScriptApp.getOAuthToken() },
      payload: JSON.stringify(payload),
      muteHttpExceptions: true
    });

    var code = response.getResponseCode();
    if (code !== 200) {
      Logger.log('GSC API returned ' + code + ': ' + response.getContentText());
      return;
    }

    var json = JSON.parse(response.getContentText());
    if (!json.rows || json.rows.length === 0) {
      Logger.log('No GSC data returned');
      return;
    }

    var fetchDate = seo_dateStr(new Date());
    var rows = json.rows.map(function(row) {
      return [
        fetchDate,
        row.keys[0],
        row.keys[1],
        row.clicks || 0,
        row.impressions || 0,
        row.ctr ? (row.ctr * 100).toFixed(2) + '%' : '0%',
        row.position ? row.position.toFixed(1) : ''
      ];
    });

    if (rows.length > 0) {
      sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
    }

    seo_setConfigValue('last_gsc_run', fetchDate);
    Logger.log('GSC data saved: ' + rows.length + ' rows');
  } catch (e) {
    Logger.log('GSC fetch error: ' + e.message
      + '. Ensure you have authorized the webmasters.readonly scope.');
  }
}

function seo_runGAFetch() {
  var endDate = new Date();
  var startDate = new Date();
  startDate.setDate(startDate.getDate() - 7);
  seo_gaFetchData(startDate, endDate);
}

function seo_gaFetchData(startDate, endDate) {
  try {
    var propertyId = seo_getConfigValue('ga4_property_id');
    if (!propertyId) {
      Logger.log('GA4 property ID not set in SEO Config. Add key "ga4_property_id".');
      return;
    }

    var request = AnalyticsData.newRunReportRequest();
    request.dateRanges = [AnalyticsData.newDateRange()];
    request.dateRanges[0].startDate = seo_dateStr(startDate);
    request.dateRanges[0].endDate = seo_dateStr(endDate);

    var dimSession = AnalyticsData.newDimension();
    dimSession.name = 'sessionDefaultChannelGroup';
    var dimPage = AnalyticsData.newDimension();
    dimPage.name = 'landingPage';
    request.dimensions = [dimSession, dimPage];

    var metSessions = AnalyticsData.newMetric();
    metSessions.name = 'sessions';
    var metBounce = AnalyticsData.newMetric();
    metBounce.name = 'bounceRate';
    var metEngagement = AnalyticsData.newMetric();
    metEngagement.name = 'engagementRate';
    request.metrics = [metSessions, metBounce, metEngagement];

    var filter = AnalyticsData.newFilterExpression();
    var dimFilter = AnalyticsData.newFilter();
    dimFilter.fieldName = 'sessionDefaultChannelGroup';
    dimFilter.stringFilter = AnalyticsData.newStringFilter();
    dimFilter.stringFilter.matchType = 'EXACT';
    dimFilter.stringFilter.value = 'Organic Search';
    filter.filter = dimFilter;
    request.dimensionFilter = filter;

    request.limit = 1000;

    var response = AnalyticsData.Properties.runReport(request, 'properties/' + propertyId);
    if (response && response.rows) {
      Logger.log('GA4 organic data fetched: ' + response.rows.length + ' rows');
    }

    seo_setConfigValue('last_ga_run', seo_dateStr(new Date()));
  } catch (e) {
    Logger.log('GA4 fetch error: ' + e.message +
      '. Ensure the Google Analytics Data API advanced service is enabled.');
  }
}

// =====================================================================================
// | WEEKLY EMAIL REPORT                                                                |
// =====================================================================================

function seo_sendWeeklyReport() {
  Logger.log('========== BUILDING WEEKLY SEO REPORT ==========');
  var recipients = seo_getConfigValue('report_recipients') || SEO_CONFIG.REPORT_RECIPIENTS.join(',');
  if (!recipients) {
    Logger.log('No report recipients configured');
    return;
  }

  var runDate = seo_getConfigValue('last_serp_run') || seo_dateStr(new Date());
  var html = seo_buildReportHtml_(runDate);

  MailApp.sendEmail({
    to: recipients,
    subject: 'SEO Weekly Report - ' + SEO_CONFIG.SITE_DOMAIN + ' (' + runDate + ')',
    htmlBody: html
  });

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var logSheet = seo_getOrCreateSheet(ss, SEO_SHEETS.REPORTS_LOG);
  logSheet.appendRow([
    new Date().toISOString(), recipients,
    'SEO Weekly Report - ' + runDate, 'Sent',
    'Positions, Backlinks, Competitors, On-Page, Keywords, LLM'
  ]);

  Logger.log('Weekly report sent to ' + recipients);
}

function seo_buildReportHtml_(runDate) {
  var sections = [];

  sections.push(seo_buildPositionSection_(runDate));
  sections.push(seo_buildCompetitorSection_(runDate));
  sections.push(seo_buildBacklinksSection_(runDate));
  sections.push(seo_buildOnPageSection_(runDate));
  sections.push(seo_buildKeywordIdeasSection_(runDate));
  sections.push(seo_buildLLMSection_(runDate));

  var html = '<!DOCTYPE html><html><head><style>'
    + 'body { font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; color: #333; }'
    + 'h1 { color: #1a73e8; border-bottom: 2px solid #1a73e8; padding-bottom: 10px; }'
    + 'h2 { color: #34a853; margin-top: 30px; }'
    + 'table { border-collapse: collapse; width: 100%; margin: 10px 0; }'
    + 'th, td { border: 1px solid #ddd; padding: 8px; text-align: left; font-size: 13px; }'
    + 'th { background: #f1f3f4; font-weight: bold; }'
    + '.up { color: #34a853; font-weight: bold; }'
    + '.down { color: #ea4335; font-weight: bold; }'
    + '.neutral { color: #999; }'
    + '.badge { display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 12px; }'
    + '.badge-good { background: #e6f4ea; color: #137333; }'
    + '.badge-bad { background: #fce8e6; color: #c5221f; }'
    + '.badge-warn { background: #fef7e0; color: #b05a00; }'
    + '.summary-box { background: #f8f9fa; padding: 15px; border-radius: 8px; margin: 10px 0; }'
    + '</style></head><body>';

  html += '<h1>SEO Weekly Report: ' + SEO_CONFIG.SITE_DOMAIN + '</h1>';
  html += '<p>Report date: ' + runDate + '</p>';
  html += sections.join('');
  html += '<hr><p style="color:#999;font-size:11px;">Generated by SEO Tool for Google Sheets</p>';
  html += '</body></html>';
  return html;
}

function seo_buildPositionSection_(runDate) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SEO_SHEETS.POSITION_TRACKING.name);
  if (!sheet || sheet.getLastRow() < 2) return '<h2>Position Tracking</h2><p>No data yet.</p>';

  var data = sheet.getDataRange().getValues();
  var headers = data[0];
  var currentRows = [];
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][headers.indexOf('Run Date')]) === runDate) {
      currentRows.push(data[i]);
    }
  }
  if (currentRows.length === 0) return '<h2>Position Tracking</h2><p>No data for this run.</p>';

  var movedUp = 0, movedDown = 0, unchanged = 0, notFound = 0;
  var topMovers = [];

  currentRows.forEach(function(row) {
    var change = row[headers.indexOf('Change')];
    var pos = row[headers.indexOf('Position')];
    if (pos === 'N/A') { notFound++; return; }
    if (change === '' || change === 0) { unchanged++; return; }
    if (Number(change) > 0) movedUp++;
    else movedDown++;
    topMovers.push({
      keyword: row[headers.indexOf('Keyword')],
      position: pos,
      change: Number(change),
      url: row[headers.indexOf('URL Found')]
    });
  });

  topMovers.sort(function(a, b) { return Math.abs(b.change) - Math.abs(a.change); });
  topMovers = topMovers.slice(0, 10);

  var html = '<h2>Position Tracking</h2>';
  html += '<div class="summary-box">';
  html += '<span class="badge badge-good">Up: ' + movedUp + '</span> ';
  html += '<span class="badge badge-bad">Down: ' + movedDown + '</span> ';
  html += '<span class="badge badge-warn">Unchanged: ' + unchanged + '</span> ';
  html += '<span class="badge">Not Found: ' + notFound + '</span>';
  html += ' | Total keywords: ' + currentRows.length;
  html += '</div>';

  if (topMovers.length > 0) {
    html += '<h3>Top Movers</h3><table><tr><th>Keyword</th><th>Position</th><th>Change</th></tr>';
    topMovers.forEach(function(m) {
      var cls = m.change > 0 ? 'up' : 'down';
      var arrow = m.change > 0 ? '&#9650; +' : '&#9660; ';
      html += '<tr><td>' + m.keyword + '</td><td>' + m.position + '</td>'
        + '<td class="' + cls + '">' + arrow + m.change + '</td></tr>';
    });
    html += '</table>';
  }
  return html;
}

function seo_buildCompetitorSection_(runDate) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SEO_SHEETS.COMPETITORS.name);
  if (!sheet || sheet.getLastRow() < 2) return '<h2>Competitor Tracking</h2><p>No data yet.</p>';

  var data = sheet.getDataRange().getValues();
  var headers = data[0];
  var currentRows = [];
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][headers.indexOf('Run Date')]) === runDate) {
      currentRows.push(data[i]);
    }
  }
  if (currentRows.length === 0) return '<h2>Competitor Tracking</h2><p>No data for this run.</p>';

  var html = '<h2>Competitor Tracking</h2>';
  html += '<table><tr><th>Competitor</th><th>Keyword</th><th>Position</th><th>Change</th></tr>';
  currentRows.slice(0, 20).forEach(function(row) {
    var change = row[headers.indexOf('Change')];
    var cls = 'neutral';
    var text = '-';
    if (change !== '' && change !== 0) {
      cls = Number(change) > 0 ? 'down' : 'up';
      text = (Number(change) > 0 ? '&#9660; ' : '&#9650; +') + Math.abs(Number(change));
    }
    html += '<tr><td>' + row[headers.indexOf('Competitor Domain')]
      + '</td><td>' + row[headers.indexOf('Keyword')]
      + '</td><td>' + row[headers.indexOf('Position')]
      + '</td><td class="' + cls + '">' + text + '</td></tr>';
  });
  html += '</table>';
  return html;
}

function seo_buildBacklinksSection_(runDate) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SEO_SHEETS.BACKLINKS_OVERVIEW.name);
  if (!sheet || sheet.getLastRow() < 2) return '<h2>Backlinks Trend</h2><p>No data yet.</p>';

  var data = sheet.getDataRange().getValues();
  var headers = data[0];
  var latest = data[data.length - 1];
  var prev = data.length > 2 ? data[data.length - 2] : null;

  var html = '<h2>Backlinks Trend</h2>';
  html += '<div class="summary-box">';
  html += '<strong>Total Backlinks:</strong> ' + latest[headers.indexOf('Total Backlinks')];
  html += ' | <strong>Referring Domains:</strong> ' + latest[headers.indexOf('Referring Domains')];
  html += ' | <strong>Domain Rank:</strong> ' + latest[headers.indexOf('Rank')];
  html += '</div>';
  html += '<table><tr><th>Metric</th><th>Current</th><th>Previous</th><th>Change</th></tr>';

  ['Total Backlinks', 'Referring Domains', 'Rank'].forEach(function(metric) {
    var idx = headers.indexOf(metric);
    var curr = Number(latest[idx]) || 0;
    var prevVal = prev ? (Number(prev[idx]) || 0) : 0;
    var delta = curr - prevVal;
    var cls = delta > 0 ? 'up' : (delta < 0 ? 'down' : 'neutral');
    html += '<tr><td>' + metric + '</td><td>' + curr + '</td><td>' + prevVal
      + '</td><td class="' + cls + '">' + (delta > 0 ? '+' : '') + delta + '</td></tr>';
  });

  html += '</table>';
  html += '<p>New: ' + latest[headers.indexOf('New Backlinks')]
    + ' | Lost: ' + latest[headers.indexOf('Lost Backlinks')]
    + ' | New Ref Domains: ' + latest[headers.indexOf('New Ref Domains')]
    + ' | Lost Ref Domains: ' + latest[headers.indexOf('Lost Ref Domains')] + '</p>';
  return html;
}

function seo_buildOnPageSection_(runDate) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SEO_SHEETS.ONPAGE_TRENDS.name);
  if (!sheet || sheet.getLastRow() < 2) return '<h2>On-Page Audit</h2><p>No data yet.</p>';

  var data = sheet.getDataRange().getValues();
  var headers = data[0];
  var latest = data[data.length - 1];
  var prev = data.length > 2 ? data[data.length - 2] : null;

  var html = '<h2>On-Page Audit</h2>';
  html += '<div class="summary-box">';
  html += '<strong>Pages Crawled:</strong> ' + latest[headers.indexOf('Pages Crawled')];
  html += ' | <span class="badge badge-bad">Critical: ' + latest[headers.indexOf('Critical')] + '</span>';
  html += ' <span class="badge badge-warn">Warnings: ' + latest[headers.indexOf('Warnings')] + '</span>';
  html += ' <span class="badge">Notices: ' + latest[headers.indexOf('Notices')] + '</span>';
  html += '</div>';

  if (prev) {
    var totalCurr = Number(latest[headers.indexOf('Total Issues')]) || 0;
    var totalPrev = Number(prev[headers.indexOf('Total Issues')]) || 0;
    var delta = totalCurr - totalPrev;
    if (delta > 0) {
      html += '<p class="down">' + delta + ' new issues since last audit</p>';
    } else if (delta < 0) {
      html += '<p class="up">' + Math.abs(delta) + ' issues fixed since last audit</p>';
    } else {
      html += '<p>No change in total issues</p>';
    }
  }

  html += '<table><tr><th>Issue Type</th><th>Count</th>'
    + (prev ? '<th>Previous</th><th>Change</th>' : '') + '</tr>';
  ['Broken Links', 'Duplicate Titles', 'Duplicate Descriptions', 'Missing H1', 'Missing Alt', 'Slow Pages']
    .forEach(function(metric) {
      var idx = headers.indexOf(metric);
      var curr = Number(latest[idx]) || 0;
      html += '<tr><td>' + metric + '</td><td>' + curr + '</td>';
      if (prev) {
        var p = Number(prev[idx]) || 0;
        var d = curr - p;
        var cls = d > 0 ? 'down' : (d < 0 ? 'up' : 'neutral');
        html += '<td>' + p + '</td><td class="' + cls + '">'
          + (d > 0 ? '+' : '') + d + '</td>';
      }
      html += '</tr>';
    });
  html += '</table>';
  return html;
}

function seo_buildKeywordIdeasSection_(runDate) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SEO_SHEETS.KEYWORD_IDEAS.name);
  if (!sheet || sheet.getLastRow() < 2) return '<h2>Keyword Ideas</h2><p>No data yet.</p>';

  var data = sheet.getDataRange().getValues();
  var headers = data[0];
  var currentRows = [];
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][headers.indexOf('Run Date')]) === runDate) {
      currentRows.push(data[i]);
    }
  }
  if (currentRows.length === 0) return '<h2>Keyword Ideas</h2><p>No new ideas this run.</p>';

  currentRows.sort(function(a, b) {
    return Number(b[headers.indexOf('Relevance Score')]) - Number(a[headers.indexOf('Relevance Score')]);
  });

  var top = currentRows.slice(0, 10);
  var html = '<h2>Keyword Ideas (Top 10 by Relevance)</h2>';
  html += '<table><tr><th>Keyword</th><th>Source</th><th>Volume</th>'
    + '<th>Difficulty</th><th>Relevance</th><th>Reasoning</th></tr>';
  top.forEach(function(row) {
    html += '<tr><td>' + row[headers.indexOf('Suggested Keyword')]
      + '</td><td>' + row[headers.indexOf('Source')]
      + '</td><td>' + row[headers.indexOf('Search Volume')]
      + '</td><td>' + row[headers.indexOf('Keyword Difficulty')]
      + '</td><td>' + row[headers.indexOf('Relevance Score')]
      + '</td><td>' + row[headers.indexOf('Relevance Reasoning')]
      + '</td></tr>';
  });
  html += '</table>';
  return html;
}

function seo_buildLLMSection_(runDate) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SEO_SHEETS.LLM_PRESENCE.name);
  if (!sheet || sheet.getLastRow() < 2) return '<h2>LLM Presence</h2><p>No data yet.</p>';

  var data = sheet.getDataRange().getValues();
  var headers = data[0];
  var currentRows = [];
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][headers.indexOf('Run Date')]) === runDate) {
      currentRows.push(data[i]);
    }
  }
  if (currentRows.length === 0) return '<h2>LLM Presence</h2><p>No data for this run.</p>';

  var mentioned = currentRows.filter(function(r) { return r[headers.indexOf('Mentioned')] === true; });

  var html = '<h2>LLM Presence</h2>';
  html += '<div class="summary-box">';
  html += 'Keywords checked: ' + currentRows.length;
  html += ' | Mentioned in: ' + mentioned.length + ' results';
  html += '</div>';

  if (mentioned.length > 0) {
    html += '<table><tr><th>Keyword</th><th>Platform</th><th>Mention Count</th><th>Top URLs Cited</th></tr>';
    mentioned.forEach(function(row) {
      html += '<tr><td>' + row[headers.indexOf('Keyword')]
        + '</td><td>' + row[headers.indexOf('Platform')]
        + '</td><td>' + row[headers.indexOf('Mention Count')]
        + '</td><td>' + row[headers.indexOf('Top URLs Cited')]
        + '</td></tr>';
    });
    html += '</table>';
  }
  return html;
}

// =====================================================================================
// | DIAGNOSTICS                                                                        |
// =====================================================================================

function seo_diagnose() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var lines = [];

  lines.push('=== SEO TOOL DIAGNOSTICS ===');
  lines.push('Timestamp: ' + new Date().toISOString());
  lines.push('Spreadsheet: ' + ss.getName());
  lines.push('');

  lines.push('--- CONFIGURATION ---');
  lines.push('SITE_DOMAIN: ' + SEO_CONFIG.SITE_DOMAIN);
  lines.push('DATAFORSEO_LOGIN: ' + (SEO_CONFIG.DATAFORSEO_LOGIN ? SEO_CONFIG.DATAFORSEO_LOGIN.substring(0, 4) + '****' : 'NOT SET'));
  lines.push('DATAFORSEO_PASSWORD: ' + (SEO_CONFIG.DATAFORSEO_PASSWORD ? '****' + SEO_CONFIG.DATAFORSEO_PASSWORD.slice(-4) : 'NOT SET'));
  lines.push('GEMINI_API_KEY: ' + (SEO_CONFIG.GEMINI_API_KEY ? SEO_CONFIG.GEMINI_API_KEY.substring(0, 6) + '****' : 'NOT SET'));
  lines.push('LOCATION_CODE: ' + SEO_CONFIG.LOCATION_CODE);
  lines.push('LANGUAGE_CODE: ' + SEO_CONFIG.LANGUAGE_CODE);
  lines.push('DEVICE: ' + SEO_CONFIG.DEVICE);
  lines.push('SERP_DEPTH: ' + SEO_CONFIG.SERP_DEPTH);
  lines.push('KEYWORDS_SHEET: ' + SEO_CONFIG.KEYWORDS_SHEET);
  lines.push('KEYWORDS_FILTER_COLUMN: ' + SEO_CONFIG.KEYWORDS_FILTER_COLUMN);
  lines.push('ONPAGE_MAX_CRAWL_PAGES: ' + SEO_CONFIG.ONPAGE_MAX_CRAWL_PAGES);
  lines.push('');

  lines.push('--- SHEETS STATUS ---');
  var allPresent = true;
  Object.keys(SEO_SHEETS).forEach(function(key) {
    var name = SEO_SHEETS[key].name;
    var sheet = ss.getSheetByName(name);
    var status = sheet ? 'OK (' + (sheet.getLastRow() - 1) + ' data rows)' : 'MISSING';
    if (!sheet) allPresent = false;
    lines.push('  ' + name + ': ' + status);
  });
  var kwSheet = ss.getSheetByName(SEO_CONFIG.KEYWORDS_SHEET);
  lines.push('  ' + SEO_CONFIG.KEYWORDS_SHEET + ': ' + (kwSheet ? 'OK (' + (kwSheet.getLastRow() - 1) + ' data rows)' : 'MISSING'));
  lines.push('');

  lines.push('--- KEYWORDS ---');
  var keywords = seo_loadKeywords();
  lines.push('Loaded keywords (filtered): ' + keywords.length);
  if (keywords.length > 0) {
    lines.push('First 5: ' + keywords.slice(0, 5).map(function(k) { return k.keyword; }).join(', '));
  }
  lines.push('');

  lines.push('--- COMPETITORS ---');
  var competitors = seo_loadCompetitors();
  lines.push('Loaded competitors: ' + competitors.length);
  if (competitors.length > 0) {
    lines.push('List: ' + competitors.join(', '));
  }
  lines.push('');

  lines.push('--- SEO CONFIG SHEET VALUES ---');
  var configSheet = ss.getSheetByName(SEO_SHEETS.CONFIG.name);
  if (configSheet && configSheet.getLastRow() > 1) {
    var configData = configSheet.getDataRange().getValues();
    for (var i = 1; i < configData.length; i++) {
      lines.push('  ' + configData[i][0] + ': ' + (configData[i][1] || '(empty)'));
    }
  } else {
    lines.push('  Config sheet not found or empty. Run seo_initializeSheets() first.');
  }
  lines.push('');

  lines.push('--- TASK QUEUE ---');
  var posted = seo_getTasksByStatus('posted');
  var processed = seo_getTasksByStatus('processed');
  var errored = seo_getTasksByStatus('error');
  lines.push('Posted (pending): ' + posted.length);
  lines.push('Processed: ' + processed.length);
  lines.push('Errored: ' + errored.length);
  lines.push('');

  lines.push('--- TRIGGERS ---');
  var triggers = ScriptApp.getProjectTriggers();
  if (triggers.length === 0) {
    lines.push('No triggers configured. Run seo_setupTriggers() or set them manually.');
  } else {
    triggers.forEach(function(t) {
      lines.push('  ' + t.getHandlerFunction() + ' | ' + t.getEventType() +
        (t.getTriggerSource() === ScriptApp.TriggerSource.CLOCK ? ' (time-driven)' : ''));
    });
  }
  lines.push('');

  lines.push('--- API CONNECTIVITY ---');
  try {
    var testResp = seo_apiGet('appendix/user_data');
    if (testResp.status_code === 20000 && testResp.tasks) {
      var userData = testResp.tasks[0].result[0];
      lines.push('DataForSEO: CONNECTED');
      lines.push('  Login: ' + (userData.login || 'N/A'));
      lines.push('  Balance: $' + (userData.money && userData.money.balance != null ? userData.money.balance.toFixed(2) : 'N/A'));
      lines.push('  Rate limit: ' + (userData.rate_limit || 'N/A') + ' req/min');
    } else {
      lines.push('DataForSEO: ERROR - ' + (testResp.status_message || 'Unknown error'));
    }
  } catch (e) {
    lines.push('DataForSEO: FAILED - ' + e.message);
  }
  lines.push('');

  if (!allPresent) {
    lines.push('WARNING: Some sheets are missing. Run seo_initializeSheets() to create them.');
  }
  if (!SEO_CONFIG.DATAFORSEO_LOGIN || !SEO_CONFIG.DATAFORSEO_PASSWORD) {
    lines.push('WARNING: DataForSEO credentials not set. Add DATAFORSEO_LOGIN and DATAFORSEO_PASSWORD to Script Properties.');
  }
  if (!SEO_CONFIG.GEMINI_API_KEY) {
    lines.push('WARNING: Gemini API key not set. On-page recommendations and keyword relevance scoring will not work.');
  }
  if (keywords.length === 0) {
    lines.push('WARNING: No keywords loaded. Populate the "' + SEO_CONFIG.KEYWORDS_SHEET + '" sheet.');
  }
  if (competitors.length === 0) {
    lines.push('WARNING: No competitors configured. Set the "competitors" value in the SEO Config sheet.');
  }

  var output = lines.join('\n');
  Logger.log(output);

  var ui = SpreadsheetApp.getUi();
  ui.alert('SEO Tool Diagnostics', output, ui.ButtonSet.OK);
}

// =====================================================================================
// | HELPERS                                                                            |
// =====================================================================================

function seo_getOrCreateSheet(ss, sheetDef) {
  var sheet = ss.getSheetByName(sheetDef.name);
  if (!sheet) {
    sheet = ss.insertSheet(sheetDef.name);
    sheet.getRange(1, 1, 1, sheetDef.headers.length).setValues([sheetDef.headers]);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, sheetDef.headers.length)
      .setFontWeight('bold')
      .setBackground('#4a86c8')
      .setFontColor('#ffffff');
  }
  return sheet;
}

function seo_dateStr(date) {
  return Utilities.formatDate(date, Session.getScriptTimeZone(), 'yyyy-MM-dd');
}
