export const WELCOME_MESSAGE = `Hi! 👋 Welcome to TechPath.

I'm here to help you understand how TechPath works and guide you through your learning journey.

What would you like to know?`;

export const FAQ_ITEMS = [
  {
    id: 'what-is-techpath',
    question: 'What is TechPath?',
    keywords: ['what is techpath', 'about', 'platform', 'overview', 'purpose'],
    answer:
      'TechPath is a structured technology learning platform that helps learners move from exploration to a clear weekly study plan. It combines 21 technology learning areas, adaptive knowledge placement, explainable track recommendations, dependency-ordered roadmaps, progress tracking, and a curated library of reviewed learning resources.',
    links: [
      { label: 'Explore tracks', to: '/tracks' },
      { label: 'Browse resources', to: '/resources' },
    ],
    relatedIds: ['how-does-techpath-work', 'what-is-a-tech-path', 'where-start-beginner'],
  },
  {
    id: 'how-does-techpath-work',
    question: 'How does TechPath work?',
    keywords: ['how does it work', 'workflow', 'steps', 'process', 'use techpath'],
    answer:
      'You can browse tracks and resources without an account. When you sign in, you can set your goals, weekly hours, language, and preferred formats in Profile, take a short adaptive assessment to measure your current knowledge, review explainable recommendations on your Dashboard, and add a track to generate a step-by-step roadmap where you mark topics complete as you learn.',
    links: [
      { label: 'Open Dashboard', to: '/dashboard', authRequired: true },
      { label: 'Take assessment', to: '/assessment', authRequired: true },
    ],
    relatedIds: ['how-recommendations-work', 'how-paths-generated', 'how-track-progress'],
  },
  {
    id: 'what-is-a-tech-path',
    question: 'What is a Tech Path?',
    keywords: ['tech path', 'technology track', 'track', 'learning area', 'levels', 'families'],
    answer:
      'A Tech Path (technology track) is a structured learning sequence within one of 21 technology areas—such as Backend Development, Frontend Development, Cloud Computing, Data Analysis, or Cybersecurity. Tracks are organized into Beginner, Intermediate, and Advanced levels, each with clear learning objectives, expected outcomes, core skills, ordered stages, and topic completion criteria.',
    links: [{ label: 'View all tracks', to: '/tracks' }],
    relatedIds: ['how-paths-generated', 'where-start-beginner', 'change-selected-track'],
  },
  {
    id: 'how-paths-generated',
    question: 'How are learning paths generated?',
    keywords: ['generated', 'roadmap', 'stages', 'snapshot', 'prerequisites', 'create roadmap'],
    answer:
      'When you click "Add my roadmap" on a track (or create one from your Dashboard), TechPath checks readiness and prerequisite learning areas—Beginner tracks are open right away, while Intermediate and Advanced tracks check your assessment or skill evidence first. It then saves a reproducible plan snapshot scaled to your weekly study hours and creates your trackable stages and topics.',
    links: [
      { label: 'Browse tracks', to: '/tracks' },
      { label: 'Open Dashboard', to: '/dashboard', authRequired: true },
    ],
    relatedIds: ['how-recommendations-work', 'how-track-progress', 'change-selected-track'],
  },
  {
    id: 'how-recommendations-work',
    question: 'How does the recommendation system work?',
    keywords: ['recommendation', 'score', 'weights', 'match', 'algorithm', 'explainable'],
    answer:
      'TechPath evaluates active tracks across five transparent weighted factors: Assessment evidence (30%), Interest and selected tracks (25%), Prerequisites (20%), Language/format/pricing Preferences (15%), and Weekly Time fit (10%). Each recommendation shows its match score, reasons, starting stage, readiness status, and skill gaps—and omits non-beginner tracks until prerequisite evidence is met.',
    links: [
      { label: 'View recommendations', to: '/dashboard', authRequired: true },
      { label: 'Tune preferences', to: '/profile', authRequired: true },
    ],
    relatedIds: ['how-does-techpath-work', 'how-paths-generated', 'change-selected-track'],
  },
  {
    id: 'are-resources-free',
    question: 'Are the learning resources free?',
    keywords: ['free', 'cost', 'price', 'curated library', 'resources'],
    answer:
      'Most resources in the TechPath library are completely free, alongside clearly labelled freemium and paid options. Every entry lists its pricing classification, format, difficulty level, available languages (English and/or Arabic), mapped skills, provider, and an access verification record so you know what to expect before opening it.',
    links: [{ label: 'Explore resource library', to: '/resources' }],
    relatedIds: ['free-vs-paid-resources', 'how-recommendations-work'],
  },
  {
    id: 'free-vs-paid-resources',
    question: "What's the difference between free and paid resources?",
    keywords: ['difference', 'free and paid', 'freemium', 'paid', 'pricing'],
    answer:
      'Free resources grant full access to the learning material at no cost. Freemium resources let you learn core lessons for free while offering optional paid upgrades, extras, or certificates. Paid resources require a purchase or subscription. You can filter by pricing on the Resources page or set your preferred pricing classes in your Profile.',
    links: [
      { label: 'Filter resources by pricing', to: '/resources' },
      { label: 'Update pricing preferences', to: '/profile', authRequired: true },
    ],
    relatedIds: ['are-resources-free', 'how-recommendations-work'],
  },
  {
    id: 'how-track-progress',
    question: 'How do I track my learning progress?',
    keywords: ['track', 'progress', 'completed', 'topics', 'confidence', 'ratings', 'history'],
    answer:
      'Open any saved roadmap from your Dashboard to update each topic between "Not started", "In progress", and "Completed". TechPath automatically calculates your overall completion percentage, records learning history milestones, and lets you adjust self-reported skill confidence sliders (0–100%) on the Progress page.',
    links: [
      { label: 'Open Progress', to: '/progress', authRequired: true },
      { label: 'Open Dashboard', to: '/dashboard', authRequired: true },
    ],
    relatedIds: ['how-paths-generated', 'change-selected-track'],
  },
  {
    id: 'change-selected-track',
    question: 'Can I change my selected tech track?',
    keywords: ['change track', 'switch track', 'multiple roadmaps', 'selected learning tracks'],
    answer:
      'Yes! You can update your Selected learning tracks at any time in Profile to immediately adjust your recommendations. You can also browse the Tracks catalog and add roadmaps for other tracks you are ready for—TechPath allows you to maintain and switch between multiple active roadmaps.',
    links: [
      { label: 'Edit selected tracks', to: '/profile', authRequired: true },
      { label: 'Browse tracks', to: '/tracks' },
    ],
    relatedIds: ['how-paths-generated', 'how-track-progress', 'how-recommendations-work'],
  },
  {
    id: 'where-start-beginner',
    question: 'Where should I start as a beginner?',
    keywords: ['beginner', 'start', 'new', 'first step', 'get started', 'onboarding'],
    answer:
      'Start by browsing the Tracks page and filtering by BEGINNER to explore all 21 learning areas—no account required. When you are ready to save a plan, create a free account and take a short placement assessment in your area of interest so TechPath can recommend a beginner path and generate your roadmap.',
    links: [
      { label: 'Browse beginner tracks', to: '/tracks' },
      { label: 'Create a free account', to: '/register', guestOnly: true },
      { label: 'Take placement assessment', to: '/assessment', authRequired: true },
    ],
    relatedIds: ['what-is-a-tech-path', 'how-does-techpath-work', 'are-resources-free'],
  },
];

export const SUGGESTED_QUESTIONS = FAQ_ITEMS.map(({ id, question }) => ({ id, question }));

const FAQ_BY_ID = new Map(FAQ_ITEMS.map((item) => [item.id, item]));

export function getRelatedQuestions(relatedIds = []) {
  return relatedIds.map((id) => FAQ_BY_ID.get(id)).filter(Boolean);
}

export function findFaqMatch(rawInput) {
  const input = String(rawInput || '').trim().toLowerCase();
  if (!input) {
    return {
      matched: false,
      answer:
        'Please choose one of the suggested questions below or type a question about TechPath tracks, recommendations, resources, or progress.',
      links: [
        { label: 'Browse tracks', to: '/tracks' },
        { label: 'Browse resources', to: '/resources' },
      ],
      related: getRelatedQuestions(['what-is-techpath', 'how-does-techpath-work', 'where-start-beginner']),
    };
  }

  const exact = FAQ_ITEMS.find(
    (item) => item.id === input || item.question.toLowerCase() === input,
  );
  if (exact) {
    return {
      matched: true,
      item: exact,
      related: getRelatedQuestions(exact.relatedIds),
    };
  }

  const tokens = input
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((token) => token.length > 2);

  let bestItem = null;
  let bestScore = 0;

  for (const item of FAQ_ITEMS) {
    let score = 0;
    const questionLower = item.question.toLowerCase();
    for (const kw of item.keywords) {
      if (input.includes(kw)) {
        score += kw.includes(' ') ? 4 : 2;
      }
    }
    for (const token of tokens) {
      if (questionLower.includes(token)) score += 1.5;
      if (item.keywords.some((kw) => kw.includes(token))) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      bestItem = item;
    }
  }

  if (bestItem && bestScore >= 2) {
    return {
      matched: true,
      item: bestItem,
      related: getRelatedQuestions(bestItem.relatedIds),
    };
  }

  return {
    matched: false,
    answer:
      "I couldn't find an exact FAQ match for that question. I'm a built-in TechPath guide focused on how tracks, recommendations, roadmaps, resources, and progress tracking work—try one of these common topics instead:",
    links: [
      { label: 'Explore tracks', to: '/tracks' },
      { label: 'Explore resources', to: '/resources' },
    ],
    related: getRelatedQuestions(['how-does-techpath-work', 'how-recommendations-work', 'where-start-beginner']),
  };
}
