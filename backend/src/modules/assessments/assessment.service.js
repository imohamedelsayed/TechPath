const difficultyOrder = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'];
const QUESTIONS_PER_LEVEL = 3;
const CORRECT_ANSWERS_FOR_MASTERY = 2;

function classifyAssessment(answers) {
  const byDifficulty = Object.fromEntries(difficultyOrder.map((level) => [level, { answered: 0, correct: 0, accuracy: 0 }]));
  const skills = new Map();
  for (const answer of answers) {
    const level = answer.difficulty;
    if (!byDifficulty[level]) continue;
    byDifficulty[level].answered += 1;
    if (answer.isCorrect) byDifficulty[level].correct += 1;
    if (answer.skillId) {
      const skill = skills.get(answer.skillId) || { name: answer.skillName || answer.skillId, answered: 0, correct: 0 };
      skill.answered += 1;
      if (answer.isCorrect) skill.correct += 1;
      skills.set(answer.skillId, skill);
    }
  }
  for (const score of Object.values(byDifficulty)) score.accuracy = score.answered ? Math.round(score.correct / score.answered * 100) : 0;

  const answerCount = answers.length;
  const score = answerCount ? Math.round(answers.filter((answer) => answer.isCorrect).length / answerCount * 100) : 0;
  if (answerCount < 2) return { resultLevel: null, evidenceStatus: 'INSUFFICIENT_EVIDENCE', score, answerCount, levelScores: byDifficulty, weakSkills: [...skills.values()].filter((item) => item.correct < item.answered).map((item) => item.name) };

  const mastered = (level) => byDifficulty[level].answered >= QUESTIONS_PER_LEVEL && byDifficulty[level].correct >= CORRECT_ANSWERS_FOR_MASTERY;
  let resultLevel = 'BEGINNER';
  if (mastered('BEGINNER') && mastered('INTERMEDIATE')) resultLevel = 'INTERMEDIATE';
  if (resultLevel === 'INTERMEDIATE' && mastered('ADVANCED')) resultLevel = 'ADVANCED';
  const observedLevelsCovered = difficultyOrder.every((level) => byDifficulty[level].answered === 0 || byDifficulty[level].answered >= QUESTIONS_PER_LEVEL);
  const requiredLevelsCovered = difficultyOrder.slice(0, difficultyOrder.indexOf(resultLevel) + 1).every((level) => byDifficulty[level].answered >= QUESTIONS_PER_LEVEL);
  const evidenceStatus = observedLevelsCovered && requiredLevelsCovered ? 'ASSESSED' : 'PROVISIONAL';
  return {
    resultLevel,
    evidenceStatus,
    score,
    answerCount,
    levelScores: byDifficulty,
    weakSkills: [...skills.values()].filter((item) => item.correct < item.answered).map((item) => item.name),
  };
}

function nextDifficulty(answers) {
  if (!answers.length) return 'BEGINNER';
  const scores = Object.fromEntries(difficultyOrder.map((level) => [level, { answered: 0, correct: 0 }]));
  for (const answer of answers) {
    if (!scores[answer.difficulty]) continue;
    scores[answer.difficulty].answered += 1;
    if (answer.isCorrect) scores[answer.difficulty].correct += 1;
  }
  const mastered = (level) => scores[level].answered >= QUESTIONS_PER_LEVEL && scores[level].correct >= CORRECT_ANSWERS_FOR_MASTERY;
  if (scores.BEGINNER.answered < QUESTIONS_PER_LEVEL) return 'BEGINNER';
  if (!mastered('BEGINNER')) return null;
  if (scores.INTERMEDIATE.answered < QUESTIONS_PER_LEVEL) return 'INTERMEDIATE';
  if (!mastered('INTERMEDIATE')) return null;
  if (scores.ADVANCED.answered < QUESTIONS_PER_LEVEL) return 'ADVANCED';
  return null;
}

module.exports = { classifyAssessment, nextDifficulty, difficultyOrder };
