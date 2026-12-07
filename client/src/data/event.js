// Single source of truth for the competition details.
// Matches the official 2nd Dance Competitions - 2027 poster.
export const event = {
  title: 'Kalanilayam 2nd Dance Competitions – 2027',
  edition: '2nd Competition',
  tagline: 'A Celebration of Classical • Culture • Tradition • Grace',
  description: 'Welcome to the Kalanilayam 2nd Dance Competitions – 2027 featuring Solo and Group performances in Kuchipudi, Bharatanatyam, and Andhra Natyam.',

  // Competition day (ISO string drives the live countdown)
  date: '2027-01-23T09:00:00',
  dateLabel: '23 January 2027',
  dayLabel: '23 January 2027 (Saturday)',

  venue: 'Babu Jag Jeevan Bhavan, Kothapet, Hyderabad.',
  venueFull: 'Babu Jag Jeevan Bhavan, Kothapet Main Road, Near Kothapet Police Station, Kothapet, Hyderabad, Telangana 500035',

  registrationOpens: '01 December 2026',
  registrationCloses: '10 January 2027',
  registrationDeadline: '2027-01-10T23:59:59+05:30',

  minimumAge: 8,
  categoriesLabel: 'Juniors (8–16 Years) & Seniors (17+ Years)',
  categories: [
    { name: 'Juniors', age: '8 – 16 Years' },
    { name: 'Seniors', age: '17+ Years' },
  ],

  danceStyles: ['Kuchipudi', 'Bharatanatyam', 'Andhra Natyam'],
  danceStylesLabel: 'Kuchipudi, Bharatanatyam & Andhra Natyam',

  groupRule: 'Minimum 3 – Maximum 5 Participants',
  timeLimitNote: 'No Time Limit for the Performance',

  fees: [
    { type: 'Solo', amount: 2000, note: '1 participant' },
    { type: 'Group', amount: 5000, note: 'Minimum 3 – Maximum 5 Participants' },
  ],
  convenienceFee: 0,

  upiId: '7893604640@ybl',
  upiPayeeName: 'Gunturi Yasaswy',

  prizes: [
    { category: 'Solo', prizes: '1st, 2nd & 3rd Prize' },
    { category: 'Group', prizes: '1st, 2nd & 3rd Prize' },
  ],

  awards: [
    { title: 'Solo Prizes', note: '1st, 2nd & 3rd Prize' },
    { title: 'Group Prizes', note: '1st, 2nd & 3rd Prize' },
    { title: 'Participation Certificate', note: 'Participation certificates for all participants' },
  ],

  rules: [
    'Registration starts on 01 December 2026 and strictly closes on 10 January 2027.',
    'Competition day: 23 January 2027 (Saturday) at Babu Jag Jeevan Bhavan, Kothapet, Hyderabad.',
    'There is no limit for performance, but management has the right to stop at any time if it is exceeding reasonable limits or if there is any vulgarity in performance.',
    'Age categories: Juniors (8 – 16 Years) and Seniors (17+ Years). Minimum age is 8 years.',
    'Classical dance styles permitted: Kuchipudi, Bharatanatyam, and Andhra Natyam only.',
    'Competition formats: Solo (₹2,000) and Group (₹5,000 for Minimum 3 to Maximum 5 participants).',
    'Prizes will be awarded for 1st, 2nd, and 3rd place in both Solo and Group categories.',
    'Participation certificates will be awarded to all participants.',
    'Registration fee covers entry only. Participants must bring their own classical costumes, jewellery, and make-up.',
    'The decision of the judges is final and binding.',
    'Participants must report at least 45 minutes before their scheduled slot.',
    'Bring your recorded music in a compatible backup USB pen drive / mobile format.',
  ],

  contactName: 'G Yasaswy',
  contactPhone: '7893604640',
  whatsappNumber: '917893604640',
  email: 'info@kalanilayam.com',
  locationLabel: 'Kothapet, Hyderabad, Telangana',
};

export const isRegistrationClosed = () => Date.now() > new Date(event.registrationDeadline).getTime();

export const closedRegistrationMessage = `Registrations for ${event.title} closed on ${event.registrationCloses}. Please contact the admin at ${event.contactPhone} or ${event.email} for assistance.`;
