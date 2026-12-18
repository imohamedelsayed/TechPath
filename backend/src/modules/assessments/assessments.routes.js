const express = require('express');
const { z } = require('zod');
const { createAuth } = require('../../shared/middleware/auth');
const { AppError } = require('../../shared/errors/AppError');
const { classifyAssessment, nextDifficulty } = require('./assessment.service');

function publicQuestion(question) {
  if (!question) return null;
  return {
    id: question.id,
    prompt: question.prompt,
    difficulty: question.difficulty,
    skill: question.skill ? { id: question.skill.id, name: question.skill.name } : null,
    options: question.options.map(({ id, text }) => ({ id, text })),
  };
}

async function findNextQuestion(prisma, attempt, answers) {
  const difficulty = nextDifficulty(answers);
  if (!difficulty) return null;
  const askedIds = answers.map((answer) => answer.questionId);
  const candidates = await prisma.assessmentQuestion.findMany({
    where: { familyId: attempt.familyId, version: attempt.version, active: true, ...(askedIds.length ? { id: { notIn: askedIds } } : {}) },
    include: { options: true, skill: true },
  });
  return candidates.sort((a, b) => {
    const distanceA = Math.abs(['BEGINNER', 'INTERMEDIATE', 'ADVANCED'].indexOf(a.difficulty) - ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'].indexOf(difficulty));
    const distanceB = Math.abs(['BEGINNER', 'INTERMEDIATE', 'ADVANCED'].indexOf(b.difficulty) - ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'].indexOf(difficulty));
    return distanceA - distanceB || a.id.localeCompare(b.id);
  })[0] || null;
}

function toClassifiable(answers) {
  return answers.map((answer) => ({
    questionId: answer.questionId,
    difficulty: answer.question.difficulty,
    skillId: answer.question.skillId,
    skillName: answer.question.skill?.name,
    isCorrect: answer.isCorrect,
  }));
}

function createAssessmentsRouter({ prisma }) {
  const router = express.Router();
  const { authenticate } = createAuth({ prisma });
  router.use(authenticate);

  router.get('/families', async (req, res, next) => {
    try {
      const families = await prisma.trackFamily.findMany({
        include: {
          tracks: { where: { active: true }, select: { id: true, slug: true, title: true, difficulty: true, estimatedWeeks: true } },
          resources: { where: { resource: { verificationStatus: { in: ['VERIFIED_FREE', 'VERIFIED'] } } }, select: { resource: { select: { id: true, language: true, type: true, pricing: true } } } },
        },
        orderBy: [{ category: 'asc' }, { title: 'asc' }],
      });
      res.json({ families: families.map((family) => ({ ...family, resourceCount: family.resources.length })) });
    } catch (error) { next(error); }
  });

  router.get('/history', async (req, res, next) => {
    try {
      const attempts = await prisma.assessmentAttempt.findMany({
        where: { userId: req.user.sub },
        include: { family: { select: { slug: true, title: true } }, answers: { include: { question: { include: { skill: true } } } } },
        orderBy: { startedAt: 'desc' },
        take: 50,
      });
      res.json({ attempts: attempts.map((attempt) => ({ ...attempt, weakSkills: attempt.weakSkills })) });
    } catch (error) { next(error); }
  });

  router.post('/:familySlug/start', async (req, res, next) => {
    try {
      const family = await prisma.trackFamily.findUnique({ where: { slug: req.params.familySlug }, select: { id: true, title: true } });
      if (!family) throw new AppError('Learning area not found.', { statusCode: 404, code: 'TRACK_FAMILY_NOT_FOUND' });
      const latestQuestion = await prisma.assessmentQuestion.findFirst({ where: { familyId: family.id, active: true }, orderBy: { version: 'desc' }, select: { version: true } });
      if (!latestQuestion) throw new AppError('This learning area does not have an assessment yet.', { statusCode: 409, code: 'ASSESSMENT_UNAVAILABLE' });
      const probe = { familyId: family.id, version: latestQuestion.version };
      const firstQuestion = await findNextQuestion(prisma, probe, []);
      if (!firstQuestion) throw new AppError('This learning area does not have active assessment questions.', { statusCode: 409, code: 'ASSESSMENT_UNAVAILABLE' });
      // Starting a fresh placement attempt ends any earlier unfinished attempt for the same
      // learning area so history does not accumulate stale IN_PROGRESS rows.
      await prisma.assessmentAttempt.updateMany({
        where: { userId: req.user.sub, familyId: family.id, status: 'IN_PROGRESS' },
        data: { status: 'ABANDONED' },
      });
      const attempt = await prisma.assessmentAttempt.create({ data: { userId: req.user.sub, familyId: family.id, version: latestQuestion.version } });
      res.status(201).json({ attempt: { id: attempt.id, status: attempt.status, family }, question: publicQuestion(firstQuestion) });
    } catch (error) { next(error); }
  });

  router.get('/attempts/:id', async (req, res, next) => {
    try {
      const attempt = await prisma.assessmentAttempt.findFirst({
        where: { id: req.params.id, userId: req.user.sub },
        include: { family: { select: { slug: true, title: true } }, answers: { include: { question: { include: { skill: true } } }, orderBy: { createdAt: 'asc' } } },
      });
      if (!attempt) throw new AppError('Assessment attempt not found.', { statusCode: 404, code: 'ASSESSMENT_NOT_FOUND' });
      const question = attempt.status === 'IN_PROGRESS' ? await findNextQuestion(prisma, attempt, toClassifiable(attempt.answers)) : null;
      res.json({ attempt, question: publicQuestion(question) });
    } catch (error) { next(error); }
  });

  router.post('/attempts/:id/answer', async (req, res, next) => {
    try {
      const { questionId, optionId } = z.object({ questionId: z.string().min(1), optionId: z.string().min(1) }).parse(req.body);
      const attempt = await prisma.assessmentAttempt.findFirst({
        where: { id: req.params.id, userId: req.user.sub, status: 'IN_PROGRESS' },
        include: { answers: { include: { question: { include: { skill: true } } }, orderBy: { createdAt: 'asc' } } },
      });
      if (!attempt) throw new AppError('An active assessment attempt was not found.', { statusCode: 404, code: 'ASSESSMENT_NOT_FOUND' });
      const currentQuestion = await findNextQuestion(prisma, attempt, toClassifiable(attempt.answers));
      if (!currentQuestion || currentQuestion.id !== questionId) throw new AppError('Answer the current assessment question before continuing.', { statusCode: 409, code: 'QUESTION_OUT_OF_SEQUENCE' });
      const option = currentQuestion.options.find((item) => item.id === optionId);
      if (!option) throw new AppError('Choose one of the available answers.', { statusCode: 400, code: 'INVALID_ANSWER' });
      const answer = await prisma.assessmentAnswer.create({ data: { attemptId: attempt.id, questionId, optionId, isCorrect: option.isCorrect } });
      const answerRows = toClassifiable([...attempt.answers, { ...answer, question: currentQuestion }]);
      const nextQuestion = await findNextQuestion(prisma, attempt, answerRows);
      if (nextQuestion) {
        const updated = await prisma.assessmentAttempt.update({ where: { id: attempt.id }, data: { answerCount: answerRows.length } });
        return res.json({ attempt: updated, question: publicQuestion(nextQuestion), finished: false, answer: { isCorrect: option.isCorrect } });
      }

      const result = classifyAssessment(answerRows);
      const completedAt = new Date();
      const updated = await prisma.$transaction(async (tx) => {
        const saved = await tx.assessmentAttempt.update({
          where: { id: attempt.id },
          data: { status: 'COMPLETED', completedAt, ...result },
          include: { family: { select: { slug: true, title: true } } },
        });
        const skillAnswers = new Map();
        for (const item of answerRows) if (item.skillId) {
          const current = skillAnswers.get(item.skillId) || { correct: 0, count: 0 };
          current.count += 1;
          if (item.isCorrect) current.correct += 1;
          skillAnswers.set(item.skillId, current);
        }
        for (const [skillId, summary] of skillAnswers.entries()) {
          const level = Math.round(summary.correct / summary.count * 100);
          await tx.userSkill.upsert({
            where: { userId_skillId: { userId: req.user.sub, skillId } },
            create: { userId: req.user.sub, skillId, level, selfReported: false },
            update: { level, selfReported: false },
          });
        }
        return saved;
      });
      res.json({ attempt: updated, question: null, finished: true, answer: { isCorrect: option.isCorrect }, result });
    } catch (error) { next(error); }
  });

  return router;
}

module.exports = { createAssessmentsRouter, publicQuestion };
