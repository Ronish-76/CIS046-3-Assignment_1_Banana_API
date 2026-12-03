/**
 * Automated Unit & Integration Test Suite
 * Runner: Node.js Built-in Test Runner (`node --test`)
 *
 * Covers the four core CIS046-3 themes in code:
 *  1. Virtual Identity (Scrypt password hashing, timing-safe check, RBAC middleware)
 *  2. Interoperability (Marc Conrad cache pool, simulated failure fallback, difficulty adapter)
 *  3. Anti-Cheat & Game Engine (Server-side solution hiding, streak multipliers, 999 timeout)
 *  4. Event/Input Validation Middleware (Digit bounds, timeout signal codes, registration rules)
 */

const { describe, it, afterEach } = require('node:test');
const assert = require('node:assert/strict');

const User = require('../src/models/User');
const bananaApiService = require('../src/services/BananaApiService');
const gameEngineService = require('../src/services/GameEngineService');
const { requireAuth, requireRole } = require('../src/middleware/auth.middleware');
const { validateAnswer, validateRegister, validateLogin } = require('../src/middleware/validate.middleware');

function createMockRes() {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    }
  };
  return res;
}

describe('Theme 4: Virtual Identity & RBAC Security', () => {
  it('generates unique 16-byte hex salts and deterministic scrypt password hashes', () => {
    const saltA = User.generateSalt();
    const saltB = User.generateSalt();

    assert.equal(saltA.length, 32);
    assert.notEqual(saltA, saltB);

    const hashA = User.hashPassword('EnterprisePass123!', saltA);
    const hashB = User.hashPassword('EnterprisePass123!', saltB);

    assert.equal(hashA.length, 128);
    assert.notEqual(hashA, hashB);
    assert.equal(User.hashPassword('EnterprisePass123!', saltA), hashA);
  });

  it('verifies passwords safely via User.verifyPassword', () => {
    const salt = User.generateSalt();
    const passwordHash = User.hashPassword('BananaSecret99', salt);
    const user = new User({
      email: 'student@beds.ac.uk',
      displayName: 'TestStudent',
      salt,
      passwordHash
    });

    assert.equal(user.verifyPassword('BananaSecret99'), true);
    assert.equal(user.verifyPassword('WrongPassword'), false);
  });

  it('requireAuth blocks unauthenticated requests with 401 and allows active sessions', () => {
    const unauthRes = createMockRes();
    let nextCalled = false;
    requireAuth({ session: {} }, unauthRes, () => { nextCalled = true; });
    assert.equal(unauthRes.statusCode, 401);
    assert.equal(nextCalled, false);

    const authRes = createMockRes();
    requireAuth({ session: { user: { id: 'u1', role: 'player' } } }, authRes, () => { nextCalled = true; });
    assert.equal(nextCalled, true);
  });

  it('requireRole enforces RBAC privileges (403 for player, passes for admin)', () => {
    const adminGuard = requireRole('admin');

    const playerRes = createMockRes();
    let playerNext = false;
    adminGuard({ session: { user: { id: 'u1', role: 'player' } } }, playerRes, () => { playerNext = true; });
    assert.equal(playerRes.statusCode, 403);
    assert.equal(playerNext, false);

    const adminRes = createMockRes();
    let adminNext = false;
    adminGuard({ session: { user: { id: 'a1', role: 'admin' } } }, adminRes, () => { adminNext = true; });
    assert.equal(adminNext, true);
  });
});

describe('Theme 3: Interoperability & Fault-Tolerant Cascade', () => {
  afterEach(() => {
    bananaApiService.setSimulateFailure(false);
  });

  it('maintains an authentic 20+ puzzle offline cache pool with configured primary & mirror endpoints', () => {
    const status = bananaApiService.getStatus();
    assert.match(status.primaryUrl, /sanfoh\.com/);
    assert.match(status.mirrorUrl, /marcconrad\.com/);
    assert.ok(status.offlinePoolSize >= 20, `Expected >= 20 cached puzzles, found ${status.offlinePoolSize}`);
  });

  it('serves base64 Data URI puzzles from offline cache when forceOffline=true', async () => {
    const puzzle = await bananaApiService.fetchPuzzle(true);
    assert.equal(puzzle.source, 'offline-cache');
    assert.match(puzzle.question, /^data:image\/.+;base64,/);
    assert.ok(Number.isInteger(puzzle.solution) && puzzle.solution >= 0 && puzzle.solution <= 9);
  });

  it('recovers gracefully using offline-fallback when simulated failure is active', async () => {
    bananaApiService.setSimulateFailure(true);
    const puzzle = await bananaApiService.fetchPuzzle(false);
    assert.equal(puzzle.source, 'offline-fallback');
    assert.match(puzzle.question, /^data:image\/.+;base64,/);
  });

  it('configures difficulty rules accurately for easy, medium, and hard tiers', () => {
    const easy = bananaApiService.getDifficultyRules('easy');
    const medium = bananaApiService.getDifficultyRules('medium');
    const hard = bananaApiService.getDifficultyRules('hard');

    assert.equal(easy.timeLimitSeconds, 45);
    assert.equal(easy.streakMultiplierEnabled, false);
    assert.equal(medium.timeLimitSeconds, 20);
    assert.equal(medium.streakMultiplierEnabled, true);
    assert.equal(hard.timeLimitSeconds, 10);
    assert.equal(hard.basePoints, 30);
  });
});

describe('Anti-Cheat Proxy & GameEngineService Rules', () => {
  it('hides puzzle solution from client payload while caching it in server session', async () => {
    const req = { session: {} };
    const clientPayload = await gameEngineService.initPuzzleSession(req, 'medium', true);

    assert.equal('solution' in clientPayload, false);
    assert.ok(req.session.currentPuzzle);
    assert.ok(Number.isInteger(req.session.currentPuzzle.solution));
    assert.equal(clientPayload.difficulty, 'medium');
    assert.equal(clientPayload.timeLimitSeconds, 20);
  });

  it('evaluates correct answers, applies streak bonuses, and handles 999 timeout', async () => {
    const req = { session: {} };

    // First medium win
    await gameEngineService.initPuzzleSession(req, 'medium', true);
    const sol1 = req.session.currentPuzzle.solution;
    const res1 = await gameEngineService.evaluateAnswer(req, sol1, 1500);
    assert.equal(res1.correct, true);
    assert.equal(res1.pointsAwarded, 20);
    assert.equal(res1.sessionStats.streak, 1);

    // Second consecutive medium win -> +5 streak bonus
    await gameEngineService.initPuzzleSession(req, 'medium', true);
    const sol2 = req.session.currentPuzzle.solution;
    const res2 = await gameEngineService.evaluateAnswer(req, sol2, 1800);
    assert.equal(res2.correct, true);
    assert.equal(res2.streakBonus, 5);
    assert.equal(res2.pointsAwarded, 25);
    assert.equal(res2.sessionStats.streak, 2);

    // Timeout signal (999) resets streak and marks timed out
    await gameEngineService.initPuzzleSession(req, 'medium', true);
    const timeoutRes = await gameEngineService.evaluateAnswer(req, 999, 20000);
    assert.equal(timeoutRes.correct, false);
    assert.equal(timeoutRes.isTimedOut, true);
    assert.equal(timeoutRes.sessionStats.streak, 0);
  });

  it('rejects answer submission when no active puzzle exists in session', async () => {
    await assert.rejects(
      () => gameEngineService.evaluateAnswer({ session: {} }, 5, 1000),
      /No active puzzle found/
    );
  });
});

describe('Input Sanitization & Validation Middleware', () => {
  it('validateAnswer accepts single digits (0-9) and timeout codes (999/-1), rejecting invalid inputs', () => {
    const validReq = { body: { answer: '7' } };
    let nextOk = false;
    validateAnswer(validReq, createMockRes(), () => { nextOk = true; });
    assert.equal(nextOk, true);
    assert.equal(validReq.body.numericAnswer, 7);

    const timeoutReq = { body: { answer: -1 } };
    let timeoutNext = false;
    validateAnswer(timeoutReq, createMockRes(), () => { timeoutNext = true; });
    assert.equal(timeoutNext, true);
    assert.equal(timeoutReq.body.numericAnswer, 999);

    const badRes = createMockRes();
    validateAnswer({ body: { answer: '42' } }, badRes, () => {});
    assert.equal(badRes.statusCode, 400);
  });

  it('validateRegister and validateLogin reject malformed payloads and normalize email', () => {
    const badRegRes = createMockRes();
    validateRegister({ body: { email: 'not-an-email', displayName: 'Ab', password: '123' } }, badRegRes, () => {});
    assert.equal(badRegRes.statusCode, 400);

    const goodRegReq = { body: { email: '  Student@Beds.ac.uk ', displayName: '  Alice_01 ', password: 'password123' } };
    let regNext = false;
    validateRegister(goodRegReq, createMockRes(), () => { regNext = true; });
    assert.equal(regNext, true);
    assert.equal(goodRegReq.body.email, 'student@beds.ac.uk');
    assert.equal(goodRegReq.body.displayName, 'Alice_01');

    const badLoginRes = createMockRes();
    validateLogin({ body: { email: '', password: '' } }, badLoginRes, () => {});
    assert.equal(badLoginRes.statusCode, 400);
  });
});
