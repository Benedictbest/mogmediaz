/**
 * MOG MEDIAZ shared portfolio publisher.
 * Attach this Apps Script project to the MOG MEDIAZ PROJECTS spreadsheet.
 * Store MOG_WRITE_TOKEN in Project Settings > Script properties.
 */
function getProjectsSheet_() {
  var spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  if (!spreadsheet) throw new Error('This Apps Script must be bound to the MOG MEDIAZ PROJECTS spreadsheet.');
  var sheet = spreadsheet.getSheets()[0];
  if (!sheet) throw new Error('No sheet tab was found in the spreadsheet.');
  return sheet;
}

function jsonOutput_(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  try {
    var sheet = getProjectsSheet_();
    var values = sheet.getDataRange().getValues();
    var projects = [];
    for (var i = 1; i < values.length; i++) {
      var row = values[i];
      var status = String(row[6] || '').trim().toLowerCase();
      var mediaUrl = String(row[4] || '').trim();
      if (status !== 'published' || !mediaUrl) continue;
      projects.push({
        id: String(row[0] || ('mog-' + i)),
        title: String(row[1] || 'MOG MEDIAZ Project'),
        category: String(row[2] || 'events'),
        description: String(row[3] || ''),
        mediaUrl: mediaUrl,
        thumbnailUrl: String(row[7] || ''),
        date: row[5] instanceof Date ? Utilities.formatDate(row[5], Session.getScriptTimeZone(), 'yyyy-MM-dd') : String(row[5] || ''),
        createdAt: row[5] instanceof Date ? row[5].toISOString() : String(row[5] || row[0] || ''),
        mediaType: 'external',
        externalPlatform: platformName_(mediaUrl)
      });
    }
    projects.reverse();
    return jsonOutput_({ ok: true, projects: projects });
  } catch (error) {
    return jsonOutput_({ ok: false, message: error.message || 'Could not read published projects.' });
  }
}

function doPost(event) {
  var lock = LockService.getScriptLock();
  try {
    var body = JSON.parse(event.postData.contents || '{}');
    var expected = PropertiesService.getScriptProperties().getProperty('MOG_WRITE_TOKEN');
    if (!expected || !body.token || !constantTimeEqual_(String(body.token), String(expected))) {
      return jsonOutput_({ ok: false, message: 'Publishing authorization failed.' });
    }
    if (body.action === 'delete') {
      var deleteId = String(body.id || '').trim();
      if (!deleteId) throw new Error('A project ID is required.');
      lock.waitLock(15000);
      var deleteSheet = getProjectsSheet_();
      var deleteValues = deleteSheet.getDataRange().getValues();
      for (var d = 1; d < deleteValues.length; d++) {
        if (String(deleteValues[d][0] || '') === deleteId) {
          deleteSheet.getRange(d + 1, 7).setValue('Deleted');
          return jsonOutput_({ ok: true, deleted: true, id: deleteId });
        }
      }
      throw new Error('That project was not found. Refresh the gallery and try again.');
    }
    if (body.action !== 'publish') return jsonOutput_({ ok: false, message: 'Unsupported publishing action.' });

    var title = String(body.title || '').trim().slice(0, 90);
    var category = String(body.category || '').trim().slice(0, 40);
    var description = String(body.description || '').trim().slice(0, 280);
    var date = String(body.date || '').trim().slice(0, 20);
    if (!title || !category) throw new Error('A project title and category are required.');

    var mediaUrl = String(body.externalUrl || '').trim();
    if (mediaUrl && mediaUrl.indexOf('https://') !== 0) throw new Error('Only HTTPS project links are accepted.');

    var thumbnailUrl = '';
    if (body.thumbnailData) {
      var thumbMatch = String(body.thumbnailData).match(/^data:(image\/(?:jpeg|png|gif|webp));base64,([A-Za-z0-9+/=]+)$/);
      if (!thumbMatch) throw new Error('The thumbnail must be a JPG, PNG, GIF or WebP image.');
      var thumbBytes = Utilities.base64Decode(thumbMatch[2]);
      if (thumbBytes.length > 1024 * 1024) throw new Error('Thumbnail images must be 1 MB or smaller.');
      var thumbMime = String(body.thumbnailMimeType || thumbMatch[1]);
      var thumbName = String(body.thumbnailName || 'MOG-MEDIAZ-thumbnail').replace(/[\\/:*?"<>|]/g, '-').slice(0, 100);
      var thumbFile = DriveApp.createFile(Utilities.newBlob(thumbBytes, thumbMime, thumbName));
      thumbFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      thumbnailUrl = 'https://drive.google.com/thumbnail?id=' + thumbFile.getId() + '&sz=w1200';
    }

    if (!mediaUrl && body.fileData) {
      var dataMatch = String(body.fileData).match(/^data:([\w.+-]+\/[\w.+-]+);base64,([A-Za-z0-9+/=]+)$/);
      if (!dataMatch) throw new Error('The uploaded file data is invalid.');
      var bytes = Utilities.base64Decode(dataMatch[2]);
      if (bytes.length > 3 * 1024 * 1024) throw new Error('Files must be 3 MB or smaller.');
      var mime = String(body.mimeType || dataMatch[1]);
      var safeName = String(body.fileName || 'MOG-MEDIAZ-project').replace(/[\\/:*?"<>|]/g, '-').slice(0, 100);
      var blob = Utilities.newBlob(bytes, mime, safeName);
      var file = DriveApp.createFile(blob);
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      mediaUrl = file.getUrl();
    }
    if (!mediaUrl) throw new Error('Provide an external video URL or upload a media file.');

    lock.waitLock(15000);
    var sheet = getProjectsSheet_();
    var id = Utilities.getUuid();
    var publishedDate = date || Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
    sheet.appendRow([id, title, category, description, mediaUrl, publishedDate, 'Published', thumbnailUrl]);
    var project = {
      id: id,
      title: title,
      category: category,
      description: description,
      mediaUrl: mediaUrl,
      thumbnailUrl: thumbnailUrl,
      date: publishedDate,
      createdAt: new Date().toISOString(),
      mediaType: 'external',
      externalPlatform: platformName_(mediaUrl)
    };
    return jsonOutput_({ ok: true, project: project });
  } catch (error) {
    return jsonOutput_({ ok: false, message: error.message || 'Could not publish the project.' });
  } finally {
    try { lock.releaseLock(); } catch (ignored) {}
  }
}

function platformName_(url) {
  var value = String(url || '').toLowerCase();
  if (value.indexOf('instagram.com') !== -1) return 'Instagram';
  if (value.indexOf('youtube.com') !== -1 || value.indexOf('youtu.be') !== -1) return 'YouTube';
  if (value.indexOf('tiktok.com') !== -1) return 'TikTok';
  if (value.indexOf('drive.google.com') !== -1) return 'Google Drive';
  return 'Watch project';
}

function constantTimeEqual_(a, b) {
  if (a.length !== b.length) return false;
  var difference = 0;
  for (var i = 0; i < a.length; i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return difference === 0;
}
