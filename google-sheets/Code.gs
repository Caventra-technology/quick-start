const INQUIRY_HEADERS = ['Received at', 'Name', 'Email', 'Service', 'Project brief', 'Request ID'];
const INQUIRY_SERVICES = [
  '', 'Cloud cost optimization', 'Freelance & talent support', 'Software development',
  'DevOps & Kubernetes', 'Multi-cloud solutions', 'Generative AI solutions',
  'AI agents & automation', 'Digital marketing', 'Security & cloud governance',
  'Data analytics & insights', 'Managed support & reliability',
  'Website building', 'Resume building', 'Logo designing',
];

function jsonReply(value) {
  return ContentService.createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}

function validateInquiry(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const limits = { name: 120, email: 254, service: 100, message: 5000, requestId: 36 };
  const inquiry = {};
  for (const field of Object.keys(limits)) {
    if (typeof value[field] !== 'string' || value[field].length > limits[field]) return null;
    inquiry[field] = value[field].trim();
  }
  if (!inquiry.name || !inquiry.message) return null;
  if (inquiry.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inquiry.email)) return null;
  if (!INQUIRY_SERVICES.includes(inquiry.service)) return null;
  if (!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(inquiry.requestId)) return null;
  return inquiry;
}

function sheetText(value) {
  // Prevent user-supplied values from being evaluated as spreadsheet formulas.
  return /^[=+\-@\t\r]/.test(value) ? "'" + value : value;
}

function inquirySheet() {
  const id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (!id) throw new Error('Set SPREADSHEET_ID in Script Properties before accepting inquiries.');
  const spreadsheet = SpreadsheetApp.openById(id);
  const sheet = spreadsheet.getSheetByName('Inquiries') || spreadsheet.insertSheet('Inquiries');
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(INQUIRY_HEADERS);
    sheet.setFrozenRows(1);
  } else {
    const headers = sheet.getRange(1, 1, 1, INQUIRY_HEADERS.length).getValues()[0];
    if (headers.some((header, index) => header !== INQUIRY_HEADERS[index])) {
      throw new Error('The Inquiries tab has unexpected headers. Restore the documented columns.');
    }
  }
  return sheet;
}

function setupInquirySheet() {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    inquirySheet();
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
}

function doPost(event) {
  let inquiry;
  try {
    const body = event && event.postData && event.postData.contents;
    if (!body || body.length > 12000) {
      console.warn('Rejected missing or oversized inquiry body.');
      return jsonReply({ ok: false, code: 'INVALID_INPUT' });
    }
    inquiry = validateInquiry(JSON.parse(body));
  } catch (error) {
    console.warn('Rejected malformed inquiry JSON.');
    return jsonReply({ ok: false, code: 'INVALID_INPUT' });
  }
  if (!inquiry) {
    console.warn('Rejected invalid inquiry fields.');
    return jsonReply({ ok: false, code: 'INVALID_INPUT' });
  }

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) {
    console.warn('Inquiry storage lock timed out.');
    return jsonReply({ ok: false, code: 'BUSY' });
  }
  try {
    const sheet = inquirySheet();
    const lastRow = sheet.getLastRow();
    const existing = lastRow > 1
      ? sheet.getRange(2, 6, lastRow - 1, 1).createTextFinder(inquiry.requestId)
        .matchEntireCell(true).useRegularExpression(false).findNext()
      : null;
    if (existing) {
      const saved = sheet.getRange(existing.getRow(), 2, 1, 4).getValues()[0];
      const values = [
        inquiry.name, inquiry.email, inquiry.service || 'Exploring my options', inquiry.message,
      ].map(sheetText);
      if (saved.some((value, index) => String(value).replace(/^'(?=[=+\-@\t\r])/, '') !== values[index].replace(/^'(?=[=+\-@\t\r])/, ''))) {
        console.warn('Rejected a request ID reused with different inquiry fields.');
        return jsonReply({ ok: false, code: 'REQUEST_CONFLICT' });
      }
      return jsonReply({ ok: true, requestId: inquiry.requestId });
    }
    sheet.appendRow([
      new Date(), sheetText(inquiry.name), sheetText(inquiry.email),
      sheetText(inquiry.service || 'Exploring my options'), sheetText(inquiry.message),
      inquiry.requestId,
    ]);
    SpreadsheetApp.flush();
    return jsonReply({ ok: true, requestId: inquiry.requestId });
  } catch (error) {
    console.error('Inquiry storage failed:', error.message);
    return jsonReply({ ok: false, code: 'STORAGE_ERROR' });
  } finally {
    lock.releaseLock();
  }
}
