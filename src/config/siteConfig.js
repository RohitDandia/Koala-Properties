export const THEME_PRESETS = [
  {
    id: 'koala-signature',
    name: 'Koala Signature',
    description: 'Deep midnight navy & brushed champagne gold from your brand mark',
    colors: {
      primary: '#101824',
      accent: '#B89758',
      bg: '#FAF8F4',
      card: '#FFFFFF',
      textMain: '#101824',
      textMuted: '#5B6472',
    },
  },
  {
    id: 'eucalyptus-stone',
    name: 'Eucalyptus & Stone',
    description: 'Botanical deep forest slate paired with warm brass & limestone',
    colors: {
      primary: '#1B2D27',
      accent: '#B39359',
      bg: '#F7F6F1',
      card: '#FFFFFF',
      textMain: '#1B2D27',
      textMuted: '#5A6963',
    },
  },
  {
    id: 'midnight-brass',
    name: 'Midnight Brass',
    description: 'Moody architectural dark mode with luminous champagne accents',
    colors: {
      primary: '#0C121B',
      accent: '#C9A769',
      bg: '#111722',
      card: '#18212F',
      textMain: '#F6F3EC',
      textMuted: '#A1AAB8',
    },
  },
  {
    id: 'limestone-terracotta',
    name: 'Jaipur Sandstone',
    description: 'Warm architectural charcoal with heritage Pink City sandstone clay',
    colors: {
      primary: '#231F20',
      accent: '#B57856',
      bg: '#FBF9F6',
      card: '#FFFFFF',
      textMain: '#231F20',
      textMuted: '#6B6460',
    },
  },
];

export const FONT_PAIRINGS = [
  {
    id: 'signature',
    name: 'Signature Editorial',
    display: '"Cormorant Garamond", Georgia, serif',
    body: '"Plus Jakarta Sans", system-ui, sans-serif',
    preview: 'Cormorant + Jakarta',
  },
  {
    id: 'classic',
    name: 'Classic Heritage',
    display: '"Playfair Display", Georgia, serif',
    body: '"DM Sans", system-ui, sans-serif',
    preview: 'Playfair + DM Sans',
  },
  {
    id: 'contemporary',
    name: 'Modern Architectural',
    display: '"Plus Jakarta Sans", system-ui, sans-serif',
    body: '"Plus Jakarta Sans", system-ui, sans-serif',
    preview: 'Clean Geometric Sans',
  },
];

export const DEFAULT_SITE_CONFIG = {
  brand: {
    name: 'Koala Properties',
    tagline: 'Jaipur Residences & Private Villas',
    logoUrl: '/images/koala-logo.jpg',
    logoStyle: 'ivory-badge', // 'blend' | 'ivory-badge' | 'circle'
    established: '2019',
    reraNote: 'Rajasthan RERA Registered Advisory · Jaipur Residential Portfolio',
  },
  theme: {
    presetId: 'koala-signature',
    colors: {
      primary: '#101824',
      accent: '#B89758',
      bg: '#FAF8F4',
      card: '#FFFFFF',
      textMain: '#101824',
      textMuted: '#5B6472',
    },
    fontPairing: 'signature',
    borderRadius: 14,
  },
  formIntegration: {
    provider: 'web3forms', // 'web3forms' | 'formspree' | 'direct'
    web3formsAccessKey: '', // Paste your free key from https://web3forms.com
    formspreeEndpoint: '', // Or paste your Formspree endpoint e.g. https://formspree.io/f/xxxxxx
  },
  hero: {
    eyebrow: 'PRIVATE RESIDENTIAL COLLECTION · JAIPUR',
    headline: 'Jaipur Homes Defined by Quiet Architecture & Timeless Warmth',
    subheadline:
      'Koala Properties curates Jaipur’s finest villas, apartments/flats, and architect-designed kothis across Civil Lines, C-Scheme, Vaishali Nagar, and the Aravalli foothills.',
    primaryCta: 'Explore Residences',
    secondaryCta: 'Book Private Viewing',
    showGreeting: true,
    backgroundImage: '/images/jaipur-hero.jpg',
    stats: [
      { value: '₹320 Cr+', label: 'Jaipur Portfolio Sold' },
      { value: '65+', label: 'Curated Homes' },
      { value: '8 Enclaves', label: 'Prime Jaipur' },
    ],
  },
  enclaves: [
    {
      name: 'Civil Lines',
      subtitle: 'Tree-Lined Heritage Bungalows',
      guideRange: '₹8 Cr – ₹18 Cr',
      image: '/images/jaipur-civil-lines.jpg',
    },
    {
      name: 'C-Scheme',
      subtitle: 'Central Park Apartments & Flats',
      guideRange: '₹4.5 Cr – ₹11 Cr',
      image: '/images/jaipur-c-scheme.jpg',
    },
    {
      name: 'Main Vaishali Nagar',
      subtitle: 'Modern Sandstone Villas',
      guideRange: '₹3 Cr – ₹7 Cr',
      image: '/images/jaipur-vaishali.jpg',
    },
    {
      name: 'Amer Foothills',
      subtitle: 'Aravalli Estate Sanctuaries',
      guideRange: '₹6.5 Cr – ₹15 Cr',
      image: '/images/jaipur-amer-villa.jpg',
    },
  ],
  about: {
    eyebrow: 'THE KOALA JAIPUR STANDARD',
    title: 'Discreet Advisory Rooted in Jaipur’s Architectural Heritage',
    description:
      'Every residence represented by Koala Properties in Jaipur undergoes a thorough JDA patta, legal title, and architectural audit. From tree-lined bungalows in Civil Lines to Aravalli-facing courtyard villas near Amer, we pair transparent diligence with private white-glove representation.',
    pillars: [
      {
        title: 'Architectural Curation',
        description:
          'Homes selected for natural cross-ventilation, Dholpur sandstone craftsmanship, courtyard light, and low-density privacy.',
      },
      {
        title: 'JDA Patta & RERA Diligence',
        description:
          'Independent legal vetting, clear JDA freehold patta verification, and Rajasthan RERA compliance before every showing.',
      },
      {
        title: 'Bespoke Acquisition Concierge',
        description:
          'From off-market previews in C-Scheme and Civil Lines to valuation benchmarking and seamless handover.',
      },
    ],
  },
  contact: {
    phone: '+91 9602094339',
    email: 'Koalajaipur@gmail.com',
    whatsapp: '919602094339',
    address:
      'House No. 201, Thakur Residency, Kesar Vihar, Sawai Gaitor, Jagatpura, Jaipur, Rajasthan, India',
    hours: 'Mon – Sun · 10:00 AM – 7:30 PM IST',
    instagram: '@koalaproperties.jaipur',
  },
  localities: [
    'Civil Lines',
    'Main Vaishali Nagar',
    'Malviya Nagar',
    'C-Scheme',
    'Jagatpura',
    'Bapu Nagar',
    'Amer Foothills',
  ],
  listings: [
    {
      id: 'kp-jpr-01',
      title: 'The Prithviraj Sandstone Kothi',
      location: 'Civil Lines, Jaipur',
      city: 'Civil Lines',
      category: 'Kothi',
      status: 'Signature Estate',
      priceCr: 12.5,
      priceDisplay: '₹12.50 Cr',
      bhk: '5 BHK',
      sqft: 6800,
      plotSqft: 7200,
      image: '/images/jaipur-civil-lines.jpg',
      highlights: [
        'JDA Approved Freehold Patta',
        'Dholpur Sandstone & Neem Courtyard',
        'Private Lawn & Formal Veranda',
        'Staff Wing & Covered 4-Car Bay',
      ],
      description:
        'Set on a quiet avenue in Civil Lines, this newly crafted bungalow blends warm Dholpur sandstone, tall bronze-framed glazing, and shaded courtyard lawns designed for multi-generational Jaipur living.',
      yearBuilt: '2025',
      facing: 'North-East · Vastu Compliant',
      featured: true,
      isSold: false,
    },
    {
      id: 'kp-jpr-02',
      title: 'Bhagwan Das Terrace Residence',
      location: 'C-Scheme, Jaipur',
      city: 'C-Scheme',
      category: 'Apartments/Flats',
      status: 'Private Listing',
      priceCr: 6.9,
      priceDisplay: '₹6.90 Cr',
      bhk: '4 BHK',
      sqft: 4450,
      plotSqft: 4450,
      image: '/images/jaipur-c-scheme.jpg',
      highlights: [
        'Wrap-Around Sunset Terrace',
        'Private Keyed Elevator Lobby',
        'Italian Travertine & Brushed Brass',
        'Steps from Central Park, C-Scheme',
      ],
      description:
        'Occupying a full private floor of a low-density 12-home building in C-Scheme, this spacious flat opens onto a landscaped terrace overlooking Central Park’s canopy with 12-foot ceilings and acoustic glazing.',
      yearBuilt: '2025',
      facing: 'East Facing',
      featured: true,
      isSold: false,
    },
    {
      id: 'kp-jpr-03',
      title: 'Aravalli Ridge Courtyard Villa',
      location: 'Amer Foothills, Kukas, Jaipur',
      city: 'Amer Foothills',
      category: 'Villa',
      status: 'Featured',
      priceCr: 9.25,
      priceDisplay: '₹9.25 Cr',
      bhk: '5 BHK',
      sqft: 6200,
      plotSqft: 11500,
      image: '/images/jaipur-amer-villa.jpg',
      highlights: [
        'Uninterrupted Aravalli Hill Views',
        'Central Reflecting Water Court',
        'Heated Plunge Pool & Gazebo',
        '24/7 Gated Enclave Security',
      ],
      description:
        'Framed by the Aravalli hills near Amer, this serene sanctuary anchors its double-height living pavilion around a calm reflecting water court, contemporary Rajasthani archways, and private resort lawns.',
      yearBuilt: '2024',
      facing: 'East · Vastu Compliant',
      featured: true,
      isSold: false,
    },
    {
      id: 'kp-jpr-04',
      title: 'Chitrakoot Sandstone Duplex Villa',
      location: 'Main Vaishali Nagar, Jaipur',
      city: 'Main Vaishali Nagar',
      category: 'Villa',
      status: 'New Release',
      priceCr: 4.35,
      priceDisplay: '₹4.35 Cr',
      bhk: '4 BHK',
      sqft: 3950,
      plotSqft: 3200,
      image: '/images/jaipur-vaishali.jpg',
      highlights: [
        'Cantilevered Upper Lounge Balcony',
        'Carved Sandstone & Teak Facade',
        'Home Automation & Solar Ready',
        'Quiet Park-Facing Lane',
      ],
      description:
        'Located in a calm park-facing pocket of Vaishali Nagar, this independent modern villa combines clean ivory volumes, carved warm sandstone cladding, a private plunge veranda, and sunlit family lounges.',
      yearBuilt: '2025',
      facing: 'North Facing',
      featured: false,
      isSold: true,
    },
    {
      id: 'kp-jpr-05',
      title: 'The Canopy Sky Residence',
      location: 'Jawahar Circle, Malviya Nagar, Jaipur',
      city: 'Malviya Nagar',
      category: 'Apartments/Flats',
      status: 'Featured',
      priceCr: 2.85,
      priceDisplay: '₹2.85 Cr',
      bhk: '3-4 BHK',
      sqft: 2750,
      plotSqft: 2750,
      image: '/images/jaipur-jawahar-circle.jpg',
      highlights: [
        'Deep Timber Dining Deck',
        'Views Over Jawahar Circle Greens',
        '10 Mins to Jaipur International Airport',
        'Private Club & Heated Lap Pool',
      ],
      description:
        'Designed for effortless lock-and-leave luxury near Jawahar Circle, featuring seamless indoor-outdoor timber decking, warm neutral stone finishes, and immediate connectivity to Jaipur’s business and airport corridor.',
      yearBuilt: '2025',
      facing: 'North-East Facing',
      featured: false,
      isSold: false,
    },
    {
      id: 'kp-jpr-06',
      title: 'Bapu Nagar Heritage Courtyard Kothi',
      location: 'Bapu Nagar, Jaipur',
      city: 'Bapu Nagar',
      category: 'Kothi',
      status: 'Private Listing',
      priceCr: 7.4,
      priceDisplay: '₹7.40 Cr',
      bhk: '4 BHK',
      sqft: 4900,
      plotSqft: 4500,
      image: '/images/jaipur-bapu-nagar.jpg',
      highlights: [
        'Infinity Courtyard Plunge Pool',
        'Double-Height Living Atrium',
        'JDA Freehold Corner Plot',
        '5 Mins to Rambagh & JLN Marg',
      ],
      description:
        'Positioned on a prime corner plot in central Bapu Nagar, this contemporary residence reinterprets classic Jaipur courtyard living with arched colonnades, golden twilight lighting, and total perimeter privacy.',
      yearBuilt: '2026',
      facing: 'East Facing',
      featured: false,
      isSold: false,
    },
  ],
  testimonials: [
    {
      quote:
        'Koala Properties understood our brief for Civil Lines from day one—verified JDA patta paperwork, private viewings without noise, and seamless closing.',
      author: 'Vikramaditya & Ananya Rathore',
      role: 'Acquired Bungalow in Civil Lines, Jaipur',
    },
    {
      quote:
        'Their C-Scheme apartment curation is unmatched. The home we bought wasn’t listed on public portals and checked every Vastu and sunlight detail.',
      author: 'Rajeshwar Singhania',
      role: 'Acquired Terrace Flat in C-Scheme, Jaipur',
    },
    {
      quote:
        'From independent legal due diligence to coordinating our Aravalli foothills villa handover near Amer, every step felt calm and transparent.',
      author: 'Dr. Nandini Agarwal',
      role: 'Acquired Courtyard Villa, Amer Foothills',
    },
  ],
};
