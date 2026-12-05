import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import QRCode from 'qrcode';

export async function acknowledgementPdf(registration) {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595, 842]);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

  const line = (text, y, strong = false) => page.drawText(text, {
    x: 52,
    y,
    size: strong ? 16 : 10.5,
    font: strong ? bold : font,
    color: rgb(0.12, 0.12, 0.16)
  });

  line('KALANILAYAM', 784, true);
  line('2nd Classical Dance Competition 2027 — Registration Acknowledgement', 762);
  line(`Registration ID: ${registration.registrationNumber}`, 722, true);
  line(`Competition Format: ${registration.competition}`, 694);

  let y = 672;
  line('Participants:', y, true);
  y -= 18;

  registration.participants.forEach((p, i) => {
    line(`${i + 1}. ${p.name} — ${p.gender}, Age: ${p.age}, Category: ${p.category}`, y);
    y -= 18;
  });

  y -= 8;
  line(`Parent / Guardian: ${registration.guardian.name} · ${registration.guardian.mobile} (${registration.guardian.email})`, y);
  y -= 20;
  line(`Guru / Academy: ${registration.performance.guruName} · ${registration.performance.academy}`, y);
  y -= 20;
  line(`Performance: ${registration.performance.item} (${registration.performance.danceStyle}) · Duration: ${registration.performance.duration}`, y);
  y -= 20;
  const paymentRef = registration.payment.razorpayPaymentId
    ? `Transaction ID: ${registration.payment.razorpayPaymentId}`
    : `UTR: ${registration.payment.utr}`;
  line(`Payment: Rs. ${registration.payment.amount} | ${paymentRef}`, y);
  y -= 30;

  line('Date & Venue: Saturday, 23 January 2027 • Babu Jag Jeevan Bhavan, Kothapet, Hyderabad', y);
  y -= 18;
  line('Note: Participation certificates will be awarded to all participants.', y);
  y -= 18;
  line('Please present this acknowledgement and backup music drive at the venue desk.', y);

  const qr = await pdf.embedPng(await QRCode.toBuffer(registration.registrationNumber));
  page.drawImage(qr, { x: 430, y: 680, width: 110, height: 110 });

  return pdf.save();
}
