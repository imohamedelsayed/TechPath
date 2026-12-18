const { recommendTracks } = require('../recommendation.service');

describe('recommendTracks', () => {
  const tracks = [
    { id: 'front', title: 'Frontend', difficulty: 'BEGINNER', skills: [{ skillId: 'js', skill: { id: 'js', name: 'JavaScript', slug: 'javascript' } }] },
    { id: 'data', title: 'Data', difficulty: 'ADVANCED', skills: [{ skillId: 'py', skill: { id: 'py', name: 'Python', slug: 'python' } }] },
  ];
  it('ranks tracks from interests, experience, goal and skill gaps with reasons', () => {
    const [first] = recommendTracks(tracks, { interests: ['javascript'], experienceLevel: 'BEGINNER', goalNote: '' }, []);
    expect(first.id).toBe('front');
    expect(first.score).toBeGreaterThan(0);
    expect(first.reasons.join(' ')).toMatch(/JavaScript|beginner|skills/i);
  });
  it('is deterministic and stays at beginner when profile evidence is sparse', () => {
    expect(recommendTracks(tracks, {}, [])).toEqual(recommendTracks(tracks, {}, []));
    expect(recommendTracks(tracks, {}, []).map((track) => track.id)).toEqual(['front']);
  });
  it('filters advanced tracks until an assessed advanced placement exists', () => {
    expect(recommendTracks(tracks, { experienceLevel: 'BEGINNER' }, []).map((track) => track.id)).toEqual(['front']);
    expect(recommendTracks(tracks, { experienceLevel: 'BEGINNER', selectedTrackIds: ['data'] }, []).map((track) => track.id)).not.toContain('data');
  });
  it('includes score weights, component scores, starting point and named skill gaps', () => {
    const [track] = recommendTracks(tracks, { interests: ['javascript'] }, []);
    expect(track.scoreBreakdown).toMatchObject({ interest: { weight: 25 }, assessment: { weight: 30 }, prerequisites: { weight: 20 }, preferences: { weight: 15 }, time: { weight: 10 } });
    expect(track.startingPoint).toBe('JavaScript');
    expect(track.gaps).toContain('JavaScript');
  });

  it('does not recommend an assessed advanced track before its prerequisite families are demonstrated', () => {
    const advancedTrack = {
      id: 'advanced-web', familyId: 'web', title: 'Advanced Web', difficulty: 'ADVANCED',
      family: { prerequisites: [{ prerequisiteId: 'programming', prerequisite: { title: 'Programming' } }] },
      skills: [{ skillId: 'js', skill: { name: 'JavaScript', slug: 'javascript' } }],
    };
    const webAssessment = { familyId: 'web', status: 'COMPLETED', resultLevel: 'ADVANCED', evidenceStatus: 'ASSESSED', completedAt: '2026-01-01' };
    expect(recommendTracks([advancedTrack], {}, [], [webAssessment])).toEqual([]);
    const prerequisiteAssessment = { familyId: 'programming', status: 'COMPLETED', resultLevel: 'INTERMEDIATE', evidenceStatus: 'ASSESSED', completedAt: '2026-01-02' };
    expect(recommendTracks([advancedTrack], {}, [], [webAssessment, prerequisiteAssessment]).map((track) => track.id)).toEqual(['advanced-web']);
  });

  it('only recommends non-beginner prerequisite tracks after prerequisite evidence exists', () => {
    const intermediateTrack = {
      id: 'data-analysis-intermediate', familyId: 'data-analysis', title: 'Data Analysis Intermediate', difficulty: 'INTERMEDIATE',
      family: { prerequisites: [{ prerequisiteId: 'statistics', prerequisite: { title: 'Statistics' } }] },
      skills: [{ skillId: 'sql', skill: { name: 'SQL', slug: 'sql' } }],
    };
    expect(recommendTracks([intermediateTrack], { experienceLevel: 'INTERMEDIATE' }, [], [])).toEqual([]);
    const statisticsAssessment = { familyId: 'statistics', status: 'COMPLETED', resultLevel: 'INTERMEDIATE', evidenceStatus: 'ASSESSED', completedAt: '2026-01-01' };
    expect(recommendTracks([intermediateTrack], { experienceLevel: 'INTERMEDIATE' }, [], [statisticsAssessment]).map((track) => track.id)).toEqual(['data-analysis-intermediate']);
  });

  it('gives selected learning areas full interest score and explains why', () => {
    const [selected] = recommendTracks(tracks, { selectedTrackIds: ['front'] }, []);
    expect(selected.id).toBe('front');
    expect(selected.scoreBreakdown.interest.score).toBe(100);
    expect(selected.reasons).toContain('You selected this learning area.');
  });

  it('does not send assessed intermediate learners back to beginner in the same family', () => {
    const sameFamily = [
      { id: 'web-beginner', familyId: 'web', title: 'Web Beginner', difficulty: 'BEGINNER', family: { prerequisites: [] }, skills: [{ skillId: 'js', skill: { name: 'JavaScript', slug: 'javascript' } }] },
      { id: 'web-intermediate', familyId: 'web', title: 'Web Intermediate', difficulty: 'INTERMEDIATE', family: { prerequisites: [] }, skills: [{ skillId: 'js', skill: { name: 'JavaScript', slug: 'javascript' } }] },
    ];
    const assessment = { familyId: 'web', status: 'COMPLETED', resultLevel: 'INTERMEDIATE', evidenceStatus: 'ASSESSED', completedAt: '2026-01-01' };
    expect(recommendTracks(sameFamily, {}, [], [assessment]).map((track) => track.id)).toEqual(['web-intermediate']);
  });

  it('uses measured existing skills to avoid unnecessary beginner paths', () => {
    const sameFamily = [
      { id: 'web-beginner', familyId: 'web', title: 'Web Beginner', difficulty: 'BEGINNER', family: { prerequisites: [] }, skills: ['js', 'html', 'css'].map((skillId) => ({ skillId, skill: { name: skillId, slug: skillId } })) },
      { id: 'web-intermediate', familyId: 'web', title: 'Web Intermediate', difficulty: 'INTERMEDIATE', family: { prerequisites: [] }, skills: ['js', 'html', 'css'].map((skillId) => ({ skillId, skill: { name: skillId, slug: skillId } })) },
    ];
    const measured = ['js', 'html', 'css'].map((skillId) => ({ skillId, level: 80, selfReported: false }));
    expect(recommendTracks(sameFamily, {}, measured).map((track) => track.id)).toEqual(['web-intermediate']);
  });

  it('does not treat unrelated standalone tracks without a familyId as selected', () => {
    const standalone = [
      { id: 'custom-1', familyId: null, title: 'Custom One', difficulty: 'BEGINNER', skills: [] },
      { id: 'custom-2', familyId: null, title: 'Custom Two', difficulty: 'BEGINNER', skills: [] },
    ];
    const results = recommendTracks(standalone, { tracks: [{ trackId: 'custom-1', track: { id: 'custom-1', familyId: null } }] }, []);
    const custom1 = results.find((item) => item.id === 'custom-1');
    const custom2 = results.find((item) => item.id === 'custom-2');
    expect(custom1.reasons).toContain('You selected this learning area.');
    expect(custom2.reasons).not.toContain('You selected this learning area.');
  });
});
