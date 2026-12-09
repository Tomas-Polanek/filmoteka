import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setup } from './harness.mjs';

const A = '00000000-0000-0000-0000-00000000000a';
const B = '00000000-0000-0000-0000-00000000000b';
const ADMIN = '00000000-0000-0000-0000-0000000000ad';

const { db, as } = await setup([
  { id: A, email: 'alena@users.filmoteka.app' },
  { id: B, email: 'bohumil@users.filmoteka.app' },
  { id: ADMIN, email: 'spravce@users.filmoteka.app' },
]);
await db.query(`update public.profiles set role = 'admin' where user_id = $1`, [ADMIN]);

const send = (uid, values) =>
  as('authenticated', uid, () =>
    db.query(
      `insert into public.feedback (do_differently, change_request, rating, page) values ($1, $2, $3, $4)`,
      [values.do_differently ?? null, values.change_request ?? null, values.rating ?? null, values.page ?? null],
    ),
  );
const count = (uid) =>
  as('authenticated', uid, () => db.query('select count(*)::int as n from public.feedback')).then((r) => r.rows[0].n);

test('signed-in users send feedback as themselves; anon cannot', async () => {
  await send(A, { do_differently: 'Kalendář bych dal na první místo.', rating: 4, page: 'calendar' });
  await send(B, { change_request: 'Větší plakáty.' });
  const { rows } = await db.query('select user_id, rating, page from public.feedback order by id');
  assert.deepEqual(rows, [
    { user_id: A, rating: 4, page: 'calendar' },
    { user_id: B, rating: null, page: null },
  ]);
  await assert.rejects(
    as('anon', null, () => db.query(`insert into public.feedback (change_request) values ('x')`)),
    /permission denied/,
  );
});

test('nobody writes feedback in someone else’s name', async () => {
  await assert.rejects(
    as('authenticated', A, () =>
      db.query(`insert into public.feedback (user_id, change_request) values ($1, 'x')`, [B]),
    ),
    /row-level security/,
  );
});

test('empty feedback and out-of-range rating are refused', async () => {
  await assert.rejects(send(A, {}), /feedback_not_empty/);
  await assert.rejects(send(A, { change_request: 'x', rating: 6 }), /check constraint/);
});

test('users see only their own feedback, admins see all; nobody edits it', async () => {
  const total = (await db.query('select count(*)::int as n from public.feedback')).rows[0].n;
  assert.equal(await count(A), 1);
  assert.equal(await count(B), 1);
  assert.equal(await count(ADMIN), total);
  await assert.rejects(
    as('authenticated', A, () => db.query(`update public.feedback set rating = 1`)),
    /permission denied/,
  );
});

test('the author or an admin deletes feedback, others cannot', async () => {
  const deletedByOther = await as('authenticated', B, () =>
    db.query(`delete from public.feedback where user_id = $1 returning id`, [A]),
  );
  assert.equal(deletedByOther.rows.length, 0);
  const deletedByAdmin = await as('authenticated', ADMIN, () =>
    db.query(`delete from public.feedback where user_id = $1 returning id`, [A]),
  );
  assert.equal(deletedByAdmin.rows.length, 1);
});
