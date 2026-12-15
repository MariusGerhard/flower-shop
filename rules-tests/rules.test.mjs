// Runs against the Firebase emulators with the same queries as firebase.service.ts. See "Access rights" in README.md.
import { readFileSync } from 'node:fs';
import { after, before, beforeEach, describe, it } from 'node:test';

import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage';

const PICTURE = 'bouquets/rose.jpg';
const bytes = new Uint8Array([1, 2, 3]);

const mail = (uid) => `${uid}@example.test`;
const profile = (uid, overrides = {}) => ({
  id: uid,
  authId: uid,
  gender: 'Mrs.',
  firstName: 'Anna',
  lastName: 'Blume',
  email: mail(uid),
  birth: new Date(1990, 4, 17),
  role: 'user',
  countOrders: 0,
  ...overrides,
});
const order = (uid, overrides = {}) => ({
  userId: uid,
  userName: 'Anna Blume',
  bouquetId: 'rose',
  bouquetName: 'Rosen',
  price: 19.95,
  orderDate: new Date().toISOString(),
  pickUpDate: new Date().toDateString(),
  event: '',
  message: '',
  ...overrides,
});

let env;
/** Same rules, but with registration switched on, so its checks stay tested while it is off. */
let openEnv;
const firestore = (uid, testEnv = env) =>
  (uid ? testEnv.authenticatedContext(uid, { email: mail(uid) }) : testEnv.unauthenticatedContext()).firestore();
const storage = (uid) =>
  (uid ? env.authenticatedContext(uid, { email: mail(uid) }) : env.unauthenticatedContext()).storage();

/** Same batch as FirebaseService.placeOrder */
function placeOrder(uid, overrides) {
  const db = firestore(uid);
  const batch = writeBatch(db);
  batch.set(doc(collection(db, 'order')), order(uid, overrides));
  batch.update(doc(db, 'user', uid), { countOrders: increment(1) });
  return batch.commit();
}

before(async () => {
  const rules = readFileSync('firestore.rules', 'utf8');
  openEnv = await initializeTestEnvironment({
    projectId: 'demo-flower-shop-open',
    firestore: { rules: rules.replace(/(function registrationOpen\(\) \{\s*return )false/, '$1true') },
  });
  env = await initializeTestEnvironment({
    projectId: 'demo-flower-shop',
    firestore: { rules },
    storage: { rules: readFileSync('storage.rules', 'utf8') },
  });
});

after(() => Promise.all([env.cleanup(), openEnv.cleanup()]));

beforeEach(async () => {
  await openEnv.clearFirestore();
  await openEnv.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'blocked/gone'), { blockedAt: new Date() }));
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await setDoc(doc(db, 'user/anna'), profile('anna'));
    await setDoc(doc(db, 'user/ben'), profile('ben', { role: 'employee' }));
    await setDoc(doc(db, 'user/admin'), profile('admin', { role: 'admin' }));
    await setDoc(doc(db, 'blocked/gone'), { blockedAt: new Date() });
    // Old bouquets have their price stored as text
    await setDoc(doc(db, 'bouquets/rose'), { name: 'Rosen', category: 'Liebe', flower: 'Rose', price: '19.95' });
    await setDoc(doc(db, 'bouquets/tulip'), { name: 'Tulpen', category: 'Mutter', flower: 'Tulpe', price: 12 });
    await setDoc(doc(db, 'order/1'), order('anna'));
    await setDoc(doc(db, 'order/2'), order('ben'));
    await uploadBytes(ref(context.storage(), PICTURE), bytes, { contentType: 'image/jpeg' });
  });
});

describe('profiles', () => {
  const own = (db, uid) => query(collection(db, 'user'), where('authId', '==', uid));

  it('customers find their own profile, also if there is none yet', async () => {
    await assertSucceeds(getDocs(own(firestore('anna'), 'anna')));
    await assertSucceeds(getDocs(own(firestore('new'), 'new')));
  });

  it('only admins list all or foreign profiles', async () => {
    await assertFails(getDocs(own(firestore('anna'), 'ben')));
    for (const uid of [null, 'anna', 'ben']) {
      await assertFails(getDocs(collection(firestore(uid), 'user')));
    }
    await assertSucceeds(getDocs(collection(firestore('admin'), 'user')));
  });

  it('nobody can create a profile while registration is closed', async () => {
    await assertFails(setDoc(doc(firestore('new'), 'user/new'), profile('new')));
  });

  it('if open: new users create exactly their own profile with the role user', async () => {
    const create = (uid, id, overrides) => setDoc(doc(firestore(uid, openEnv), 'user', id), profile(id, overrides));
    await assertFails(create('new', 'new', { role: 'admin' }));
    await assertFails(create('new', 'other'));
    await assertFails(create('new', 'new', { email: 'someone@example.test' }));
    await assertFails(create('new', 'new', { firstName: 'x'.repeat(101) }));
    await assertFails(create(null, 'new'));
    await assertSucceeds(create('new', 'new'));
  });

  it('if open: accounts without an email address (Facebook) can create a profile', async () => {
    const db = openEnv.authenticatedContext('fb').firestore();
    await assertFails(setDoc(doc(db, 'user/fb'), profile('fb')));
    await assertSucceeds(setDoc(doc(db, 'user/fb'), profile('fb', { email: '' })));
  });

  it('deleted users see their marker and stay locked out', async () => {
    await assertSucceeds(getDoc(doc(firestore('gone'), 'blocked/gone')));
    await assertSucceeds(getDoc(doc(firestore('anna'), 'blocked/anna')));
    await assertFails(getDoc(doc(firestore('anna'), 'blocked/gone')));
    await assertFails(setDoc(doc(firestore('gone', openEnv), 'user/gone'), profile('gone')));
    await assertFails(deleteDoc(doc(firestore('gone'), 'blocked/gone')));
  });

  it('customers edit their data, but not role, email or other profiles', async () => {
    const anna = doc(firestore('anna'), 'user/anna');
    await assertSucceeds(updateDoc(anna, { gender: 'Mrs.', firstName: 'Anne', lastName: 'B', birth: new Date() }));
    await assertFails(updateDoc(anna, { role: 'admin' }));
    await assertFails(updateDoc(anna, { email: 'x@example.test' }));
    await assertFails(updateDoc(anna, { countOrders: 99 }));
    await assertFails(updateDoc(doc(firestore('anna'), 'user/ben'), { firstName: 'X' }));
  });

  it('admins manage others, but cannot remove themselves', async () => {
    const db = firestore('admin');
    await assertSucceeds(updateDoc(doc(db, 'user/anna'), { role: 'employee' }));
    await assertFails(updateDoc(doc(db, 'user/admin'), { role: 'user' }));
    await assertFails(deleteDoc(doc(db, 'user/admin')));

    const batch = writeBatch(db);
    batch.delete(doc(db, 'user/anna'));
    batch.set(doc(db, 'blocked/anna'), { blockedAt: serverTimestamp() });
    await assertSucceeds(batch.commit());
    await assertFails(setDoc(doc(firestore('anna'), 'user/anna'), profile('anna')));
    await assertFails(addDoc(collection(firestore('anna'), 'order'), order('anna')));
  });
});

describe('orders', () => {
  it('customers list only their own orders, admins all', async () => {
    const own = (db, uid) => query(collection(db, 'order'), where('userId', '==', uid));
    await assertSucceeds(getDocs(own(firestore('anna'), 'anna')));
    await assertFails(getDocs(own(firestore('anna'), 'ben')));
    await assertFails(getDocs(collection(firestore('ben'), 'order')));
    await assertFails(getDocs(collection(firestore(null), 'order')));
    await assertSucceeds(getDocs(collection(firestore('admin'), 'order')));
  });

  it('customers order for the correct price', async () => {
    await assertSucceeds(placeOrder('anna'));
    await assertSucceeds(placeOrder('anna', { event: 'Easter', price: 19.95 + 2.5 }));
    await assertSucceeds(placeOrder('anna', { event: 'Easter', message: 'Hi', price: 19.95 + 2.5 + 3 }));
    await assertSucceeds(placeOrder('anna', { bouquetId: 'tulip', bouquetName: 'Tulpen', price: 12 }));
  });

  it('wrong prices, bouquets and users are rejected', async () => {
    await assertFails(placeOrder('anna', { price: 0 }));
    await assertFails(placeOrder('anna', { message: 'Hi' }));
    await assertFails(placeOrder('anna', { bouquetName: 'Tulpen' }));
    await assertFails(placeOrder('anna', { bouquetId: 'missing' }));
    await assertFails(placeOrder('anna', { userId: 'ben' }));
    await assertFails(addDoc(collection(firestore('new'), 'order'), order('new')));
  });

  it('old profiles with a text counter can still order', async () => {
    await env.withSecurityRulesDisabled((c) => updateDoc(doc(c.firestore(), 'user/anna'), { countOrders: '4' }));
    await assertSucceeds(placeOrder('anna'));
  });

  it('only admins change or delete orders', async () => {
    await assertFails(updateDoc(doc(firestore('anna'), 'order/1'), { price: 1 }));
    await assertFails(deleteDoc(doc(firestore('anna'), 'order/1')));
    await assertSucceeds(deleteDoc(doc(firestore('admin'), 'order/1')));
  });
});

describe('bouquets, flowers and pictures', () => {
  it('logged-in users can use every search', async () => {
    const col = collection(firestore('anna'), 'bouquets');
    await assertSucceeds(getDocs(col));
    await assertSucceeds(getDocs(query(col, where('name', '>=', 'R'), orderBy('name', 'desc'))));
    await assertSucceeds(getDocs(query(col, where('category', '==', 'Liebe'), orderBy('name', 'desc'))));
    await assertSucceeds(getDocs(query(col, where('flower', '==', 'Rose'), orderBy('name', 'desc'))));
    await assertSucceeds(getDocs(collection(firestore('anna'), 'flowers')));
    await assertFails(getDocs(collection(firestore(null), 'bouquets')));
  });

  it('only admins change them', async () => {
    for (const uid of [null, 'anna', 'ben']) {
      await assertFails(updateDoc(doc(firestore(uid), 'bouquets/rose'), { price: 1 }));
      await assertFails(addDoc(collection(firestore(uid), 'bouquets'), { name: 'X' }));
      await assertFails(addDoc(collection(firestore(uid), 'flowers'), { name: 'X' }));
    }
    await assertSucceeds(updateDoc(doc(firestore('admin'), 'bouquets/rose'), { price: 21 }));
    await assertSucceeds(deleteDoc(doc(firestore('admin'), 'bouquets/rose')));
  });

  it('pictures: logged-in users look, admins upload images and delete', async () => {
    await assertSucceeds(getDownloadURL(ref(storage('anna'), PICTURE)));
    await assertFails(getDownloadURL(ref(storage(null), PICTURE)));
    await assertFails(deleteObject(ref(storage('anna'), PICTURE)));
    await assertFails(uploadBytes(ref(storage('anna'), 'x.jpg'), bytes, { contentType: 'image/jpeg' }));
    await assertFails(uploadBytes(ref(storage('admin'), 'x.html'), bytes, { contentType: 'text/html' }));
    await assertSucceeds(uploadBytes(ref(storage('admin'), 'x.jpg'), bytes, { contentType: 'image/jpeg' }));
    await assertSucceeds(deleteObject(ref(storage('admin'), PICTURE)));
  });
});
