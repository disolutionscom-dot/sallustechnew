// Everything SallusTech offers, in one list.
// Add one entry here and it appears on the keyboard, in search, on its page and in every count.
//
//   key   the letter that opens it on the home page keyboard (optional, one letter, unique)
//   kind  tool (free, runs on this site) | game | app (made to order) | talk (reach Sallu)
//   find  extra words people might type into search
//   isNew shows a "New" tag
//   demo  a working prototype: people ask for a demo instead of ordering

export const CONTACT = {
  email: 'disolutions.com@gmail.com',
  whatsapp: '971554487621',
  phone: '+971 55 448 7621',
  linkedin: 'https://www.linkedin.com/in/salsabeel-kadavath-purayil-5968b6b8/',
  github: 'https://github.com/disolutionscom-dot',
  sites: 'https://sites.google.com/view/salsabeelkadavath/home-ai?authuser=0',
  youtube: 'https://youtube.com/@TechTalkBySallu',
  instagram: 'https://instagram.com/techtalkbysallu',
};

export const wa = text => `https://wa.me/${CONTACT.whatsapp}${text ? '?text=' + encodeURIComponent(text) : ''}`;

export const TOOLS = [
  { id: 'pdf-studio', key: 'P', kind: 'tool', icon: 'files', name: 'PDF Studio', line: 'Merge, split, sign, compress and convert PDFs.', more: 'Nineteen PDF jobs in one page.', can: 'Merge, split, organise, extract, rotate and compress. Turn JPG, Word, Excel and HTML into PDF, or a PDF into JPG, Word, PowerPoint, Excel and text. Add page numbers, a watermark, a signature or a stamp, and unlock a file you own.', href: 'tools/pdf-studio/', where: 'device', find: 'merge split organise extract rotate compress jpg word excel html powerpoint text page numbers watermark sign stamp unlock' },
  { id: 'image-studio', key: 'I', kind: 'tool', icon: 'image', name: 'Image Studio', line: 'Remove a background, then resize, crop or convert the photo.', more: 'Twelve image jobs, with an AI cut-out that runs on your device.', can: 'Remove a background, erase something unwanted, compress, resize, convert, enlarge, crop, rotate, blur an area, apply filters, and add a watermark or text.', href: 'tools/image-studio/', where: 'device', find: 'remove background bg eraser compress resize convert png jpg webp upscale enlarge crop rotate blur filters watermark meme photo picture' },
  { id: 'pdf-ocr', key: 'O', kind: 'tool', icon: 'scan-text', name: 'PDF OCR Reader', line: 'Turn scans and photos into text you can copy.', more: 'Reads English, Arabic, Malayalam, Hindi and more.', can: 'Works on scanned PDFs and photos in English, Arabic, Malayalam, Hindi, French, Spanish and German. Copy the text or save it.', href: 'tools/pdf-ocr/', where: 'device', find: 'ocr scan extract text image to text arabic malayalam hindi scanned document' },
  { id: 'name-caller', key: 'N', kind: 'tool', icon: 'mic-vocal', name: 'Name Caller', line: 'Reads your list of names aloud at graduations and award nights.', more: 'Record tricky names in your own voice.', can: 'Paste or upload your list with headings for each programme and award. Fix how a name is said, record it in your own voice, set the pause between names, and jump to anyone on the list.', href: 'tools/name-caller/', where: 'device', isNew: true, find: 'graduation convocation ceremony announcer award names voice text to speech tts pronounce stage' },
  { id: 'account-statement', key: 'A', kind: 'tool', icon: 'receipt-text', name: 'Account Statement', line: 'List invoices and payments and get a running balance to print.', more: 'Totals add themselves up. Save it as a PDF.', can: 'Add your details and your customer, then invoices, payments and credits. The balance keeps itself up to date in any currency, and the page prints on A4 with your logo.', href: 'tools/account-statement/', where: 'device', isNew: true, find: 'statement of account invoice payment balance ledger trading company total customer supplier receipt bill soa' },
  { id: 'signature-maker', key: 'S', kind: 'tool', icon: 'signature', name: 'Signature Maker', line: 'Build an email signature and copy it into Gmail or Outlook.', more: 'Three layouts, sized to fit Gmail\u2019s limit.', can: 'Your name, role, photo or logo, phone, links and brand colour in one of three layouts. It counts the characters so Gmail will not cut it off.', href: 'tools/signature-maker/', where: 'device', isNew: true, find: 'email signature gmail outlook footer logo contact card' },
  { id: 'email-crafter', key: 'E', kind: 'tool', icon: 'mail', name: 'MailCraft Studio', line: 'Drag blocks into a newsletter, then paste it into Gmail.', more: 'Exports HTML that survives Outlook.', can: 'Drag headings, images, columns, buttons and social links into place, start from a template, keep your brand colours, and check the live preview. Copy the result into Gmail or take the HTML.', href: 'tools/email-crafter/', where: 'device', find: 'email crafter newsletter designer template html campaign mailcraft drag drop' },
  { id: 'file-share', key: 'F', kind: 'tool', icon: 'qr-code', name: 'File Share', line: 'Send a file to any device with a six-character code.', more: 'Deleted after one download, or after 24 hours.', can: 'Pair two devices with a QR code or a six-character code and send several files at once. No cable, no account, and nothing to install on either side.', href: 'tools/file-share/', where: 'relay', find: 'send transfer share file qr code phone laptop dispatch drop' },
  { id: 'grade-converter', key: 'G', kind: 'tool', icon: 'graduation-cap', name: 'Grade Converter', line: 'Paste marks from Moodle or Excel and get letter grades and a report.', more: 'Set your own grade scale. Export to PDF or CSV.', can: 'Set the grade scale you use, then see every letter grade, the spread of marks and a report you can export as PDF or CSV.', href: 'tools/grade-converter/', where: 'device', find: 'marks percentage letter grade moodle excel gradebook analytics report teacher exam results' },
];

export const GAMES = [
  { id: 'vandi', key: 'V', kind: 'game', icon: 'auto', name: 'VANDI', ml: 'വണ്ടി', line: 'Drive the real roads of Kannur in anything with wheels.', more: 'Plays on a phone or a computer. Nothing to install.', href: 'games/vandi/', page: 'games.html', isNew: true, find: 'game vandi kannur drive driving auto rickshaw bus ksrtc bullet kerala azhikkal azhikode theyyam gta open world play car' },
  { id: 'number-parkour', key: 'J', kind: 'game', icon: 'jump', name: 'Number Parkour', line: 'Jump to the right answer. A maths adventure for ages 5 to 13.', more: 'Five worlds, four languages and no ads. Nothing to install.', href: 'number-parkour.html', page: 'number-parkour.html', open: 'See the game', isNew: true, find: 'game maths math numbers sums times tables kids kid children child learning school education obby parkour runner jump run animals hindi arabic malayalam play' },
];

export const APPS = [
  { id: 'navigator', key: 'M', kind: 'app', icon: 'map-pinned', group: 'Buildings and events', name: 'Indoor Navigator', line: 'Guides visitors to the right room from their own phone.', feats: ['Your floor plans, one tap from a QR code', 'Works across floors, lifts and stairs', 'Set up for a season or for good'], isNew: true, demo: true, find: 'indoor navigation wayfinding map floor plan campus hospital mall exhibition event gps' },
  { id: 'rooms', key: 'R', kind: 'app', icon: 'chart-column', group: 'Buildings and events', name: 'Room Utilisation Analyser', line: 'Shows which rooms sit empty, straight from your timetable.', feats: ['Reads the timetable you already have', 'Busy and empty hours for every room', 'A report you can take to a meeting'], isNew: true, demo: true, find: 'room utilisation timetable classroom hall usage analytics space' },
  { id: 'booking', kind: 'app', icon: 'calendar-check', group: 'Customers', name: 'Booking and Appointments', line: 'Customers pick a slot online and get a reminder.', feats: ['Online slot booking', 'WhatsApp or email reminders', 'Staff and service management', 'Simple admin calendar'], find: 'booking appointments clinic salon consultant calendar slot' },
  { id: 'catalog', kind: 'app', icon: 'book-open', group: 'Customers', name: 'Catalogue Maker', line: 'A product catalogue you can share as a web page or a PDF.', feats: ['Unlimited products and categories', 'Your logo and colours', 'Price lists and WhatsApp order buttons', 'Export to PDF and a link'], find: 'catalog catalogue maker product price list pdf trading' },
  { id: 'mailer', kind: 'app', icon: 'mails', group: 'Office', name: 'Email Automation', line: 'Sends personal emails from a Google Sheet, on the right day.', feats: ['Bulk emails with each person\u2019s details', 'Birthday, renewal and deadline reminders', 'A log of what was sent'], isNew: true, find: 'email automation bulk mail merge google sheets gmail reminder birthday renewal apps script' },
  { id: 'hr', kind: 'app', icon: 'user-check', group: 'Office', name: 'HR Onboarding Portal', line: 'Walks new staff through documents, policies and first-week tasks.', feats: ['Document collection', 'Task lists for each role', 'Policy acknowledgements', 'Progress dashboard for HR'], find: 'hr onboarding employee staff documents checklist policy' },
  { id: 'invoice', kind: 'app', icon: 'file-text', group: 'Office', name: 'Invoice and Quote Builder', line: 'Branded invoices and quotes, with a record of what is paid.', feats: ['Your own templates', 'Client and item list', 'Sent and paid status', 'PDF export'], find: 'invoice quote quotation billing client pdf' },
  { id: 'inventory', kind: 'app', icon: 'package', group: 'Office', name: 'Inventory Tracker', line: 'Stock in, stock out, and a warning before you run low.', feats: ['Stock in and out log', 'Low-stock alerts', 'Categories and suppliers', 'Reports and CSV export'], find: 'inventory stock warehouse supplier tracker' },
  { id: 'student', kind: 'app', icon: 'school', group: 'Education', name: 'Student Onboarding App', line: 'Registration, documents and orientation in one place.', feats: ['Registration and document upload', 'Orientation checklist', 'Class and batch assignment', 'Views for parents and staff'], find: 'student onboarding registration admission orientation school university' },
];

// keys on the keyboard that are not a single product
export const EXTRAS = [
  { id: 'apps', key: 'C', kind: 'app', icon: 'blocks', name: 'Custom apps', line: 'Nine ready-made apps, set up with your logo and data.', href: 'apps.html', open: 'See the apps' },
  { id: 'websites', key: 'W', kind: 'app', icon: 'globe', name: 'Websites', line: 'Fast, animated business sites, from domain to launch.', href: 'services.html', open: 'See services' },
  { id: 'techtalk', key: 'T', kind: 'talk', icon: 'monitor-play', name: 'Tech Talk by Sallu', line: 'AI and practical tech, explained in Malayalam.', href: CONTACT.youtube, open: 'Watch on YouTube' },
  { id: 'hello', key: 'H', kind: 'talk', icon: 'message-circle', name: 'Say hello', line: 'Tell Sallu what you need on WhatsApp.', href: wa('Hi Sallu!'), open: 'Open WhatsApp' },
];

export const PAGES = [
  { name: 'Home', href: 'index.html', icon: 'keyboard', find: 'start keyboard' },
  { name: 'Free tools', href: 'tools.html', icon: 'wrench', find: 'all tools' },
  { name: 'Games', href: 'games.html', icon: 'gamepad-2', find: 'play arcade' },
  { name: 'Apps to order', href: 'apps.html', icon: 'blocks', find: 'buy order ready made' },
  { name: 'Services', href: 'services.html', icon: 'zap', find: 'web mobile automation saas erp ai hosting' },
  { name: 'Work', href: 'portfolio.html', icon: 'presentation', find: 'portfolio projects clients systems' },
  { name: 'About Sallu', href: 'about.html', icon: 'hand-heart', find: 'salsabeel kadavath purayil who' },
  { name: 'Contact', href: 'contact.html', icon: 'message-circle', find: 'whatsapp email phone hire' },
  { name: 'Privacy', href: 'privacy.html', icon: 'shield-check', find: 'data cookies ads policy' },
];

APPS.forEach(a => { a.href = 'apps.html#' + a.id; });

export const KEYS = [...TOOLS, ...GAMES, ...APPS, ...EXTRAS].filter(x => x.key);
export const openLabel = x => x.open || (x.kind === 'game' ? 'Play now' : x.kind === 'app' ? 'See details' : 'Open tool');
