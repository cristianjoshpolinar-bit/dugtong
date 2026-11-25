// Demonstration IEC content. Cebuano translations are draft translations
// and should be reviewed by the project team / a native speaker before release.
import type { IECMaterial, WasteItem } from '../lib/types'

const d = (n: number) => new Date(Date.now() - n * 86400000).toISOString()

export const IEC_SEED: IECMaterial[] = [
  {
    id: 'iec_4streams', category: 'Segregation Guide', audience: 'all', published: true, publishedAt: d(30), views: 812, authorId: 'u_admin',
    title: { en: 'The 4 Waste Streams: A Quick Guide', ceb: 'Ang 4 ka Klase sa Basura: Mubo nga Giya' },
    summary: { en: 'Learn how to separate biodegradable, recyclable, residual, and special waste at home.', ceb: 'Kat-oni unsaon pagbulag sa malata, ma-recycle, residual, ug espesyal nga basura sa balay.' },
    body: {
      en: 'Segregation at source means separating waste where it is produced — your kitchen, store, or stall.\n\n## Biodegradable (Green)\n- Food scraps, fruit and vegetable peelings\n- Leaves, grass, and garden trimmings\n- Households: compost at home (not collected from households)\n- Market stalls: collected daily by the Barangay\n\n## Recyclable (Blue)\n- Clean PET bottles, cans, glass, cartons, paper\n- Rinse and dry before storing\n- Bring to the MRF on recyclables day\n\n## Residual (Black)\n- Sachets, diapers, styrofoam, used tissue\n- Tie securely; collected by CENRO hauling\n\n## Special (Red)\n- Batteries, bulbs, electronics, paint, medicine\n- Never mix with other waste; bring on special waste days',
      ceb: 'Ang pagbulag sa basura sa gigikanan nagpasabot nga bulagon ang basura diin kini gihimo — sa imong kusina, tindahan, o puwesto.\n\n## Malata (Berde)\n- Salin sa pagkaon, panit sa prutas ug utanon\n- Dahon, sagbot, ug pinutlan sa tanom\n- Panimalay: i-compost sa balay (dili kolektahon gikan sa panimalay)\n- Puwesto sa merkado: kolektahon adlaw-adlaw sa Barangay\n\n## Ma-recycle (Asul)\n- Limpyo nga botelya, lata, bildo, karton, papel\n- Hugasi ug pauga una tipigi\n- Dad-a sa MRF sa adlaw sa recyclables\n\n## Residual (Itom)\n- Sachet, diaper, styrofoam, gigamit nga tissue\n- Higti pag-ayo; kolektahon sa CENRO\n\n## Espesyal (Pula)\n- Baterya, bombilya, elektroniko, pintura, tambal\n- Ayaw isagol sa ubang basura; dad-a sa adlaw sa espesyal nga basura',
    },
  },
  {
    id: 'iec_compost', category: 'Infographic', wasteType: 'biodegradable', audience: 'household', published: true, publishedAt: d(5), views: 344, authorId: 'u_admin',
    title: { en: 'Home Composting in 5 Steps', ceb: 'Pag-compost sa Balay sa 5 ka Lakang' },
    summary: { en: 'Turn kitchen scraps into rich soil and earn Collection Champion points.', ceb: 'Himoang abono ang salin sa kusina ug makakuha og puntos sa Collection Champion.' },
    body: {
      en: '1. Choose a shaded spot or a covered bin with holes.\n2. Add a layer of dry leaves ("browns").\n3. Add kitchen scraps ("greens") — no meat, oil, or dairy.\n4. Cover with soil or more browns; keep it moist like a wrung sponge.\n5. Turn every week. Compost is ready in 6–10 weeks.\n\nTip: A verified home compost earns points in the Collection Champion competition.',
      ceb: '1. Pagpili og landong nga dapit o tabonan nga sudlanan nga adunay lungag.\n2. Butangi og layer sa uga nga dahon.\n3. Idugang ang salin sa kusina — walay karne, mantika, o gatas.\n4. Taboni og yuta o dahon; himoang humid sama sa gipiga nga espongha.\n5. Kalihoka matag semana. Andam na ang compost sa 6–10 ka semana.\n\nTip: Ang na-verify nga compost sa balay makakuha og puntos sa Collection Champion.',
    },
  },
  {
    id: 'iec_market', category: 'Commercial Guide', audience: 'vendor', published: true, publishedAt: d(12), views: 201, authorId: 'u_admin',
    title: { en: 'Commercial Segregation Guide for Market Vendors', ceb: 'Giya sa Pagbulag sa Basura para sa mga Tindera sa Merkado' },
    summary: { en: 'Stall-level rules for wet, dry, and residual market waste.', ceb: 'Mga lagda sa puwesto para sa basa, uga, ug residual nga basura sa merkado.' },
    body: {
      en: '## Wet market stalls\n- Vegetable trimmings and fish scales go to the green biodegradable bin.\n- Drain liquids before disposal.\n\n## Dry goods stalls\n- Flatten cartons and bundle them for recyclables pickup (Tue & Sat).\n- Keep plastic packaging clean and dry.\n\n## All stalls\n- No waste on aisles or drainage.\n- Set out only during the scheduled window.\n- Violations may result in point deductions and barangay sanctions under local ordinances.',
      ceb: '## Mga puwesto sa basa nga merkado\n- Ang pinutlan sa utanon ug himbis sa isda ibutang sa berde nga sudlanan.\n- Paagasa una ang tubig sa dili pa ilabay.\n\n## Mga puwesto sa uga nga paninda\n- Pison-a ang karton ug bugkosa para sa kolekta sa recyclables (Martes ug Sabado).\n- Hupti nga limpyo ug uga ang plastik.\n\n## Tanan nga puwesto\n- Walay basura sa agianan o kanal.\n- Ibutang lang sa gitakdang oras.\n- Ang paglapas mahimong hinungdan sa pagkunhod sa puntos ug silot sa barangay.',
    },
  },
  {
    id: 'iec_ra9003', category: 'RA 9003', audience: 'all', published: true, publishedAt: d(40), views: 290, authorId: 'u_admin',
    title: { en: 'RA 9003: The Ecological Solid Waste Management Act of 2000', ceb: 'RA 9003: Ang Balaod sa Ekolohikal nga Pagdumala sa Solid Waste (2000)' },
    summary: { en: 'Key points of the national law that guides waste management in every barangay.', ceb: 'Mga importanteng punto sa nasudnong balaod bahin sa pagdumala sa basura sa matag barangay.' },
    body: {
      en: 'Republic Act No. 9003 sets the national framework for solid waste management in the Philippines.\n\n## Key provisions (summary)\n- Mandatory segregation of waste at source.\n- Barangays are responsible for the collection of segregated biodegradable and recyclable waste; cities/municipalities handle residual and special waste.\n- Every barangay or cluster of barangays should establish a Materials Recovery Facility (MRF).\n- Prohibited acts include littering, open burning of solid waste, open dumping, and mixing of segregated waste during collection.\n- Penalties and fines are defined in the Act and in local ordinances.\n\nThis is a simplified summary for public education. Please refer to the official text of RA 9003, its Implementing Rules and Regulations, and Davao City ordinances for authoritative guidance.',
      ceb: 'Ang Republic Act No. 9003 mao ang nasudnong balangkas sa pagdumala sa solid waste sa Pilipinas.\n\n## Mga importanteng probisyon (mubo)\n- Obligado ang pagbulag sa basura sa gigikanan.\n- Ang barangay ang responsable sa pagkolekta sa nabulag nga malata ug ma-recycle; ang siyudad ang sa residual ug espesyal nga basura.\n- Ang matag barangay kinahanglan adunay Materials Recovery Facility (MRF).\n- Gidili ang paglabay bisan asa, pagsunog sa basura, open dumping, ug pagsagol sa nabulag nga basura.\n- Ang silot ug multa gitakda sa balaod ug sa lokal nga ordinansa.\n\nKini usa ka mubo nga katingbanan para sa edukasyon. Tan-awa ang opisyal nga teksto sa RA 9003 ug mga ordinansa sa Dakbayan sa Davao.',
    },
  },
  {
    id: 'iec_policy', category: 'Policy', audience: 'all', published: true, publishedAt: d(25), views: 188, authorId: 'u_admin',
    title: { en: 'Barangay Mintal Waste Collection Policies', ceb: 'Mga Palisiya sa Pagkolekta sa Basura sa Barangay Mintal' },
    summary: { en: 'No segregation, no collection — and other rules for set-out.', ceb: 'Walay pagbulag, walay kolekta — ug uban pang lagda.' },
    body: {
      en: '- "No Segregation, No Collection": mixed waste may be left uncollected.\n- Set out waste only on your purok\'s collection day, no earlier than 1 hour before the scheduled window.\n- Use sturdy, tied containers or sacks. Label special waste.\n- Do not place waste on drainage canals or vacant lots.\n- Report missed collections through DUGTONG within 24 hours.\n\nThese are sample policies for demonstration. Final policies are set by Barangay Mintal resolutions and applicable ordinances.',
      ceb: '- "Walay Pagbulag, Walay Kolekta": ang sinagol nga basura mahimong dili kolektahon.\n- Ibutang ang basura sa adlaw lang sa kolekta sa inyong purok, dili mosobra 1 ka oras una sa gitakdang oras.\n- Gamita ang lig-on ug nahiktan nga sudlanan. Markahi ang espesyal nga basura.\n- Ayaw ibutang ang basura sa kanal o bakanteng lote.\n- I-report ang wala makolekta pinaagi sa DUGTONG sulod sa 24 ka oras.\n\nKini mga sample nga palisiya. Ang pinal nga palisiya gitakda sa resolusyon sa Barangay Mintal.',
    },
  },
  {
    id: 'iec_fees', category: 'Collection Fees', audience: 'all', published: true, publishedAt: d(25), views: 97, authorId: 'u_admin',
    title: { en: 'Collection Fee Information (Sample Values)', ceb: 'Impormasyon sa Bayad sa Kolekta (Sample)' },
    summary: { en: 'Configurable demonstration fee table for households, rentals, and commercial stalls.', ceb: 'Sample nga talaan sa bayad para sa panimalay, paupahan, ug komersyal nga puwesto.' },
    body: {
      en: '## Demonstration fee table\n- Households: ₱0 — covered by the barangay (sample)\n- Rental properties (per 5 units): ₱50 / month (sample)\n- Market stalls: ₱30 / month (sample)\n- Bulky / special waste pickup on request: ₱100 per trip (sample)\n\nAll amounts are placeholders for demonstration only and do not reflect actual barangay or city fees.',
      ceb: '## Sample nga talaan sa bayad\n- Panimalay: ₱0 — sagot sa barangay (sample)\n- Paupahan (matag 5 ka unit): ₱50 / bulan (sample)\n- Puwesto sa merkado: ₱30 / bulan (sample)\n- Dagkong basura / espesyal kung hangyoon: ₱100 matag biyahe (sample)\n\nAng tanan nga kantidad pang-demo lamang.',
    },
  },
  {
    id: 'iec_roles', category: 'Stakeholder Roles', audience: 'all', published: true, publishedAt: d(35), views: 120, authorId: 'u_admin',
    title: { en: 'Who Does What? Stakeholder Roles in Project DUGTONG', ceb: 'Kinsa ang Responsable? Mga Papel sa Project DUGTONG' },
    summary: { en: 'Responsibilities of residents, vendors, landlords, the barangay, CENRO, and partners.', ceb: 'Mga responsibilidad sa residente, tindera, tag-iya sa paupahan, barangay, CENRO, ug mga partner.' },
    body: {
      en: '## Households & residents\n- Segregate at source, set out on schedule, compost when possible.\n\n## Market vendors\n- Keep stalls clean, follow commercial segregation guide.\n\n## Landlords & landladies\n- Orient tenants, provide segregation bins for rental units.\n\n## Barangay Mintal (BSWMC)\n- Collect biodegradables and recyclables, operate the MRF, lead IEC, enforce rules.\n\n## CENRO Davao City\n- Haul residual and special waste; coordinate routes.\n\n## Partners (academe, private sector, recovery enterprises)\n- Support monitoring, sponsorship, and recovery of recyclables.',
      ceb: '## Panimalay ug residente\n- Bulagon ang basura, ibutang sumala sa iskedyul, mag-compost kung mahimo.\n\n## Tindera sa merkado\n- Hupti nga limpyo ang puwesto, sunda ang giya.\n\n## Tag-iya sa paupahan\n- I-orient ang mga nangupahan, hatagi og sudlanan sa basura.\n\n## Barangay Mintal (BSWMC)\n- Kolektahon ang malata ug ma-recycle, operahan ang MRF, pangulohan ang IEC.\n\n## CENRO Davao City\n- Kuhaon ang residual ug espesyal nga basura.\n\n## Mga partner\n- Motabang sa monitoring, sponsorship, ug recovery.',
    },
  },
  {
    id: 'iec_special', category: 'Infographic', wasteType: 'special', audience: 'all', published: true, publishedAt: d(15), views: 156, authorId: 'u_admin',
    title: { en: 'Handling Special & Hazardous Waste Safely', ceb: 'Luwas nga Pagdumala sa Espesyal ug Delikado nga Basura' },
    summary: { en: 'What to do with batteries, bulbs, e-waste, and expired medicine.', ceb: 'Unsay buhaton sa baterya, bombilya, e-waste, ug expired nga tambal.' },
    body: {
      en: '- Store batteries in a sealed, labeled plastic container.\n- Wrap broken bulbs in newspaper; mark "BROKEN GLASS".\n- Keep e-waste intact — do not dismantle.\n- Never burn or bury hazardous waste.\n- Bring special waste only on scheduled special waste collection days.',
      ceb: '- Tipigi ang baterya sa selyado ug may label nga sudlanan.\n- Putosa ang buak nga bombilya sa diyaryo; markahi "BUAK NGA BILDO".\n- Ayaw gubaa ang e-waste.\n- Ayaw sunoga o ilubong ang delikado nga basura.\n- Dad-a lang sa gitakdang adlaw sa espesyal nga basura.',
    },
  },
  {
    id: 'iec_landlord', category: 'Segregation Guide', audience: 'landlord', published: true, publishedAt: d(9), views: 64, authorId: 'u_admin',
    title: { en: 'Rental Property Waste Checklist', ceb: 'Checklist sa Basura para sa Paupahan' },
    summary: { en: 'A monthly checklist for boarding houses and apartments.', ceb: 'Binulan nga checklist para sa boarding house ug apartment.' },
    body: {
      en: '- Provide 4 labeled bins in a common area.\n- Post the purok collection schedule near the entrance.\n- Orient new tenants within their first week.\n- Assign a rotating tenant "segregation officer".\n- Keep an orientation log — it is required to claim competition points.',
      ceb: '- Paghatag og 4 ka sudlanan nga may label sa komon nga dapit.\n- Ipaskil ang iskedyul sa kolekta duol sa pultahan.\n- I-orient ang bag-ong nangupahan sulod sa unang semana.\n- Pagtudlo og "segregation officer" nga magpuli-puli.\n- Paghimo og log sa orientation — kinahanglan kini para sa puntos.',
    },
  },
  {
    id: 'iec_draft', category: 'Campaign', audience: 'all', published: false, views: 0, authorId: 'u_admin',
    title: { en: 'Plastic-Free December Campaign (Draft)', ceb: 'Kampanya: Disyembre nga Walay Plastik (Draft)' },
    summary: { en: 'Draft campaign material awaiting approval.', ceb: 'Draft nga materyal nga naghulat og pag-apruba.' },
    body: { en: 'Draft content.', ceb: 'Draft nga sulod.' },
  },
]

export const WASTE_DIRECTORY: WasteItem[] = [
  { name: 'Fruit & vegetable peels', ceb: 'Panit sa prutas ug utanon', type: 'biodegradable', tip: 'Ideal for composting.' },
  { name: 'Leftover rice & food', ceb: 'Salin nga kan-on ug pagkaon', type: 'biodegradable', tip: 'Drain liquids first.' },
  { name: 'Eggshells', ceb: 'Panit sa itlog', type: 'biodegradable', tip: 'Crush before composting.' },
  { name: 'Coffee grounds', ceb: 'Sinsal sa kape', type: 'biodegradable', tip: 'Great for compost.' },
  { name: 'Dry leaves & grass', ceb: 'Uga nga dahon ug sagbot', type: 'biodegradable', tip: 'Use as compost "browns". Do not burn.' },
  { name: 'Fish scales & entrails', ceb: 'Himbis ug tinai sa isda', type: 'biodegradable', tip: 'Wrap tightly to avoid odor.' },
  { name: 'Banana leaves', ceb: 'Dahon sa saging', type: 'biodegradable', tip: 'Compostable.' },
  { name: 'Coconut husks', ceb: 'Bunot', type: 'biodegradable', tip: 'Cut into smaller pieces.' },
  { name: 'PET bottles', ceb: 'Plastik nga botelya (PET)', type: 'recyclable', tip: 'Rinse, crush, and cap.' },
  { name: 'Aluminum cans', ceb: 'Lata sa softdrinks', type: 'recyclable', tip: 'Rinse and flatten.' },
  { name: 'Glass bottles & jars', ceb: 'Botelya ug garapon nga bildo', type: 'recyclable', tip: 'Rinse; keep unbroken.' },
  { name: 'Cardboard & cartons', ceb: 'Karton', type: 'recyclable', tip: 'Flatten and keep dry.' },
  { name: 'Newspapers & office paper', ceb: 'Diyaryo ug papel', type: 'recyclable', tip: 'Keep dry and bundled.' },
  { name: 'Tin cans (sardines, etc.)', ceb: 'Lata sa sardinas', type: 'recyclable', tip: 'Rinse and remove labels.' },
  { name: 'Hard plastic containers', ceb: 'Gahi nga plastik nga sudlanan', type: 'recyclable', tip: 'Clean and dry.' },
  { name: 'Scrap metal', ceb: 'Puthaw nga dili na magamit', type: 'recyclable', tip: 'Sell to recovery partners.' },
  { name: 'Juice & milk cartons (tetra packs)', ceb: 'Karton sa juice ug gatas', type: 'recyclable', tip: 'Rinse, flatten. Check MRF acceptance.' },
  { name: 'Candy wrappers & sachets', ceb: 'Putos sa kendi ug sachet', type: 'residual', tip: 'Consider refill options to reduce use.' },
  { name: 'Used diapers & sanitary pads', ceb: 'Gigamit nga diaper ug napkin', type: 'residual', tip: 'Wrap securely before disposal.' },
  { name: 'Styrofoam', ceb: 'Styrofoam', type: 'residual', tip: 'Avoid when buying take-out.' },
  { name: 'Used tissue & napkins', ceb: 'Gigamit nga tissue', type: 'residual', tip: 'Residual bin.' },
  { name: 'Plastic labo / soiled plastic bags', ceb: 'Hugaw nga plastik nga labo', type: 'residual', tip: 'Clean bags may be reused.' },
  { name: 'Cigarette butts', ceb: 'Upos sa sigarilyo', type: 'residual', tip: 'Never litter.' },
  { name: 'Broken ceramics', ceb: 'Buak nga plato', type: 'residual', tip: 'Wrap to protect collectors.' },
  { name: 'Batteries', ceb: 'Baterya', type: 'special', tip: 'Seal in a labeled container.' },
  { name: 'Fluorescent & LED bulbs', ceb: 'Bombilya', type: 'special', tip: 'Wrap; label as broken glass if broken.' },
  { name: 'Old phones, chargers & e-waste', ceb: 'Daan nga cellphone ug charger', type: 'special', tip: 'Keep intact; bring on special waste day.' },
  { name: 'Paint & solvent containers', ceb: 'Sudlanan sa pintura', type: 'special', tip: 'Keep lids closed.' },
  { name: 'Expired medicines', ceb: 'Expired nga tambal', type: 'special', tip: 'Do not flush; bring on special waste day.' },
  { name: 'Used syringes & sharps', ceb: 'Gigamit nga hiringgilya', type: 'special', tip: 'Place in a hard, sealed bottle.' },
  { name: 'Insecticide & pesticide cans', ceb: 'Lata sa insecticide', type: 'special', tip: 'Do not puncture or burn.' },
  { name: 'Used cooking oil', ceb: 'Gigamit nga mantika', type: 'special', tip: 'Store in a sealed bottle; never pour into drains.' },
]

export const FAQS: { q: { en: string; ceb: string }; a: { en: string; ceb: string } }[] = [
  { q: { en: 'What happens if I do not segregate my waste?', ceb: 'Unsay mahitabo kung dili nako bulagon ang akong basura?' }, a: { en: 'Under the "No Segregation, No Collection" policy, mixed waste may not be collected. Repeated violations may lead to sanctions under local ordinances and point deductions in the competition.', ceb: 'Ubos sa "Walay Pagbulag, Walay Kolekta", ang sinagol nga basura mahimong dili kolektahon. Ang balik-balik nga paglapas mahimong silotan ug makunhoran ang puntos.' } },
  { q: { en: 'How do I know my collection schedule?', ceb: 'Unsaon nako pagkahibalo sa iskedyul sa kolekta?' }, a: { en: 'Your home dashboard shows the next collection for your purok. Open "Schedule" for the full weekly and monthly calendar.', ceb: 'Ang imong home dashboard nagpakita sa sunod nga kolekta sa imong purok. Ablihi ang "Iskedyul" para sa tibuok kalendaryo.' } },
  { q: { en: 'How does the Collection Point Champion Challenge work?', ceb: 'Unsaon pagdagan sa Collection Point Champion Challenge?' }, a: { en: 'Collection points — not individual households — compete in quarterly rounds. Purok monitors inspect each collection point and award points for proper segregation, on-time set-out, cleanliness, and clean handoffs to the MRF. Members may submit claims for their point, but these count only once verified.', ceb: 'Ang mga collection point — dili ang matag panimalay — ang magkompetensya matag tulo ka bulan. Ang purok monitor mosusi sa matag collection point ug mohatag og puntos sa saktong pagbulag, saktong oras sa pagbutang, kalimpyo, ug limpyo nga pagtunol sa MRF. Ang mga miyembro mahimong mag-submit og claim, apan maihap lang kini kung ma-verify.' } },
  { q: { en: 'Does a premium subscription give me more competition points?', ceb: 'Makadugang ba og puntos ang premium subscription?' }, a: { en: 'No. Premium plans never affect points, rankings, rewards, or competition results. Essential services stay free for everyone.', ceb: 'Dili. Ang premium dili makaapekto sa puntos, ranggo, o resulta. Libre gihapon ang importanteng serbisyo para sa tanan.' } },
  { q: { en: 'Is my personal information shown on the leaderboard?', ceb: 'Makita ba ang akong personal nga impormasyon sa leaderboard?' }, a: { en: 'No. Leaderboards show only collection points and puroks — never your name, address, phone, or tenant details.', ceb: 'Dili. Ang leaderboard nagpakita lang sa mga collection point ug purok — dili ang imong ngalan, address, numero, o detalye sa nangupahan.' } },
  { q: { en: 'Where is the Materials Recovery Facility (MRF)?', ceb: 'Asa ang Materials Recovery Facility (MRF)?' }, a: { en: 'Open the Map tab and filter by "MRF". Note: until official GIS data is uploaded, map locations are demonstration data only.', ceb: 'Ablihi ang Mapa ug pilia ang "MRF". Pahibalo: hangtod ma-upload ang opisyal nga GIS data, ang mga lokasyon pang-demo lamang.' } },
]
