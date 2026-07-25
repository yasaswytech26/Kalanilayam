// Single source of truth for the competition details.
// Home, Events and any other page should read from here so the
// event information stays consistent across the site.
export const event = {
  title: 'Kalanilayam Dance Competitions 2026',
  tagline: 'A platform to celebrate talent, culture and the timeless beauty of classical dance.',
  description: 'An opportunity for young dancers to shine, learn and grow while keeping our classical traditions alive.',

  // Competition day (ISO string drives the live countdown)
  date: '2026-09-06T09:00:00',
  dateLabel: '06 September 2026',
  dayLabel: 'Sunday, 6 September 2026',

  venue: 'Babu Jag Jeevan Bhavan, Kothapet, Hyderabad',
  venueFull: 'Babu Jag Jeevan Bhavan, Kothapet Main Road, Near Kothapet Police Station, Kothapet, Hyderabad, Telangana 500035',

  registrationOpens: '11 July 2026',
  registrationCloses: '1 September 2026',

  categoriesLabel: 'Solo & Duet Categories',
  categories: [
    { name: 'Sub Junior', age: '4 – 10 years' },
    { name: 'Juniors', age: '11 – 16 years' },
    { name: 'Seniors', age: '17+ years' },
  ],

  fees: [
    { type: 'Solo', amount: 2000 },
    { type: 'Duet (Janta Natyam)', amount: 3000 },
  ],
  convenienceFee: 50, // added to every registration at checkout

  upiId: '7893604640@ybl',
  upiPayeeName: 'Gunturi Yasaswy',

  awards: [
    { title: 'Natya Mayuri Awards', note: '1st, 2nd & 3rd Prizes' },
    { title: 'Participation Certificate', note: 'For all participants' },
    { title: 'Jury Awards', note: 'Special recognition' },
  ],

  rules: [
    'Registration fee covers entry only. Participants must bring their own classical costumes, jewellery, make-up and accessories.',
    'Performance time must be 6 minutes or less.',
    'Only classical songs from movies are allowed.',
    'The decision of the judges is final and binding.',
    'Participants must strictly adhere to the time limit; exceeding it may lead to deduction of marks.',
    'The order of performance will be communicated to participants in advance.',
    'Any vulgarity or objectionable content is strictly prohibited and may lead to disqualification.',
    'The organizers reserve the right to make changes to the rules or schedule if necessary.',
    'All participants will be treated with respect and provided the best facilities.',
  ],

  contactName: 'G Yasaswy',
  contactPhone: '+91 78936 04640',
  whatsappNumber: '917893604640', // digits only, for wa.me links
  email: 'info@kalanilayam.com',
  locationLabel: 'Kothapet, Hyderabad, Telangana',
};
