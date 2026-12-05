const test = require('node:test');
const assert = require('node:assert/strict');
require('./voorspellende-signalen-v1.js');

const analyze = globalThis.TaxiPlannerPredictiveAI.analyzeTaxiPlan;

test('meldt actieve rit zonder chauffeur', () => {
  const result = analyze({ kids: [{ id: 'K1', name: 'Demo', status: 'waiting', timeMin: 420 }] });
  assert.equal(result.summary.high, 1);
  assert.equal(result.alerts[0].code, 'UNASSIGNED');
});

test('signaleert schooldeadline met bestaande reistijd', () => {
  const result = analyze({ kids: [{
    id: 'K2', status: 'waiting', driver: 'Chauffeur 1',
    timeMin: 490, arrivalDeadlineMin: 510, schoolTravelMinutes: 25
  }] });
  assert.ok(result.alerts.some(a => a.code === 'SCHOOL_DEADLINE'));
});

test('markeert krappe schoolmarge', () => {
  const result = analyze({ kids: [{
    id: 'K3', status: 'waiting', driver: 'Chauffeur 1',
    timeMin: 475, arrivalDeadlineMin: 510, schoolTravelMinutes: 25
  }] });
  assert.ok(result.alerts.some(a => a.code === 'TIGHT_SCHOOL_WINDOW'));
});

test('signaleert overschrijding buscapaciteit', () => {
  const kids = Array.from({ length: 9 }, (_, i) => ({
    id: 'K' + i, status: 'waiting', driver: 'Chauffeur 1', timeMin: 360 + i * 5
  }));
  const result = analyze({ kids, maxStops: 8 });
  assert.ok(result.alerts.some(a => a.code === 'CAPACITY'));
});

test('wijzigt de ingevoerde ritten niet', () => {
  const kids = [{ id: 'K4', status: 'waiting', driver: 'Chauffeur 1', timeMin: 420 }];
  const before = JSON.stringify(kids);
  analyze({ kids });
  assert.equal(JSON.stringify(kids), before);
});

test('negeert ritten die al op school of afgemeld zijn', () => {
  const result = analyze({ kids: [
    { id: 'K5', status: 'school' },
    { id: 'K6', status: 'absent' }
  ] });
  assert.equal(result.summary.activeRides, 0);
  assert.equal(result.summary.totalAlerts, 0);
});
