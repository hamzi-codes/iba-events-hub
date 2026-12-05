// The participation certificate (doc 6.3, D21): one A4 landscape page, made on demand with pdfkit.
// The IBA logo and signature are placeholders.

const PDFDocument = require('pdfkit');
const { formatDate } = require('./eventRules');

// IBA-EH- plus year and month plus the last 6 characters of the record id.
function certificateNo(issuedAt, id) {
  const d = new Date(issuedAt);
  const ym = `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
  return `IBA-EH-${ym}${String(id).slice(-6).toUpperCase()}`;
}

// Returns a Buffer. event: { title, startAt }, organisationName: text.
function buildCertificatePdf({ studentName, event, organisationName, certificateNo: no }) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 50 });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const w = doc.page.width;
    doc.rect(30, 30, w - 60, doc.page.height - 60).lineWidth(2).stroke('#1b4f72');

    doc.fontSize(34).fillColor('#1b4f72').text('Certificate of Participation', 0, 110, { align: 'center', width: w });
    doc.fontSize(14).fillColor('#444').text('This certificate is proudly presented to', 0, 180, { align: 'center', width: w });
    doc.fontSize(30).fillColor('#000').text(studentName, 0, 215, { align: 'center', width: w });
    doc.fontSize(14).fillColor('#444').text('for taking part in', 0, 275, { align: 'center', width: w });
    doc.fontSize(22).fillColor('#000').text(event.title, 60, 305, { align: 'center', width: w - 120 });
    doc.fontSize(14).fillColor('#444').text(`${organisationName}  |  ${formatDate(event.startAt)}`, 0, 370, { align: 'center', width: w });

    doc.fontSize(11).fillColor('#666').text(`Certificate number: ${no}`, 60, 470, { align: 'left' });
    doc.fontSize(11).fillColor('#666').text('Issued by IBA Events Hub', 0, 470, { align: 'right', width: w - 60 });
    doc.end();
  });
}

module.exports = { certificateNo, buildCertificatePdf };
