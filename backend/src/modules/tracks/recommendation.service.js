const defaultWeights = { interest: 25, assessment: 30, prerequisites: 20, preferences: 15, time: 10 };
const difficultyOrder = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'];

function parseWeights(value = process.env.RECOMMENDATION_WEIGHTS) {
  if (!value) return defaultWeights;
  try {
    const parsed = JSON.parse(value);
    const weights = Object.fromEntries(Object.keys(defaultWeights).map((key) => [key, Number(parsed[key])]));
    if (Object.values(weights).some((weight) => !Number.isFinite(weight) || weight < 0) || Math.abs(Object.values(weights).reduce((a, b) => a + b, 0) - 100) > 0.001) return defaultWeights;
    return weights;
  } catch {
    return defaultWeights;
  }
}

function normalize(value) {
  return String(value || '').trim().toLowerCase();
}

function assessmentFor(track, assessments) {
  if (!track.familyId) return null;
  return assessments.filter((attempt) => attempt.familyId === track.familyId && attempt.status === 'COMPLETED')
    .sort((a, b) => new Date(b.completedAt || b.startedAt) - new Date(a.completedAt || a.startedAt))[0] || null;
}

function readinessLevel(track, profile, userSkills, attempt) {
  if (attempt?.resultLevel && attempt.evidenceStatus !== 'INSUFFICIENT_EVIDENCE') return attempt.resultLevel;
  const trackSkillIds = new Set((track.skills || []).map((item) => item.skillId));
  const ratings = userSkills.filter((item) => trackSkillIds.has(item.skillId));
  if (ratings.length >= 3) {
    const avg = ratings.reduce((sum, item) => sum + item.level, 0) / ratings.length;
    return avg >= 75 ? 'INTERMEDIATE' : 'BEGINNER';
  }
  // Self-reported experience can support an intermediate recommendation, but never unlocks advanced tracks.
  return profile.experienceLevel === 'INTERMEDIATE' ? 'INTERMEDIATE' : 'BEGINNER';
}

function demonstratedLevel(track, userSkills, attempt) {
  if (attempt?.evidenceStatus === 'ASSESSED' && attempt.resultLevel) return attempt.resultLevel;
  const trackSkillIds = new Set((track.skills || []).map((item) => item.skillId));
  const measured = userSkills.filter((item) => trackSkillIds.has(item.skillId) && !item.selfReported);
  if (measured.length >= 3 && measured.reduce((sum, item) => sum + item.level, 0) / measured.length >= 75) return 'INTERMEDIATE';
  return null;
}

function scoreTrack(track, context, weights) {
  const { profile, userSkills, assessments } = context;
  const family = track.family || {};
  const attempt = assessmentFor(track, assessments);
  const allowedLevel = readinessLevel(track, profile, userSkills, attempt);
  const evidenceLevel = demonstratedLevel(track, userSkills, attempt);
  const prerequisiteFamilies = family.prerequisites || [];
  const completedFamilyIds = new Set(assessments.filter((item) => item.status === 'COMPLETED' && item.resultLevel && item.evidenceStatus === 'ASSESSED').map((item) => item.familyId));
  const missingPrerequisites = track.difficulty === 'BEGINNER' ? [] : prerequisiteFamilies.filter((item) => !completedFamilyIds.has(item.prerequisiteId));
  if (track.difficulty === 'ADVANCED' && (attempt?.resultLevel !== 'ADVANCED' || attempt.evidenceStatus !== 'ASSESSED')) return null;
  // Prerequisite family evidence is required to create any non-beginner roadmap, so it
  // also gates which tracks can be recommended as ready to start.
  if (track.difficulty !== 'BEGINNER' && missingPrerequisites.length) return null;
  if (track.difficulty === 'INTERMEDIATE' && allowedLevel === 'BEGINNER') return null;
  if (difficultyOrder.indexOf(track.difficulty) > difficultyOrder.indexOf(allowedLevel)) return null;
  if (evidenceLevel && difficultyOrder.indexOf(track.difficulty) < difficultyOrder.indexOf(evidenceLevel)) return null;

  const interestTerms = new Set([...(profile.interests || []), ...(profile.goalNote || '').split(/[^\p{L}\p{N}]+/u), ...(profile.careerGoal || '').split(/[^\p{L}\p{N}]+/u)].map(normalize).filter((term) => term.length > 2));
  const selected = (profile.tracks || []).some((item) => item.trackId === track.id || (track.familyId && item.track?.familyId === track.familyId))
    || (profile.selectedTrackIds || []).includes(track.id);
  const matchedSkills = (track.skills || []).filter(({ skill }) => interestTerms.has(normalize(skill.name)) || interestTerms.has(normalize(skill.slug)) || [...interestTerms].some((term) => normalize(skill.name).includes(term)));
  const interestScore = selected ? 100 : interestTerms.size ? Math.round(matchedSkills.length / Math.max(1, (track.skills || []).length) * 100) : 45;

  const ratedSkillMap = new Map(userSkills.map((item) => [item.skillId, item.level]));
  const missingSkills = (track.skills || []).filter(({ skillId, targetLevel = 60 }) => (ratedSkillMap.get(skillId) || 0) < targetLevel);
  const assessmentScore = attempt
    ? attempt.evidenceStatus === 'ASSESSED' && attempt.resultLevel === track.difficulty ? 100
      : attempt.resultLevel && difficultyOrder.indexOf(attempt.resultLevel) > difficultyOrder.indexOf(track.difficulty) ? 90
        : attempt.resultLevel === track.difficulty ? 78 : 35
    : Math.round(55 + (userSkills.filter((item) => item.level >= 60 && (track.skills || []).some((skill) => skill.skillId === item.skillId)).length / Math.max(1, (track.skills || []).length)) * 25);

  const prerequisitesScore = prerequisiteFamilies.length === 0 ? 100 : Math.round((prerequisiteFamilies.length - missingPrerequisites.length) / prerequisiteFamilies.length * 100);

  const languages = new Set((family.resources || []).filter((item) => ['VERIFIED_FREE', 'VERIFIED'].includes(item.resource.verificationStatus)).flatMap((item) => item.resource.languages?.length ? item.resource.languages : [item.resource.language]).map(normalize));
  const requestedLanguage = normalize(profile.preferredLanguage || 'English');
  const languageFit = languages.has(requestedLanguage) ? 100 : languages.has('english') ? 65 : 45;
  const typePreferences = profile.preferredResourceTypes || [];
  const availableTypes = new Set((family.resources || []).map((item) => item.resource.type));
  const typeFit = typePreferences.length ? Math.round(typePreferences.filter((type) => availableTypes.has(type)).length / typePreferences.length * 100) : 70;
  const pricingPreferences = profile.preferredPricing || [];
  const availablePricing = new Set((family.resources || []).map((item) => item.resource.pricing));
  const pricingFit = pricingPreferences.length ? Math.round(pricingPreferences.filter((type) => availablePricing.has(type)).length / pricingPreferences.length * 100) : 70;
  const preferencesScore = Math.round(languageFit * 0.6 + typeFit * 0.2 + pricingFit * 0.2);

  const weeklyHours = Math.max(1, Number(profile.weeklyHours || 5));
  const timeScore = Math.round(Math.min(100, weeklyHours / 5 * 75 + 25));
  const components = {
    interest: { weight: weights.interest, score: interestScore },
    assessment: { weight: weights.assessment, score: assessmentScore },
    prerequisites: { weight: weights.prerequisites, score: prerequisitesScore },
    preferences: { weight: weights.preferences, score: preferencesScore },
    time: { weight: weights.time, score: timeScore },
  };
  for (const part of Object.values(components)) part.contribution = Math.round(part.weight * part.score) / 100;
  const score = Math.round(Object.values(components).reduce((sum, part) => sum + part.contribution, 0) * 10) / 10;
  const prerequisiteNames = missingPrerequisites.map((item) => item.prerequisite.title);
  const gaps = [
    ...missingSkills.slice(0, 5).map(({ skill }) => skill.name),
    ...prerequisiteNames.map((name) => `Prerequisite: ${name}`),
  ];
  const reasons = [];
  if (selected) reasons.push('You selected this learning area.');
  else if (matchedSkills.length) reasons.push(`Matches your interests in ${matchedSkills.slice(0, 3).map(({ skill }) => skill.name).join(', ')}.`);
  if (attempt) reasons.push(`${attempt.evidenceStatus === 'ASSESSED' ? 'Assessment' : 'Provisional assessment'} places your current level at ${String(attempt.resultLevel || 'beginner').toLowerCase()}.`);
  else reasons.push(`Starts at ${String(track.difficulty).toLowerCase()} based on the available evidence; take the assessment for a more precise placement.`);
  if (missingPrerequisites.length) reasons.push(`Build prerequisite knowledge in ${prerequisiteNames.join(', ')} first.`);
  if (missingSkills.length) reasons.push(`${missingSkills.length} skill areas are new or still developing.`);
  reasons.push(`Uses ${requestedLanguage} resources when available and fits your ${weeklyHours} weekly study hour${weeklyHours === 1 ? '' : 's'}.`);
  const firstStage = (track.stages || []).sort((a, b) => a.order - b.order)[0];
  return {
    ...track,
    score,
    scoreBreakdown: components,
    reasons,
    gaps,
    missingSkills: missingSkills.map(({ skill }) => skill.name),
    startingPoint: firstStage?.title || track.skills?.[0]?.skill?.name || 'Track introduction',
    readiness: { level: attempt?.resultLevel || allowedLevel, evidence: attempt?.evidenceStatus || 'PROVISIONAL' },
    assessmentAttemptId: attempt?.id || null,
  };
}

function recommendTracks(tracks, profile = {}, userSkills = [], assessments = [], weights = parseWeights()) {
  const context = { profile, userSkills, assessments };
  return tracks.filter((track) => track.active !== false)
    .map((track) => scoreTrack(track, context, weights))
    .filter(Boolean)
    .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));
}

module.exports = { defaultWeights, parseWeights, recommendTracks };
