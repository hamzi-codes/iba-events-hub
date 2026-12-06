// The participation certificate (doc 6.3, D21): one A4 landscape page, made on demand with pdfkit.
// The IBA logo and signature are placeholders.

const PDFDocument = require('pdfkit');

// pdfkit loads its built-in font data (Helvetica, Times) from inside its own package while it
// draws the page, with a require call that Vercel's file tracer cannot see. On Vercel those
// files were left out of the deployment, so every certificate failed (sending and download).
// Naming the fonts we use here makes the tracer include them. The values are not used.
require('pdfkit/standard-fonts/Helvetica');
require('pdfkit/standard-fonts/HelveticaBold');
require('pdfkit/standard-fonts/TimesBoldItalic');
const { formatDate } = require('./eventRules');

// IBA-EH- plus year and month plus the last 6 characters of the record id.
function certificateNo(issuedAt, id) {
  const d = new Date(issuedAt);
  const ym = `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
  return `IBA-EH-${ym}${String(id).slice(-6).toUpperCase()}`;
}

const NAVY = '#0E2A63';
const BLUE = '#1B4FB8';
const SKY = '#E8EFFC';
const AMBER = '#F5A623';
const INK = '#0F1B33';
const MUTED = '#5B6B87';

// Our own logo mark (a calendar with an amber dot), drawn with lines so no image file is needed.
// The official IBA logo and the signature are still placeholders (BR-05).
function drawMark(doc, x, y, size) {
  const k = size / 64;
  doc.save();
  doc.roundedRect(x, y, size, size, 18 * k).fill(NAVY);
  doc.lineWidth(3.4 * k).strokeColor('#FFFFFF').lineCap('round');
  doc.roundedRect(x + 14 * k, y + 19 * k, 36 * k, 31 * k, 7 * k).stroke();
  doc.moveTo(x + 24 * k, y + 14 * k).lineTo(x + 24 * k, y + 24 * k).stroke();
  doc.moveTo(x + 40 * k, y + 14 * k).lineTo(x + 40 * k, y + 24 * k).stroke();
  doc.moveTo(x + 14 * k, y + 29 * k).lineTo(x + 50 * k, y + 29 * k).stroke();
  doc.circle(x + 24 * k, y + 40 * k, 2.6 * k).fill('#FFFFFF');
  doc.circle(x + 32 * k, y + 40 * k, 2.6 * k).fill('#FFFFFF');
  doc.circle(x + 41 * k, y + 40 * k, 5 * k).fill(AMBER);
  doc.restore();
}

// Shrinks the font until the text fits on one line.
function fitSize(doc, text, font, max, width) {
  let size = max;
  doc.font(font);
  while (size > 14 && doc.fontSize(size).widthOfString(text) > width) size -= 1;
  return size;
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
    const h = doc.page.height;

    // Page: soft background, navy frame, thin amber line inside it, round shapes in the corners.
    doc.rect(0, 0, w, h).fill('#FBFCFE');
    doc.save();
    doc.roundedRect(24, 24, w - 48, h - 48, 14).clip();
    doc.circle(w - 20, 20, 120).fillOpacity(0.9).fill(SKY);
    doc.circle(w - 20, 20, 70).fillOpacity(1).fill(BLUE);
    doc.circle(w - 60, 60, 26).fill(AMBER);
    doc.circle(30, h - 30, 110).fillOpacity(0.9).fill(SKY);
    doc.restore();
    doc.fillOpacity(1);
    doc.roundedRect(24, 24, w - 48, h - 48, 14).lineWidth(3).stroke(NAVY);
    doc.roundedRect(34, 34, w - 68, h - 68, 9).lineWidth(0.8).stroke(AMBER);

    // Logo and name, top left.
    drawMark(doc, 62, 58, 42);
    doc.font('Helvetica-Bold').fontSize(16).fillColor(NAVY).text('IBA', 114, 62, { lineBreak: false });
    doc.font('Helvetica').fontSize(10.5).fillColor(BLUE).text('Events Hub', 114, 81, { lineBreak: false });

    // Heading.
    doc.font('Helvetica-Bold').fontSize(30).fillColor(NAVY).text('Certificate of Participation', 0, 128, { align: 'center', width: w, characterSpacing: 1 });
    doc.rect(w / 2 - 28, 172, 56, 4).fill(AMBER);

    doc.font('Helvetica').fontSize(13).fillColor(MUTED).text('This certificate is proudly presented to', 0, 198, { align: 'center', width: w });
    const nameSize = fitSize(doc, studentName, 'Times-BoldItalic', 44, w - 180);
    doc.font('Times-BoldItalic').fontSize(nameSize).fillColor(INK).text(studentName, 0, 224, { align: 'center', width: w, lineBreak: false });
    doc.moveTo(w / 2 - 170, 282).lineTo(w / 2 + 170, 282).lineWidth(0.8).strokeColor('#C9D4EA').stroke();

    doc.font('Helvetica').fontSize(13).fillColor(MUTED).text('for taking part in', 0, 298, { align: 'center', width: w });
    doc.font('Helvetica-Bold').fontSize(22).fillColor(NAVY).text(event.title, 100, 322, { align: 'center', width: w - 200, height: 60, ellipsis: true });
    doc.font('Helvetica').fontSize(13).fillColor(MUTED).text(`${organisationName}  |  ${formatDate(event.startAt)}`, 0, 402, { align: 'center', width: w });

    // Footer: certificate number, seal, signature line.
    doc.font('Helvetica').fontSize(10).fillColor(MUTED).text(`Certificate number: ${no}`, 62, 508, { align: 'left', lineBreak: false });
    doc.font('Helvetica').fontSize(10).fillColor(MUTED).text('Issued by IBA Events Hub', 62, 523, { align: 'left', lineBreak: false });

    const cx = w / 2;
    doc.circle(cx, 490, 36).fill(AMBER);
    doc.circle(cx, 490, 30).lineWidth(1.4).stroke(NAVY);
    doc.font('Helvetica-Bold').fontSize(14).fillColor(NAVY).text('IBA', cx - 30, 476, { width: 60, align: 'center', lineBreak: false });
    doc.font('Helvetica').fontSize(6.5).fillColor(NAVY).text('EVENTS HUB', cx - 30, 494, { width: 60, align: 'center', lineBreak: false, characterSpacing: 0.6 });

    doc.moveTo(w - 242, 516).lineTo(w - 62, 516).lineWidth(0.8).strokeColor(NAVY).stroke();
    doc.font('Helvetica').fontSize(10).fillColor(MUTED).text('Authorised signature', w - 242, 522, { width: 180, align: 'center', lineBreak: false });
    doc.end();
  });
}

module.exports = { certificateNo, buildCertificatePdf };
