// Testes das regras do Firestore no emulador:
//   npx firebase emulators:exec --only firestore "node --test tests/"
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, getDoc, writeBatch, serverTimestamp, setDoc, collection, getDocs, query, limit } from 'firebase/firestore';

let env;
const ITEM = 'p2660962';
const ITEM2 = 'n162067-2026-12-01-80';
before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-plenario',
    firestore: { rules: readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8'), host: '127.0.0.1', port: 8080 },
  });
});
after(() => env.cleanup());
beforeEach(() => env.clearFirestore());

const anon = (uid) => env.authenticatedContext(uid, { firebase: { sign_in_provider: 'anonymous' } }).firestore();
const zeros = { joinha: 0, coracao: 0, olhos: 0, deslike: 0, fogo: 0, sono: 0 };

function vote(db, uid, emoji, count = zeros, item = ITEM) {
  const b = writeBatch(db);
  b.set(doc(db, 'counts', item, 'votes', uid), { e: emoji, at: serverTimestamp() });
  b.set(doc(db, 'counts', item), { ...count, [emoji]: count[emoji] + 1 });
  b.set(doc(db, 'pace', uid), { at: serverTimestamp() });
  return b.commit();
}
async function seedPaceOld(uid) {
  await env.withSecurityRulesDisabled(c => setDoc(doc(c.firestore(), 'pace', uid), { at: new Date(Date.now() - 60000) }));
}

test('anônimo reage e a contagem sobe 1', async () => {
  await assertSucceeds(vote(anon('a'), 'a', 'fogo'));
  const s = await getDoc(doc(anon('b'), 'counts', ITEM));
  assert.equal(s.data().fogo, 1);
});

test('leitura pública das contagens funciona até sem login', async () => {
  await assertSucceeds(getDoc(doc(env.unauthenticatedContext().firestore(), 'counts', ITEM)));
});

test('não dá para reagir duas vezes no mesmo item', async () => {
  await assertSucceeds(vote(anon('a'), 'a', 'fogo'));
  await seedPaceOld('a');
  await assertFails(vote(anon('a'), 'a', 'joinha', { ...zeros, fogo: 1 }));
});

test('contagem não pode subir mais de 1', async () => {
  const db = anon('a');
  const b = writeBatch(db);
  b.set(doc(db, 'counts', ITEM, 'votes', 'a'), { e: 'fogo', at: serverTimestamp() });
  b.set(doc(db, 'counts', ITEM), { ...zeros, fogo: 50 });
  b.set(doc(db, 'pace', 'a'), { at: serverTimestamp() });
  await assertFails(b.commit());
});

test('contagem sozinha, sem voto, é recusada', async () => {
  const db = anon('a');
  await assertFails(setDoc(doc(db, 'counts', ITEM), { ...zeros, fogo: 1 }));
});

test('emoji fora da lista é recusado', async () => {
  const db = anon('a');
  const b = writeBatch(db);
  b.set(doc(db, 'counts', ITEM, 'votes', 'a'), { e: 'bomba', at: serverTimestamp() });
  b.set(doc(db, 'counts', ITEM), { ...zeros, bomba: 1 });
  b.set(doc(db, 'pace', 'a'), { at: serverTimestamp() });
  await assertFails(b.commit());
});

test('campo extra (texto livre) é recusado', async () => {
  const db = anon('a');
  const b = writeBatch(db);
  b.set(doc(db, 'counts', ITEM, 'votes', 'a'), { e: 'fogo', at: serverTimestamp(), msg: 'spam' });
  b.set(doc(db, 'counts', ITEM), { ...zeros, fogo: 1 });
  b.set(doc(db, 'pace', 'a'), { at: serverTimestamp() });
  await assertFails(b.commit());
});

test('item com id inventado é recusado', async () => {
  await assertFails(vote(anon('a'), 'a', 'fogo', zeros, 'qualquer-coisa'));
});

test('sem login anônimo não grava', async () => {
  const db = env.authenticatedContext('g', { firebase: { sign_in_provider: 'google.com' } }).firestore();
  await assertFails(vote(db, 'g', 'fogo'));
  await assertFails(vote(env.unauthenticatedContext().firestore(), 'x', 'fogo'));
});

test('não dá para votar em nome de outro id', async () => {
  await assertFails(vote(anon('a'), 'b', 'fogo'));
});

test('limite de ritmo: segunda ação em menos de 3 s é recusada', async () => {
  const db = anon('a');
  await assertSucceeds(vote(db, 'a', 'fogo'));
  await assertFails(vote(db, 'a', 'fogo', zeros, ITEM2));
});

test('depois de 3 s pode reagir em outro item', async () => {
  const db = anon('a');
  await assertSucceeds(vote(db, 'a', 'fogo'));
  await seedPaceOld('a');
  await assertSucceeds(vote(db, 'a', 'sono', zeros, ITEM2));
});

test('desfazer a reação desce 1 e só o dono desfaz', async () => {
  const db = anon('a');
  await assertSucceeds(vote(db, 'a', 'fogo'));
  await seedPaceOld('a');
  const other = anon('b');
  const bb = writeBatch(other);
  bb.delete(doc(other, 'counts', ITEM, 'votes', 'a'));
  bb.set(doc(other, 'counts', ITEM), zeros);
  bb.set(doc(other, 'pace', 'b'), { at: serverTimestamp() });
  await assertFails(bb.commit());
  const b = writeBatch(db);
  b.delete(doc(db, 'counts', ITEM, 'votes', 'a'));
  b.set(doc(db, 'counts', ITEM), zeros);
  b.set(doc(db, 'pace', 'a'), { at: serverTimestamp() });
  await assertSucceeds(b.commit());
});

test('ninguém lista os votos nem lê o voto alheio', async () => {
  await assertSucceeds(vote(anon('a'), 'a', 'fogo'));
  await assertFails(getDocs(collection(anon('b'), 'counts', ITEM, 'votes')));
  await assertFails(getDoc(doc(anon('b'), 'counts', ITEM, 'votes', 'a')));
  await assertSucceeds(getDoc(doc(anon('a'), 'counts', ITEM, 'votes', 'a')));
});

test('qualquer outra coleção fica fechada', async () => {
  await assertFails(setDoc(doc(anon('a'), 'mensagens', 'x'), { t: 'oi' }));
});

test('lista pública das contagens com limite', async () => {
  await assertSucceeds(vote(anon('a'), 'a', 'fogo'));
  const pub = env.unauthenticatedContext().firestore();
  await assertSucceeds(getDocs(query(collection(pub, 'counts'), limit(500))));
  await assertFails(getDocs(collection(pub, 'counts')));
});
