import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import QRCode from 'qrcode';
export async function acknowledgementPdf(registration) {
  const pdf = await PDFDocument.create(); const page = pdf.addPage([595, 842]); const font = await pdf.embedFont(StandardFonts.Helvetica); const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const line = (text, y, strong = false) => page.drawText(text, { x: 52, y, size: strong ? 17 : 11, font: strong ? bold : font, color: rgb(.12, .12, .16) });
  line('KALANILAYAM', 780, true); line('Dance Competition — Registration Acknowledgement', 756); line(`Registration ID: ${registration.registrationNumber}`, 714, true);
  line(`Competition: ${registration.competition}`, 680); registration.participants.forEach((p, i) => line(`Participant ${i + 1}: ${p.name} (${p.category})`, 656 - i * 20));
  line(`Guardian: ${registration.guardian.name} · ${registration.guardian.mobile}`, 610); line(`Performance: ${registration.performance.item} — ${registration.performance.danceStyle}`, 588); line(`Duration: ${registration.performance.duration}`, 566); line(`Payment: Rs. ${registration.payment.amount} - Transaction ID: ${registration.payment.transactionId}`, 544);
  line('Please present this acknowledgement at the venue.', 485); const qr = await pdf.embedPng(await QRCode.toBuffer(registration.registrationNumber)); page.drawImage(qr, { x: 430, y: 680, width: 110, height: 110 });
  return pdf.save();
}
