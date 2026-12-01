/**
 * =====================================================================================
 * | eCommerce Chaos — YouTube → Episodes sheet sync                                     |
 * =====================================================================================
 * Pulls the channel Atom feed, upserts full episodes into the "Episodes" tab by
 * YouTubeVideoId. Skips YouTube Shorts by default (title contains #shorts or /shorts/).
 *
 * Script Properties (optional):
 * - YOUTUBE_CHANNEL_ID (default: UCMsOvhM0i4mM792iDlchhNg)
 * - SITE_BASE_URL (default: https://ecommercechaos.com)
 *
 * Manual run: ecc_syncYouTubeEpisodes()
 * Optional trigger: time-driven daily/hourly on ecc_syncYouTubeEpisodes
 * =====================================================================================
 */

var ECC_YT = {
  SHEET_NAME: 'Episodes',
  CHANNEL_ID:
    PropertiesService.getScriptProperties().getProperty('YOUTUBE_CHANNEL_ID') ||
    'UCMsOvhM0i4mM792iDlchhNg',
  SITE_BASE_URL:
    PropertiesService.getScriptProperties().getProperty('SITE_BASE_URL') ||
    'https://ecommercechaos.com',
  SKIP_SHORTS: true,
  HEADERS: [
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
    'EpisodeNumber',
    'YouTubeURL',
    'YouTubeVideoId',
    'Duration',
    'Season',
    'IsShort'
  ]
};

var ECC_YT_LOG = '[eCommerceChaos][YouTubeSync]';

function ecc_syncYouTubeEpisodes() {
  Logger.log(ECC_YT_LOG + ' START');
  try {
    var feedUrl =
      'https://www.youtube.com/feeds/videos.xml?channel_id=' + ECC_YT.CHANNEL_ID;
    var resp = UrlFetchApp.fetch(feedUrl, { muteHttpExceptions: true });
    if (resp.getResponseCode() !== 200) {
      throw new Error('Feed HTTP ' + resp.getResponseCode());
    }

    var xml = XmlService.parse(resp.getContentText());
    var root = xml.getRootElement();
    var atom = XmlService.getNamespace('http://www.w3.org/2005/Atom');
    var yt = XmlService.getNamespace('yt', 'http://www.youtube.com/xml/schemas/2015');
    var media = XmlService.getNamespace('media', 'http://search.yahoo.com/mrss/');

    var entries = root.getChildren('entry', atom);
    var sheet = ecc_getOrCreateEpisodesSheet_();
    var data = sheet.getDataRange().getValues();
    var headers = data[0].map(function (h) {
      return String(h).trim();
    });
    var col = function (name) {
      return headers.indexOf(name);
    };
    var videoIdIdx = col('YouTubeVideoId');
    if (videoIdIdx === -1) throw new Error('YouTubeVideoId column missing');

    var existing = {};
    for (var r = 1; r < data.length; r++) {
      var vid = String(data[r][videoIdIdx] || '').trim();
      if (vid) existing[vid] = r + 1; // 1-based sheet row
    }

    var maxEpisode = 0;
    var epIdx = col('EpisodeNumber');
    if (epIdx !== -1) {
      for (var i = 1; i < data.length; i++) {
        var n = parseInt(data[i][epIdx], 10);
        if (!isNaN(n) && n > maxEpisode) maxEpisode = n;
      }
    }

    var added = 0;
    // Process oldest-first so EpisodeNumber grows chronologically for new rows
    for (var e = entries.length - 1; e >= 0; e--) {
      var entry = entries[e];
      var videoIdEl = entry.getChild('videoId', yt);
      var videoId = videoIdEl ? videoIdEl.getText() : '';
      if (!videoId) continue;

      var titleEl = entry.getChild('title', atom);
      var title = titleEl ? titleEl.getText() : videoId;
      var linkEl = entry.getChild('link', atom);
      var href = linkEl ? linkEl.getAttribute('href').getValue() : '';
      var publishedEl = entry.getChild('published', atom);
      var published = publishedEl ? publishedEl.getText() : '';

      var group = entry.getChild('group', media);
      var desc = '';
      var thumb = 'https://i.ytimg.com/vi/' + videoId + '/hqdefault.jpg';
      if (group) {
        var descEl = group.getChild('description', media);
        if (descEl) desc = descEl.getText();
        var thumbEl = group.getChild('thumbnail', media);
        if (thumbEl && thumbEl.getAttribute('url')) {
          thumb = thumbEl.getAttribute('url').getValue();
        }
      }

      var isShort =
        /#shorts/i.test(title) ||
        /\/shorts\//i.test(href) ||
        /youtube\.com\/shorts\//i.test(href);
      if (ECC_YT.SKIP_SHORTS && isShort) {
        Logger.log(ECC_YT_LOG + ' skip short: ' + title);
        continue;
      }

      if (existing[videoId]) {
        Logger.log(ECC_YT_LOG + ' exists: ' + videoId);
        continue;
      }

      maxEpisode += 1;
      var slug = ecc_slugify_('ep-' + maxEpisode + '-' + title);
      var publishDate = ecc_formatDate_(published);
      var metaDesc = (desc || title).replace(/\s+/g, ' ').substring(0, 155);
      var mainContent =
        '<p>' +
        (desc || title)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/\n+/g, '</p><p>') +
        '</p>';

      var rowObj = {
        PageSlug: slug,
        Status: 'Published',
        PublishDate: publishDate,
        UpdateDate: '',
        ParentPageSlug: '',
        MetaTitle: title,
        'Meta Description': metaDesc,
        'Robots Meta Tag': 'index, follow',
        'Canonical URL': ECC_YT.SITE_BASE_URL.replace(/\/$/, '') + '/',
        'Schema Type': 'TVEpisode',
        'Primary Keyword': 'ecommerce chaos',
        'Secondary Keywords': '',
        PageTitle: title,
        MainContent: mainContent,
        AuthorName: 'eCommerce Chaos',
        Tags: '',
        'Featured Image': thumb,
        EpisodeNumber: String(maxEpisode),
        YouTubeURL: href || 'https://www.youtube.com/watch?v=' + videoId,
        YouTubeVideoId: videoId,
        Duration: '',
        Season: '1',
        IsShort: isShort ? 'TRUE' : 'FALSE'
      };

      var row = ECC_YT.HEADERS.map(function (h) {
        return rowObj[h] != null ? rowObj[h] : '';
      });
      sheet.appendRow(row);
      existing[videoId] = sheet.getLastRow();
      added++;
      Logger.log(ECC_YT_LOG + ' added: ' + title);
    }

    Logger.log(ECC_YT_LOG + ' DONE added=' + added);
  } catch (err) {
    Logger.log(ECC_YT_LOG + ' ERROR: ' + err);
    throw err;
  }
}

function ecc_getOrCreateEpisodesSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(ECC_YT.SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(ECC_YT.SHEET_NAME);
    sheet.appendRow(ECC_YT.HEADERS);
    sheet.setFrozenRows(1);
    Logger.log(ECC_YT_LOG + ' created Episodes sheet');
  } else if (sheet.getLastRow() === 0) {
    sheet.appendRow(ECC_YT.HEADERS);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function ecc_slugify_(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .substring(0, 80);
}

function ecc_formatDate_(iso) {
  if (!iso) return '';
  var d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  var dd = ('0' + d.getDate()).slice(-2);
  var mm = ('0' + (d.getMonth() + 1)).slice(-2);
  var yyyy = d.getFullYear();
  return dd + '.' + mm + '.' + yyyy;
}
