const { classifyAssessment, nextDifficulty } = require('../assessment.service');

const answers = (...items) => items.map(([difficulty, isCorrect, skillId]) => ({ difficulty, isCorrect, skillId, skillName: skillId }));
const band = (difficulty, scores, prefix = difficulty) => scores.map((correct, index) => [difficulty, correct, `${prefix}-${index}`]);
const mostlyCorrect = (...difficulties) => difficulties.flatMap((difficulty) => band(difficulty, [true, true, false]));

describe('adaptive assessment placement', () => {
  it('keeps attempts with fewer than two responses insufficient', () => {
    expect(classifyAssessment([])).toMatchObject({ resultLevel: null, evidenceStatus: 'INSUFFICIENT_EVIDENCE' });
    expect(classifyAssessment(answers(['BEGINNER', true]))).toMatchObject({ resultLevel: null, evidenceStatus: 'INSUFFICIENT_EVIDENCE' });
  });

  it('keeps partial evidence provisional', () => {
    expect(classifyAssessment(answers(['BEGINNER', true], ['BEGINNER', true]))).toMatchObject({ resultLevel: 'BEGINNER', evidenceStatus: 'PROVISIONAL' });
    expect(classifyAssessment(answers(...band('BEGINNER', [true, true, true]), ['INTERMEDIATE', true]))).toMatchObject({ resultLevel: 'BEGINNER', evidenceStatus: 'PROVISIONAL' });
  });

  it('allows one wrong answer in each band without blocking advanced placement', () => {
    const result = classifyAssessment(answers(...mostlyCorrect('BEGINNER', 'INTERMEDIATE', 'ADVANCED')));
    expect(result).toMatchObject({ resultLevel: 'ADVANCED', evidenceStatus: 'ASSESSED', answerCount: 9 });
    expect(result.levelScores.BEGINNER).toMatchObject({ answered: 3, correct: 2, accuracy: 67 });
    expect(result.levelScores.INTERMEDIATE).toMatchObject({ answered: 3, correct: 2, accuracy: 67 });
    expect(result.levelScores.ADVANCED).toMatchObject({ answered: 3, correct: 2, accuracy: 67 });
  });

  it('keeps a learner at beginner when fewer than two foundational answers are correct', () => {
    const beginner = band('BEGINNER', [true, false, false]);
    expect(nextDifficulty(answers(...beginner))).toBeNull();
    expect(classifyAssessment(answers(...beginner))).toMatchObject({ resultLevel: 'BEGINNER', evidenceStatus: 'ASSESSED' });
  });

  it('does not promote to intermediate when fewer than two of three intermediate answers are correct', () => {
    const result = classifyAssessment(answers(...mostlyCorrect('BEGINNER').concat(band('INTERMEDIATE', [true, false, false]))));
    expect(result).toMatchObject({ resultLevel: 'BEGINNER', evidenceStatus: 'ASSESSED' });
    expect(result.levelScores.INTERMEDIATE).toMatchObject({ answered: 3, correct: 1, accuracy: 33 });
  });

  it('assesses an intermediate placement when advanced questions show a remaining gap', () => {
    const result = classifyAssessment(answers(...mostlyCorrect('BEGINNER', 'INTERMEDIATE'), ...band('ADVANCED', [true, false, false])));
    expect(result).toMatchObject({ resultLevel: 'INTERMEDIATE', evidenceStatus: 'ASSESSED', answerCount: 9 });
  });

  it('reports provisional placement when an observed difficulty band is incomplete', () => {
    const result = classifyAssessment(answers(...band('BEGINNER', [true, true, true]), ...band('INTERMEDIATE', [true, true, true]), ['ADVANCED', true]));
    expect(result).toMatchObject({ resultLevel: 'INTERMEDIATE', evidenceStatus: 'PROVISIONAL' });
  });

  it('tracks weak topics and requests three questions at each adaptive step', () => {
    const mixedBeginner = answers(['BEGINNER', true, 'HTML'], ['BEGINNER', false, 'CSS']);
    expect(classifyAssessment(mixedBeginner).weakSkills).toContain('CSS');
    expect(nextDifficulty([{ difficulty: 'BEGINNER', isCorrect: true }])).toBe('BEGINNER');
    expect(nextDifficulty(answers(['BEGINNER', true], ['BEGINNER', true]))).toBe('BEGINNER');
    expect(nextDifficulty(answers(...band('BEGINNER', [true, true, false])))).toBe('INTERMEDIATE');
    expect(nextDifficulty(answers(...band('BEGINNER', [true, true, false]), ...band('INTERMEDIATE', [true, true])))).toBe('INTERMEDIATE');
    expect(nextDifficulty(answers(...mostlyCorrect('BEGINNER', 'INTERMEDIATE')))).toBe('ADVANCED');
    expect(nextDifficulty(answers(...mostlyCorrect('BEGINNER', 'INTERMEDIATE', 'ADVANCED')))).toBeNull();
  });
});
