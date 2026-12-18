const bcrypt = require('bcryptjs');
const { createPrismaClient } = require('../src/config/prisma');
const { families, existingSlugs, resources } = require('./catalog-data');

const levels = {
  BEGINNER: {
    hours: 80,
    title: 'Start with the core',
    objective: 'Build confidence with core concepts and small guided exercises.',
    project: 'Create a small working demonstration that uses the core ideas and includes setup instructions.',
    outcome: 'A working beginner project and a clear explanation of the concepts used.',
  },
  INTERMEDIATE: {
    hours: 140,
    title: 'Apply the discipline',
    objective: 'Combine core skills into reliable components and solve realistic problems.',
    project: 'Build a complete feature with tests, documentation, and a short design rationale.',
    outcome: 'A tested portfolio project with maintainable structure and documented decisions.',
  },
  ADVANCED: {
    hours: 220,
    title: 'Design for production',
    objective: 'Make architecture, performance, reliability, and trade-off decisions for production work.',
    project: 'Deliver a production-style capstone with measurement, failure handling, and an operations or evaluation plan.',
    outcome: 'A measurable capstone that demonstrates advanced design, validation, and operational judgment.',
  },
};

const levelOrder = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'];
const resourceDifficultyByKey = {
  postgreslabs: 'INTERMEDIATE',
  git: 'BEGINNER',
  owasp: 'BEGINNER',
  owaspdev: 'INTERMEDIATE',
  tryhackme: 'INTERMEDIATE',
  docker: 'BEGINNER',
  microsoftcert: 'INTERMEDIATE',
  codecademy: 'BEGINNER',
  coursera: 'BEGINNER',
  edraakpython: 'BEGINNER',
  githubskills: 'BEGINNER',
  pandas: 'INTERMEDIATE',
  sklearn: 'INTERMEDIATE',
  kaggle: 'BEGINNER',
  gamephaser: 'BEGINNER',
  mdaccessibility: 'INTERMEDIATE',
  material: 'BEGINNER',
  figma: 'BEGINNER',
  postgresqlbook: 'INTERMEDIATE',
  linuxfoundation: 'INTERMEDIATE',
  istqb: 'BEGINNER',
  freeertos: 'ADVANCED',
  flutter: 'BEGINNER',
  android: 'BEGINNER',
  godot: 'BEGINNER',
  unity: 'BEGINNER',
  typescript: 'INTERMEDIATE',
  vue: 'BEGINNER',
  angular: 'BEGINNER',
  fastapi: 'BEGINNER',
  googlemlcc: 'BEGINNER',
  pytorch: 'ADVANCED',
  airflow: 'INTERMEDIATE',
  kubernetes: 'INTERMEDIATE',
  ciscoNetworking: 'BEGINNER',
  ciscoCyber: 'BEGINNER',
  ciscoOS: 'BEGINNER',
  wireshark: 'INTERMEDIATE',
  playwright: 'INTERMEDIATE',
  cypress: 'INTERMEDIATE',
  mysql: 'BEGINNER',
  mongodb: 'BEGINNER',
  espidf: 'INTERMEDIATE',
  arduinoExamples: 'BEGINNER',
  ciscoIot: 'BEGINNER',
};
const legacyDifficulty = {
  'frontend-development': 'BEGINNER',
  'backend-development': 'BEGINNER',
  'full-stack-development': 'INTERMEDIATE',
  'mobile-development': 'BEGINNER',
  cybersecurity: 'INTERMEDIATE',
  'data-science': 'BEGINNER',
  'artificial-intelligence': 'INTERMEDIATE',
  'cloud-computing': 'BEGINNER',
  devops: 'INTERMEDIATE',
  'ui-ux-design': 'BEGINNER',
};

const toSlug = (value) => value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function trackSlug(family, difficulty) {
  if (existingSlugs[family.slug] && legacyDifficulty[family.slug] === difficulty) return existingSlugs[family.slug];
  return `${family.slug}-${difficulty.toLowerCase()}`;
}

function makeTrackCopy(family, difficulty) {
  const level = levels[difficulty];
  const prerequisiteNote = family.prerequisites.length
    ? ` This level assumes familiarity with ${family.prerequisites.join(', ').replaceAll('-', ' ')}.`
    : '';
  return {
    title: `${family.title} — ${difficulty[0]}${difficulty.slice(1).toLowerCase()}`,
    description: `${family.description} ${level.objective}${prerequisiteNote}`,
    estimatedWeeks: Math.ceil(level.hours / 5),
    estimatedHours: level.hours,
    learningObjectives: family.skills.map(([name]) => `${difficulty === 'BEGINNER' ? 'Explain and practice' : difficulty === 'INTERMEDIATE' ? 'Apply and validate' : 'Design and evaluate'} ${name}.`),
    expectedOutcomes: [level.outcome, `${family.title} project based on ${family.skills.slice(-2).map(([name]) => name).join(' and ')}.`],
  };
}

function assessmentQuestion(family, skill, skillIndex, difficulty, questionIndex = 0, version = 2) {
  const legacyPrompt = difficulty === 'BEGINNER'
    ? `Which practice best demonstrates ${skill[0]} in ${family.title}?`
    : difficulty === 'INTERMEDIATE'
      ? `A team is building a ${family.title.toLowerCase()} solution. Which action best applies ${skill[0]}?`
      : `For a production ${family.title.toLowerCase()} system, which approach best demonstrates advanced ${skill[0]} judgment?`;
  const promptTemplates = {
    BEGINNER: [
      `A learner is starting a ${family.title} task. Which action best demonstrates ${skill[0]}?`,
      `Which example shows a basic understanding of ${skill[0]} in ${family.title}?`,
      `For an introductory ${family.title} exercise, which choice is the strongest use of ${skill[0]}?`,
    ],
    INTERMEDIATE: [
      `In a working ${family.title.toLowerCase()} project, which action best applies ${skill[0]}?`,
      `A teammate needs to validate ${skill[0]} in a ${family.title.toLowerCase()} solution. What should they do?`,
      `When integrating ${skill[0]} into a larger ${family.title.toLowerCase()} feature, which approach is sound?`,
    ],
    ADVANCED: [
      `A production ${family.title.toLowerCase()} system has competing constraints. Which approach best demonstrates advanced ${skill[0]} judgment?`,
      `During a production review of ${family.title.toLowerCase()}, which trade-off best demonstrates ${skill[0]} expertise?`,
      `A large ${family.title.toLowerCase()} system must remain reliable under failure. Which design choice best applies ${skill[0]}?`,
    ],
  };
  const prompt = version < 3 ? legacyPrompt : promptTemplates[difficulty][questionIndex];
  const right = skill[1];
  const distractors = family.skills
    .filter((_, index) => index !== skillIndex)
    .map((entry) => entry[1])
    .slice(0, 2);
  const options = [right, ...distractors, 'Skip measurement and rely on an undocumented assumption.'];
  return { prompt, right, options };
}

function optionOrder(options, prompt) {
  const shift = [...prompt].reduce((value, char) => (value * 31 + char.charCodeAt(0)) >>> 0, 7) % options.length;
  return options.slice(shift).concat(options.slice(0, shift));
}

async function seedQuestion(prisma, familyId, family, skillId, skillIndex, difficulty, version = 2, questionIndex = 0) {
  const skill = family.skills[skillIndex];
  const content = assessmentQuestion(family, skill, skillIndex, difficulty, questionIndex, version);
  let question = await prisma.assessmentQuestion.findFirst({
    where: { familyId, version, difficulty, prompt: content.prompt },
    include: { options: true },
  });
  if (!question) question = await prisma.assessmentQuestion.create({
    data: {
      familyId,
      skillId,
      version,
      difficulty,
      prompt: content.prompt,
      explanation: `This item checks the applied skill: ${skill[1]}`,
      options: { create: optionOrder(content.options, content.prompt).map((text) => ({ text, isCorrect: text === content.right })) },
    },
    include: { options: true },
  });
  return question;
}

async function seedFamily(prisma, family) {
  const savedFamily = await prisma.trackFamily.upsert({
    where: { slug: family.slug },
    create: {
      slug: family.slug,
      title: family.title,
      category: family.category,
      description: family.description,
      learningObjectives: family.skills.map(([name]) => `Build capability in ${name}.`),
      expectedOutcomes: [`A portfolio-ready ${family.title.toLowerCase()} project.`, 'Evidence-based progression across three difficulty levels.'],
    },
    update: {
      title: family.title,
      category: family.category,
      description: family.description,
      learningObjectives: family.skills.map(([name]) => `Build capability in ${name}.`),
      expectedOutcomes: [`A portfolio-ready ${family.title.toLowerCase()} project.`, 'Evidence-based progression across three difficulty levels.'],
    },
  });

  const savedSkills = [];
  for (const [order, [name, description]] of family.skills.entries()) {
    const slug = toSlug(name);
    const skill = await prisma.skill.upsert({
      where: { slug },
      create: { slug, name, description },
      update: { name, description },
    });
    savedSkills.push(skill);
    if (order > 0) {
      await prisma.skillPrerequisite.upsert({
        where: { skillId_prerequisiteId: { skillId: skill.id, prerequisiteId: savedSkills[order - 1].id } },
        create: { skillId: skill.id, prerequisiteId: savedSkills[order - 1].id },
        update: {},
      });
    }
    for (const difficulty of [order < 2 ? 'BEGINNER' : order < 4 ? 'INTERMEDIATE' : 'ADVANCED']) {
      await seedQuestion(prisma, savedFamily.id, family, skill.id, order, difficulty, 2);
    }
  }

  const assessmentQuestionPlan = [
    { difficulty: 'BEGINNER', skillIndexes: [0, 1, 2] },
    { difficulty: 'INTERMEDIATE', skillIndexes: [1, 3, 4] },
    { difficulty: 'ADVANCED', skillIndexes: [2, 4, 5] },
  ];
  for (const { difficulty, skillIndexes } of assessmentQuestionPlan) {
    for (const [questionIndex, skillIndex] of skillIndexes.entries()) {
      await seedQuestion(prisma, savedFamily.id, family, savedSkills[skillIndex].id, skillIndex, difficulty, 3, questionIndex);
    }
  }

  for (const difficulty of levelOrder) {
    const trackCopy = makeTrackCopy(family, difficulty);
    const slug = trackSlug(family, difficulty);
    const existing = await prisma.track.findUnique({ where: { slug }, select: { id: true } });
    const track = await prisma.track.upsert({
      where: { slug },
      create: { slug, category: family.category, difficulty, familyId: savedFamily.id, active: true, ...trackCopy },
      update: { category: family.category, difficulty, familyId: savedFamily.id, active: true, ...trackCopy },
    });

    await prisma.trackSkill.deleteMany({ where: { trackId: track.id } });
    for (const [index, skill] of savedSkills.entries()) {
      await prisma.trackSkill.upsert({
        where: { trackId_skillId: { trackId: track.id, skillId: skill.id } },
        create: { trackId: track.id, skillId: skill.id, order: index + 1, estimatedHours: Math.ceil(levels[difficulty].hours / savedSkills.length), targetLevel: difficulty === 'BEGINNER' ? 50 : difficulty === 'INTERMEDIATE' ? 70 : 85 },
        update: { order: index + 1, estimatedHours: Math.ceil(levels[difficulty].hours / savedSkills.length), targetLevel: difficulty === 'BEGINNER' ? 50 : difficulty === 'INTERMEDIATE' ? 70 : 85 },
      });
    }

    const groups = [savedSkills.slice(0, 2), savedSkills.slice(2, 4), savedSkills.slice(4, 6)];
    for (const [stageIndex, skills] of groups.entries()) {
      const difficultyLabels = {
        BEGINNER: ['Learn the essentials', 'Practice with guided exercises', 'Build a first project'],
        INTERMEDIATE: ['Strengthen core techniques', 'Integrate realistic workflows', 'Deliver a tested feature'],
        ADVANCED: ['Evaluate architecture and trade-offs', 'Optimize and validate a production path', 'Complete a production-style capstone'],
      }[difficulty];
      const legacyStage = existing ? await prisma.roadmapStage.findUnique({ where: { trackId_order: { trackId: track.id, order: stageIndex + 1 } }, include: { topics: true } }) : null;
      let legacyHasHistory = false;
      for (const topic of legacyStage?.topics || []) {
        const progressCount = await prisma.userProgress.count({ where: { topicId: topic.id } });
        const eventCount = await prisma.learningEvent.count({ where: { topicId: topic.id } });
        if (progressCount + eventCount > 0) legacyHasHistory = true;
      }
      const stageOrder = legacyStage && legacyHasHistory ? stageIndex + 11 : stageIndex + 1;
      const stage = await prisma.roadmapStage.upsert({
        where: { trackId_order: { trackId: track.id, order: stageOrder } },
        create: {
          trackId: track.id,
          order: stageOrder,
          title: difficultyLabels[stageIndex],
          description: `${levels[difficulty].objective} Focus on ${skills.map((skill) => skill.name).join(' and ')}.`,
          estimatedHours: Math.ceil(levels[difficulty].hours / 3),
          learningObjectives: skills.map((skill) => `Demonstrate ${skill.name} in a practical exercise.`),
          projectBrief: stageIndex === 2 ? levels[difficulty].project : null,
        },
        update: {
          title: difficultyLabels[stageIndex],
          description: `${levels[difficulty].objective} Focus on ${skills.map((skill) => skill.name).join(' and ')}.`,
          estimatedHours: Math.ceil(levels[difficulty].hours / 3),
          learningObjectives: skills.map((skill) => `Demonstrate ${skill.name} in a practical exercise.`),
          projectBrief: stageIndex === 2 ? levels[difficulty].project : null,
        },
      });
      for (const [topicIndex, skill] of skills.entries()) {
        const desiredOrder = topicIndex + 1;
        const currentTopic = await prisma.roadmapTopic.findUnique({ where: { stageId_order: { stageId: stage.id, order: desiredOrder } }, select: { id: true } });
        const hasHistory = currentTopic ? (await prisma.userProgress.count({ where: { topicId: currentTopic.id } })) + (await prisma.learningEvent.count({ where: { topicId: currentTopic.id } })) > 0 : false;
        const order = hasHistory ? desiredOrder + 20 : desiredOrder;
        const activityType = stageIndex === 2 ? 'PROJECT' : stageIndex === 1 ? 'EXERCISE' : 'CONCEPT';
        await prisma.roadmapTopic.upsert({
          where: { stageId_order: { stageId: stage.id, order } },
          create: {
            stageId: stage.id,
            skillId: skill.id,
            title: `${activityType === 'CONCEPT' ? 'Understand' : activityType === 'EXERCISE' ? 'Practice' : 'Build'} ${skill.name}`,
            description: skill.description,
            order,
            activityType,
            completionCriteria: `Show the result in a small ${activityType.toLowerCase()} and explain the choices made.`,
            estimatedMinutes: stageIndex === 2 ? 240 : 90,
          },
          update: {
            skillId: skill.id,
            title: `${activityType === 'CONCEPT' ? 'Understand' : activityType === 'EXERCISE' ? 'Practice' : 'Build'} ${skill.name}`,
            description: skill.description,
            activityType,
            completionCriteria: `Show the result in a small ${activityType.toLowerCase()} and explain the choices made.`,
            estimatedMinutes: stageIndex === 2 ? 240 : 90,
          },
        });
      }
    }
  }

  return savedFamily;
}

async function seedResources(prisma, savedFamilies) {
  const familyIds = new Map(savedFamilies.map((family) => [family.slug, family.id]));
  for (const item of resources) {
    const verifiedAt = new Date();
    const saved = await prisma.resource.upsert({
      where: { url: item.url },
      create: {
        name: item.name,
        description: item.description,
        url: item.url,
        type: item.type,
        difficulty: item.difficulty || resourceDifficultyByKey[item.key] || 'BEGINNER',
        language: item.language,
        languages: item.languages || [item.language],
        provider: item.provider,
        author: item.author || null,
        estimatedMinutes: item.estimatedMinutes || null,
        pricing: item.pricing,
        verificationStatus: item.pricing === 'FREE' ? 'VERIFIED_FREE' : 'VERIFIED',
        verificationEvidenceUrl: item.url,
        verifiedAt,
        lastReviewedAt: verifiedAt,
      },
      update: {
        name: item.name,
        description: item.description,
        type: item.type,
        difficulty: item.difficulty || resourceDifficultyByKey[item.key] || 'BEGINNER',
        language: item.language,
        languages: item.languages || [item.language],
        provider: item.provider,
        author: item.author || null,
        estimatedMinutes: item.estimatedMinutes || null,
        pricing: item.pricing,
        verificationStatus: item.pricing === 'FREE' ? 'VERIFIED_FREE' : 'VERIFIED',
        verificationEvidenceUrl: item.url,
        lastReviewedAt: verifiedAt,
      },
    });
    for (const familySlug of item.families) {
      const familyId = familyIds.get(familySlug);
      if (familyId) await prisma.resourceFamily.upsert({
        where: { resourceId_familyId: { resourceId: saved.id, familyId } },
        create: { resourceId: saved.id, familyId },
        update: {},
      });
      const family = families.find((entry) => entry.slug === familySlug);
      for (const [name] of family?.skills || []) {
        const skill = await prisma.skill.findUnique({ where: { slug: toSlug(name) }, select: { id: true } });
        if (skill) await prisma.resourceSkill.upsert({
          where: { resourceId_skillId: { resourceId: saved.id, skillId: skill.id } },
          create: { resourceId: saved.id, skillId: skill.id },
          update: {},
        });
      }
    }
  }
}

async function main() {
  const prisma = await createPrismaClient();
  try {
    await prisma.trackFamilyPrerequisite.deleteMany({});
    await prisma.skillPrerequisite.deleteMany({});
    const savedFamilies = [];
    for (const family of families) savedFamilies.push(await seedFamily(prisma, family));
    for (const family of families) {
      const currentFamily = savedFamilies.find((item) => item.slug === family.slug);
      for (const prerequisiteSlug of family.prerequisites) {
        const prerequisite = savedFamilies.find((item) => item.slug === prerequisiteSlug);
        if (prerequisite) await prisma.trackFamilyPrerequisite.upsert({
          where: { familyId_prerequisiteId: { familyId: currentFamily.id, prerequisiteId: prerequisite.id } },
          create: { familyId: currentFamily.id, prerequisiteId: prerequisite.id },
          update: {},
        });
      }
    }
    await seedResources(prisma, savedFamilies);

    if (process.env.SEED_ADMIN_EMAIL && process.env.SEED_ADMIN_PASSWORD) {
      const email = process.env.SEED_ADMIN_EMAIL.toLowerCase();
      await prisma.user.upsert({
        where: { email },
        create: { name: 'TechPath Administrator', email, passwordHash: await bcrypt.hash(process.env.SEED_ADMIN_PASSWORD, 12), role: 'ADMIN', preferences: { create: {} } },
        update: { role: 'ADMIN' },
      });
    }

    const trackCount = await prisma.track.count({ where: { active: true } });
    const resourceCount = await prisma.resource.count({ where: { verificationStatus: { in: ['VERIFIED_FREE', 'VERIFIED'] } } });
    const questionCount = await prisma.assessmentQuestion.count({ where: { active: true } });
    console.log(`Seeded ${savedFamilies.length} track families, ${trackCount} active levels, ${resourceCount} verified resources, and ${questionCount} assessment questions.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  let detail = String(error?.message || error?.code || error?.name || 'unknown error');
  for (const secret of [process.env.DATABASE_URL, process.env.SEED_ADMIN_PASSWORD, process.env.JWT_SECRET].filter(Boolean)) detail = detail.replaceAll(secret, '[redacted]');
  console.error(`Catalog seed failed: ${detail}`);
  process.exitCode = 1;
});
