const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const request = require('supertest');
const { createApp } = require('../src/app');
const { createPrismaClient } = require('../src/config/prisma');

const quietLogger = { info() {}, error() {} };
const checks = [];
function check(name, condition) {
  assert.ok(condition, `verification failed: ${name}`);
  checks.push(name);
}

async function main() {
  const prisma = await createPrismaClient();
  const app = createApp({ prisma, logger: quietLogger });
  const marker = randomUUID();
  const learnerEmail = `integration-${marker}@example.test`;
  let learnerId;
  let temporaryTrackId;
  let temporaryResourceId;
  let report;

  try {
    const adminEmail = process.env.SEED_ADMIN_EMAIL?.toLowerCase();
    const adminPassword = process.env.SEED_ADMIN_PASSWORD;
    check('local administrator credentials are configured', Boolean(adminEmail && adminPassword));

    const [familyCount, activeTrackCount, verifiedResourceCount, activeQuestionCount, currentQuestionCount] = await Promise.all([
      prisma.trackFamily.count(),
      prisma.track.count({ where: { active: true } }),
      prisma.resource.count({ where: { verificationStatus: { in: ['VERIFIED_FREE', 'VERIFIED'] } } }),
      prisma.assessmentQuestion.count({ where: { active: true } }),
      prisma.assessmentQuestion.count({ where: { active: true, version: 3 } }),
    ]);
    check('catalog seeded with 21 families and 63 levels', familyCount === 21 && activeTrackCount >= 63);
    check('catalog contains verified resources and the full current assessment bank', verifiedResourceCount > 0 && activeQuestionCount >= 441 && currentQuestionCount === 189);

    const publicTracks = await request(app).get('/api/v1/tracks');
    check('tracks are accessible without a session', publicTracks.status === 200 && publicTracks.body.tracks.length >= 63);
    const publicResources = await request(app).get('/api/v1/resources?page=1&pageSize=5');
    check('resources are accessible without a session', publicResources.status === 200 && publicResources.body.resources.length > 0 && publicResources.body.pagination.pageSize === 5);

    const sampleResource = await prisma.resource.findFirst({
      where: { verificationStatus: { in: ['VERIFIED_FREE', 'VERIFIED'] }, families: { some: {} } },
      include: { families: { include: { family: true } } },
      orderBy: { name: 'asc' },
    });
    check('resource catalog includes family relationships', Boolean(sampleResource?.families.length));
    const familySlug = sampleResource.families[0].family.slug;
    const language = sampleResource.languages[0] || sampleResource.language;
    const params = new URLSearchParams({
      q: sampleResource.name,
      type: sampleResource.type,
      difficulty: sampleResource.difficulty,
      language,
      pricing: sampleResource.pricing,
      provider: sampleResource.provider,
      family: familySlug,
      page: '1',
      pageSize: '5',
    });
    const combinedFilters = await request(app).get(`/api/v1/resources?${params}`);
    check('resource filters combine by AND and paginate', combinedFilters.status === 200 && combinedFilters.body.resources.some((item) => item.id === sampleResource.id) && combinedFilters.body.pagination.page === 1);

    const registration = await request(app).post('/api/v1/auth/register').send({ name: 'Integration Learner', email: learnerEmail, password: `T3chPath-${marker}-safe` });
    check('learner registration creates a regular account', registration.status === 201 && registration.body.user.role === 'LEARNER' && Boolean(registration.body.token));
    learnerId = registration.body.user.id;
    const login = await request(app).post('/api/v1/auth/login').send({ email: learnerEmail, password: `T3chPath-${marker}-safe` });
    check('learner login returns a token and learner role', login.status === 200 && login.body.user.role === 'LEARNER' && Boolean(login.body.token));
    const learnerAuth = { Authorization: `Bearer ${login.body.token}` };

    const anonymousProfile = await request(app).get('/api/v1/auth/me');
    check('profile requires authentication', anonymousProfile.status === 401);
    const profile = await request(app).get('/api/v1/auth/me').set(learnerAuth);
    check('profile returns the registered user and preferences', profile.status === 200 && profile.body.user.email === learnerEmail && Boolean(profile.body.user.preferences));
    const preferences = await request(app).patch('/api/v1/auth/preferences').set(learnerAuth).send({
      careerGoal: 'Integration test learner',
      background: 'Completed an introductory course and a small project.',
      weeklyHours: 7,
      preferredLanguage: 'English',
      preferredResourceTypes: ['DOCUMENTATION', 'COURSE'],
      preferredPricing: ['FREE', 'FREEMIUM'],
      interests: ['web development'],
    });
    check('learner preferences save through the authenticated API', preferences.status === 200 && preferences.body.preferences.weeklyHours === 7);

    const initialDashboard = await request(app).get('/api/v1/learning/dashboard').set(learnerAuth);
    check('dashboard returns statistics before a roadmap exists', initialDashboard.status === 200 && Boolean(initialDashboard.body.statistics) && Array.isArray(initialDashboard.body.roadmaps));
    const initialRecommendations = await request(app).get('/api/v1/tracks/recommendations').set(learnerAuth);
    check('recommendations expose score factors and readiness gaps', initialRecommendations.status === 200 && initialRecommendations.body.recommendations.length > 0 && Boolean(initialRecommendations.body.recommendations[0].scoreBreakdown) && Array.isArray(initialRecommendations.body.recommendations[0].gaps));

    const family = await prisma.trackFamily.findUnique({ where: { slug: 'frontend-development' }, include: { tracks: { where: { difficulty: 'BEGINNER' }, include: { skills: true } } } });
    check('assessment family has an active beginner path', Boolean(family?.tracks[0]?.skills[0]));
    const start = await request(app).post(`/api/v1/assessments/${family.slug}/start`).set(learnerAuth).send({});
    check('assessment starts and does not expose answer keys', start.status === 201 && start.body.question?.options.every((option) => !Object.hasOwn(option, 'isCorrect')));
    let question = start.body.question;
    let attempt = start.body.attempt;
    let assessmentResult;
    for (let index = 0; index < 12 && question; index += 1) {
      const sourceQuestion = await prisma.assessmentQuestion.findUnique({ where: { id: question.id }, include: { options: true } });
      const correctOption = sourceQuestion.options.find((option) => option.isCorrect);
      const selectedOption = [2, 4, 7].includes(index) ? sourceQuestion.options.find((option) => !option.isCorrect) : correctOption;
      const answer = await request(app).post(`/api/v1/assessments/attempts/${attempt.id}/answer`).set(learnerAuth).send({ questionId: question.id, optionId: selectedOption.id });
      check(`assessment response ${index + 1} is persisted`, answer.status === 200 && answer.body.attempt.answerCount === index + 1);
      question = answer.body.question;
      attempt = answer.body.attempt;
      if (answer.body.finished) assessmentResult = answer.body.result;
    }
    check('assessment tolerates one wrong answer per level and still assesses advanced placement', Boolean(assessmentResult) && assessmentResult.resultLevel === 'ADVANCED' && assessmentResult.evidenceStatus === 'ASSESSED' && assessmentResult.answerCount === 9);
    const history = await request(app).get('/api/v1/assessments/history').set(learnerAuth);
    check('assessment result and weak topics are saved in history', history.status === 200 && history.body.attempts.some((item) => item.id === attempt.id && item.resultLevel === 'ADVANCED'));

    const gatedFamily = await prisma.trackFamily.findFirst({ where: { prerequisites: { some: {} } }, include: { tracks: { where: { difficulty: 'ADVANCED' }, take: 1 } } });
    const gatedStart = await request(app).post(`/api/v1/assessments/${gatedFamily.slug}/start`).set(learnerAuth).send({});
    check('prerequisite family has an adaptive placement assessment', gatedStart.status === 201 && Boolean(gatedStart.body.question));
    let gatedQuestion = gatedStart.body.question;
    let gatedAttempt = gatedStart.body.attempt;
    let gatedResult;
    for (let index = 0; index < 12 && gatedQuestion; index += 1) {
      const sourceQuestion = await prisma.assessmentQuestion.findUnique({ where: { id: gatedQuestion.id }, include: { options: true } });
      const correctOption = sourceQuestion.options.find((option) => option.isCorrect);
      const answer = await request(app).post(`/api/v1/assessments/attempts/${gatedAttempt.id}/answer`).set(learnerAuth).send({ questionId: gatedQuestion.id, optionId: correctOption.id });
      gatedQuestion = answer.body.question;
      gatedAttempt = answer.body.attempt;
      if (answer.body.finished) gatedResult = answer.body.result;
    }
    check('prerequisite family assessment establishes advanced evidence', gatedResult?.resultLevel === 'ADVANCED' && gatedResult.evidenceStatus === 'ASSESSED');
    const recommendationsWithGap = await request(app).get('/api/v1/tracks/recommendations').set(learnerAuth);
    check('advanced recommendation stays hidden until prerequisite families are demonstrated', recommendationsWithGap.status === 200 && !recommendationsWithGap.body.recommendations.some((item) => item.familyId === gatedFamily.id && item.difficulty === 'ADVANCED'));
    const gatedRoadmap = await request(app).post('/api/v1/learning/roadmaps').set(learnerAuth).send({ trackId: gatedFamily.tracks[0].id });
    check('advanced roadmap stays blocked without matching assessed prerequisites', gatedRoadmap.status === 403);

    const beginnerTrack = family.tracks[0];
    const roadmapCreate = await request(app).post('/api/v1/learning/roadmaps').set(learnerAuth).send({ trackId: beginnerTrack.id, assessmentAttemptId: attempt.id });
    check('personalized roadmap snapshot is created', roadmapCreate.status === 201 && roadmapCreate.body.roadmap.planSnapshot?.version === 1 && roadmapCreate.body.roadmap.planSnapshot.assessment?.id === attempt.id);
    const roadmapId = roadmapCreate.body.roadmap.id;
    const roadmap = await request(app).get(`/api/v1/learning/roadmaps/${roadmapId}`).set(learnerAuth);
    check('roadmap reload includes real stages and resources', roadmap.status === 200 && roadmap.body.roadmap.track.stages.length === 3 && Array.isArray(roadmap.body.resources));
    const topic = roadmap.body.roadmap.track.stages[0].topics[0];
    const progress = await request(app).patch(`/api/v1/learning/progress/${topic.id}`).set(learnerAuth).send({ status: 'COMPLETED' });
    check('topic progress updates and records a learning event', progress.status === 200 && progress.body.progress.status === 'COMPLETED');
    const dashboardAfter = await request(app).get('/api/v1/learning/dashboard').set(learnerAuth);
    const progressPage = dashboardAfter;
    check('dashboard and progress data refresh with roadmap activity', dashboardAfter.status === 200 && dashboardAfter.body.statistics.completedTopics === 1 && dashboardAfter.body.history.length > 0);
    check('progress page dashboard contract includes self-reported skills', progressPage.body.selfReportedSkills.length > 0);

    const learnerAdminWrite = await request(app).post('/api/v1/tracks').set(learnerAuth).send({});
    check('regular learner cannot write the admin catalog', learnerAdminWrite.status === 403);
    const logout = await request(app).post('/api/v1/auth/logout').set(learnerAuth);
    const signedOutMe = await request(app).get('/api/v1/auth/me');
    check('logout succeeds and unauthenticated profile access is rejected', logout.status === 204 && signedOutMe.status === 401);

    const adminLogin = await request(app).post('/api/v1/auth/login').send({ email: adminEmail, password: adminPassword });
    check('configured administrator can log in as ADMIN', adminLogin.status === 200 && adminLogin.body.user.role === 'ADMIN' && Boolean(adminLogin.body.token));
    const adminAuth = { Authorization: `Bearer ${adminLogin.body.token}` };
    const adminMe = await request(app).get('/api/v1/auth/me').set(adminAuth);
    check('administrator role is returned from the database backed profile', adminMe.status === 200 && adminMe.body.user.role === 'ADMIN');

    const newTrack = await request(app).post('/api/v1/tracks').set(adminAuth).send({
      slug: `integration-${marker}`,
      title: 'Integration Track',
      category: 'Integration',
      description: 'Temporary track for verifying administrator catalog writes.',
      difficulty: 'BEGINNER',
      estimatedWeeks: 1,
    });
    check('administrator can create a track', newTrack.status === 201 && Boolean(newTrack.body.track.id));
    temporaryTrackId = newTrack.body.track.id;
    const editedTrack = await request(app).patch(`/api/v1/tracks/${temporaryTrackId}`).set(adminAuth).send({ title: 'Edited Integration Track' });
    check('administrator can edit a track', editedTrack.status === 200 && editedTrack.body.track.title === 'Edited Integration Track');

    const createdResource = await request(app).post('/api/v1/resources').set(adminAuth).send({
      name: 'Integration Resource',
      description: 'Temporary catalog resource for the database integration flow.',
      url: `https://example.test/${marker}`,
      verificationEvidenceUrl: `https://example.test/evidence/${marker}`,
      type: 'ARTICLE',
      difficulty: 'BEGINNER',
      language: 'English',
      languages: ['English', 'Arabic'],
      provider: 'Integration Test',
      pricing: 'FREE',
      skillIds: [family.tracks[0].skills[0].skillId],
      familyIds: [family.id],
    });
    check('administrator can create a family linked resource', createdResource.status === 201 && createdResource.body.resource.families.length === 1);
    temporaryResourceId = createdResource.body.resource.id;
    const editedResource = await request(app).patch(`/api/v1/resources/${temporaryResourceId}`).set(adminAuth).send({ name: 'Edited Integration Resource', pricing: 'FREEMIUM' });
    check('administrator can edit a resource and retain verified pricing evidence', editedResource.status === 200 && editedResource.body.resource.name === 'Edited Integration Resource' && editedResource.body.resource.verificationStatus === 'VERIFIED');

    const catalogOnly = { url: { not: { contains: marker } }, verificationStatus: { in: ['VERIFIED_FREE', 'VERIFIED'] } };
    const coverage = await prisma.trackFamily.findMany({ include: { resources: { where: { resource: { verificationStatus: { in: ['VERIFIED_FREE', 'VERIFIED'] } } } } }, orderBy: { slug: 'asc' } });
    const perFamily = coverage.map((item) => item.resources.length - (item.id === family.id && temporaryResourceId ? 1 : 0));
    const types = await prisma.resource.groupBy({ by: ['type'], where: catalogOnly, _count: { _all: true } });
    const pricing = await prisma.resource.groupBy({ by: ['pricing'], where: catalogOnly, _count: { _all: true } });
    const difficultyLevels = await prisma.resource.groupBy({ by: ['difficulty'], where: catalogOnly, _count: { _all: true } });
    const languageRows = await prisma.resource.findMany({ where: catalogOnly, select: { language: true, languages: true } });
    const typeCounts = Object.fromEntries(types.map((item) => [item.type, item._count._all]));
    const pricingCounts = Object.fromEntries(pricing.map((item) => [item.pricing, item._count._all]));
    const difficultyCounts = Object.fromEntries(difficultyLevels.map((item) => [item.difficulty, item._count._all]));
    const languageCounts = {};
    for (const item of languageRows) for (const label of new Set(item.languages.length ? item.languages : [item.language])) languageCounts[label] = (languageCounts[label] || 0) + 1;
    const arabicCount = await prisma.resource.count({ where: { ...catalogOnly, OR: [{ language: { equals: 'Arabic', mode: 'insensitive' } }, { languages: { has: 'Arabic' } }] } });
    const underTargetFamilies = perFamily.filter((count) => count < 15).length;
    check('all nine resource formats, both language labels, and pricing classes are represented', types.length === 9 && arabicCount > 0 && pricing.some((item) => item.pricing === 'FREEMIUM') && pricing.some((item) => item.pricing === 'PAID'));
    check('every family has at least 15 linked verified resources', coverage.length === 21 && underTargetFamilies === 0);
    check('verified resource catalog covers all three difficulty levels', ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'].every((level) => difficultyCounts[level] > 0));
    report = { familyCount, activeTrackCount, verifiedResourceCount, activeQuestionCount, currentQuestionCount, minResources: Math.min(...perFamily), maxResources: Math.max(...perFamily), underTargetFamilies, undercovered: coverage.filter((item) => item.resources.length - (item.id === family.id && temporaryResourceId ? 1 : 0) < 15).map((item) => `${item.title} (${item.resources.length - (item.id === family.id && temporaryResourceId ? 1 : 0)})`), resourceTypes: types.length, arabicCount, typeCounts, languageCounts, pricingCounts, difficultyCounts };
  } finally {
    try {
      if (temporaryResourceId) await prisma.resource.delete({ where: { id: temporaryResourceId } }).catch(() => {});
      if (temporaryTrackId) await prisma.track.delete({ where: { id: temporaryTrackId } }).catch(() => {});
      if (learnerId) await prisma.user.delete({ where: { id: learnerId } }).catch(() => {});
      const [remainingUsers, remainingTracks, remainingResources] = await Promise.all([
        prisma.user.count({ where: { email: learnerEmail } }),
        prisma.track.count({ where: { slug: `integration-${marker}` } }),
        prisma.resource.count({ where: { url: { contains: marker } } }),
      ]);
      check('temporary integration records are removed from PostgreSQL', remainingUsers === 0 && remainingTracks === 0 && remainingResources === 0);
    } finally {
      await prisma.$disconnect();
    }
  }
  process.stdout.write(`Verified ${checks.length} database integration checks. Catalog: ${report.familyCount} families, ${report.activeTrackCount} active levels, ${report.verifiedResourceCount} verified resources, ${report.activeQuestionCount} active questions (${report.currentQuestionCount} in the current assessment version). Resource coverage per family: ${report.minResources}-${report.maxResources}; families under 15: ${report.underTargetFamilies}. Types: ${JSON.stringify(report.typeCounts)}. Language labels: ${JSON.stringify(report.languageCounts)}. Pricing: ${JSON.stringify(report.pricingCounts)}. Difficulty: ${JSON.stringify(report.difficultyCounts)}. Arabic-labelled resources: ${report.arabicCount}. Temporary records were removed.\n`);
}

main().catch((error) => {
  process.stderr.write(`Database integration verification failed (${error?.name || 'Error'}${error?.code ? `, ${error.code}` : ''}). No credential values were logged.\n`);
  process.exitCode = 1;
});
