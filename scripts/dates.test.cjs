const test = require('node:test');
const assert = require('node:assert/strict');
const { localYmd, localDate, displayDate, addCalendarMonths } = require('../server-deploy/dates');
const { startScheduler } = require('../server-deploy/reminders');

test('El día elegido se conserva con cualquier formato regional', () => {
  for (const zone of ['America/Argentina/Buenos_Aires', 'Europe/Paris', 'UTC']) {
    process.env.TZ = zone;
    const day = new Date(2026, 11, 23);
    assert.equal(localYmd(localDate('2026-12-23')), '2026-12-23');
    assert.equal(displayDate('2026-12-23'), day.toLocaleDateString(undefined,
      { day: '2-digit', month: '2-digit', year: 'numeric' }));
    assert.equal(addCalendarMonths('2026-01-31', 1), '2026-02-28');
    assert.equal(addCalendarMonths('2024-02-29', 12), '2025-02-28');
    assert.equal(addCalendarMonths('2026-12-23', 12), '2027-12-23');
    assert.equal(addCalendarMonths('', 12), '');
  }
});

test('Los recordatorios cambian de día a medianoche en Argentina', async t => {
  process.env.TZ = 'America/Argentina/Buenos_Aires';
  const days = [];
  const db = {
    getSettings: () => ({ reminderEnabled: '1', smtpHost: 'example.invalid' }),
    findAppointmentsNeedingReminder: () => [],
    findFollowUpsToSend(day) { days.push(day); return []; },
  };
  let tick;
  t.mock.method(global, 'setTimeout', fn => { tick = fn; });
  t.mock.method(global, 'setInterval', () => {});
  startScheduler({ db });
  const RealDate = Date;
  let now;
  t.mock.method(global, 'Date', class extends RealDate {
    constructor(...args) { super(...(args.length ? args : [now])); }
  });
  for (now of ['2026-12-23T23:59:59Z', '2026-12-24T00:00:00Z',
    '2026-12-24T02:59:59Z', '2026-12-24T03:00:00Z']) {
    await tick();
  }
  assert.deepEqual(days, ['2026-12-23', '2026-12-23', '2026-12-23', '2026-12-24']);
});
