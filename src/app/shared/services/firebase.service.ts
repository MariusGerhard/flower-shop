import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, map } from 'rxjs';

import { initializeApp } from 'firebase/app';
import {
  FacebookAuthProvider,
  GoogleAuthProvider,
  User,
  createUserWithEmailAndPassword,
  deleteUser,
  getAdditionalUserInfo,
  getAuth,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  DocumentData,
  Query,
  Unsubscribe,
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  increment,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { deleteObject, getDownloadURL, getStorage, ref } from 'firebase/storage';

import { environment } from '../../../environments/environment';
import { Bouquet, BouquetFilter, BouquetInput } from '../models/bouquet.model';
import { Order, newestFirst } from '../models/order.model';
import { UserModel } from '../models/user.model';
import { REGISTRATION_OPEN } from '../registration';
import { UiService } from './ui.service';

export interface LoginData {
  email: string;
  password: string;
}

export interface ProfileData {
  gender: string;
  firstName: string;
  lastName: string;
  birth: Date;
}

export interface RegisterData extends LoginData, ProfileData {}

const USERS = 'user';
const BOUQUETS = 'bouquets';
const ORDERS = 'order';
const FLOWERS = 'flowers';
/** Markers for deleted users, see firestore.rules */
const BLOCKED = 'blocked';

/** Live query as Observable. The Firestore document id is put into `id`. */
function watch<T>(q: Query<DocumentData>): Observable<T[]> {
  return new Observable<T[]>((subscriber) => {
    const unsubscribe: Unsubscribe = onSnapshot(
      q,
      (snapshot) => subscriber.next(snapshot.docs.map((d) => ({ ...d.data(), id: d.id }) as T)),
      (error) => subscriber.error(error),
    );
    return unsubscribe;
  });
}

/** Wraps the Firebase JS SDK (modular API) for the whole app. */
@Injectable({ providedIn: 'root' })
export class FirebaseService {
  private readonly router = inject(Router);
  private readonly ui = inject(UiService);

  private readonly app = initializeApp(environment.firebase);
  private readonly auth = getAuth(this.app);
  private readonly db = getFirestore(this.app);
  private readonly storage = getStorage(this.app);

  private readonly _authUser = signal<User | null>(null);
  private readonly _profile = signal<UserModel | null>(null);
  private readonly _profileMissing = signal(false);
  private profileUnsubscribe: Unsubscribe | null = null;
  private resolveAuthReady!: () => void;
  private _profileReady = Promise.resolve();
  private resolveProfileReady: () => void = () => {};

  /** Logged-in Firebase Auth user (or null). */
  readonly authUser = this._authUser.asReadonly();
  /** User document from the `user` collection for the logged-in user. */
  readonly profile = this._profile.asReadonly();
  /** Logged in, but the server has no profile yet (first login with Google or Facebook). */
  readonly profileMissing = this._profileMissing.asReadonly();
  readonly isAuth = computed(() => this._authUser() !== null);
  readonly userRole = computed(() => this._profile()?.role ?? null);
  /** Only decides what the app shows. The data itself is protected by firestore.rules and storage.rules. */
  readonly isAdmin = computed(() => this.userRole() === 'admin');
  /** Resolves once Firebase has restored (or not) the previous session. */
  readonly authReady = new Promise<void>((resolve) => (this.resolveAuthReady = resolve));

  /** Resolves once the profile (and role) of the current user has been loaded, or loading failed. */
  get profileReady(): Promise<void> {
    return this._profileReady;
  }

  constructor() {
    onAuthStateChanged(this.auth, (user) => {
      this._authUser.set(user);
      this.watchProfile(user);
      this.resolveAuthReady();
    });
  }

  // ---------- Auth ----------

  async registerUser(data: RegisterData): Promise<void> {
    try {
      const { user } = await createUserWithEmailAndPassword(this.auth, data.email, data.password);
      try {
        await this.createProfile(user, data);
      } catch (err) {
        // Without a profile the account would be unusable and its email address taken.
        await deleteUser(user).catch((deleteErr) => console.error(deleteErr));
        throw err;
      }
      this.ui.notify('auth.accountCreated');
      await this.router.navigate(['/shop']);
    } catch (err) {
      this.handleError(err);
      throw err;
    }
  }

  /** Creates the missing profile after the first login with Google or Facebook. */
  async completeProfile(data: ProfileData): Promise<void> {
    const user = this._authUser();
    if (!user) {
      await this.router.navigate(['/login']);
      return;
    }
    try {
      await this.createProfile(user, data);
      this.ui.notify('auth.profileCompleted');
      await this.router.navigate(['/shop']);
    } catch (err) {
      this.handleError(err);
      throw err;
    }
  }

  async loginUser(data: LoginData): Promise<void> {
    try {
      const { user } = await signInWithEmailAndPassword(this.auth, data.email, data.password);
      if (!(await this.hasProfile(user.uid))) {
        await signOut(this.auth);
        this.ui.notify('auth.loginDisabled');
        return;
      }
      this.ui.notify('auth.loginSuccessful');
      await this.router.navigate(['/shop']);
    } catch (err) {
      this.handleError(err);
      throw err;
    }
  }

  loginGoogle(): Promise<void> {
    return this.loginWithPopup(new GoogleAuthProvider());
  }

  loginFacebook(): Promise<void> {
    return this.loginWithPopup(new FacebookAuthProvider());
  }

  async sendPasswordResetEmail(email: string): Promise<void> {
    try {
      await sendPasswordResetEmail(this.auth, email);
      this.ui.notify('auth.resetSent');
      await this.router.navigate(['/login']);
    } catch (err) {
      this.handleError(err);
      throw err;
    }
  }

  async logoutUser(): Promise<void> {
    await signOut(this.auth);
    this.ui.notify('auth.logoutSuccessful');
    await this.router.navigate(['']);
  }

  // ---------- Users ----------

  watchUsers(): Observable<UserModel[]> {
    return watch<UserModel>(collection(this.db, USERS));
  }

  updateUser(id: string, value: Partial<UserModel>): Promise<void> {
    return updateDoc(doc(this.db, USERS, id), value);
  }

  /**
   * Deletes the profile and locks the account out of registering and ordering again.
   * The Firebase Auth account itself can only be deleted in the Firebase console.
   */
  deleteUser(id: string): Promise<void> {
    const batch = writeBatch(this.db);
    batch.delete(doc(this.db, USERS, id));
    batch.set(doc(this.db, BLOCKED, id), { blockedAt: serverTimestamp() });
    return batch.commit();
  }

  // ---------- Bouquets ----------

  watchBouquets(filter?: BouquetFilter | null): Observable<Bouquet[]> {
    const col = collection(this.db, BOUQUETS);
    if (filter?.name) {
      return watch<Bouquet>(query(col, where('name', '>=', filter.name), orderBy('name', 'desc')));
    }
    if (filter?.category) {
      return watch<Bouquet>(query(col, where('category', '==', filter.category), orderBy('name', 'desc')));
    }
    if (filter?.flower) {
      return watch<Bouquet>(query(col, where('flower', '==', filter.flower), orderBy('name', 'desc')));
    }
    return watch<Bouquet>(col);
  }

  addBouquet(data: BouquetInput): Promise<unknown> {
    return addDoc(collection(this.db, BOUQUETS), data);
  }

  updateBouquet(id: string, value: Partial<BouquetInput>): Promise<void> {
    return updateDoc(doc(this.db, BOUQUETS, id), value);
  }

  deleteBouquet(id: string): Promise<void> {
    return deleteDoc(doc(this.db, BOUQUETS, id));
  }

  getPictureUrl(path: string): Promise<string> {
    return getDownloadURL(ref(this.storage, path));
  }

  /** Deletes the bouquet picture in Storage and removes the reference from the bouquet. */
  async deleteBouquetPicture(bouquet: Bouquet): Promise<void> {
    if (bouquet.path) {
      await deleteObject(ref(this.storage, bouquet.path));
    }
    await this.updateBouquet(bouquet.id, { path: null });
  }

  // ---------- Flowers ----------

  watchFlowers(): Observable<{ id: string; name: string; color: string; price: number }[]> {
    return watch(collection(this.db, FLOWERS));
  }

  // ---------- Orders ----------

  watchOrders(): Observable<Order[]> {
    return watch<Order>(collection(this.db, ORDERS)).pipe(map(newestFirst));
  }

  watchUserOrders(userId: string): Observable<Order[]> {
    return watch<Order>(query(collection(this.db, ORDERS), where('userId', '==', userId))).pipe(map(newestFirst));
  }

  /** Saves the order and increments the order counter of the user (both or neither). */
  async placeOrder(order: Order): Promise<void> {
    const batch = writeBatch(this.db);
    batch.set(doc(collection(this.db, ORDERS)), order);
    batch.update(doc(this.db, USERS, order.userId), { countOrders: increment(1) });
    await batch.commit();
  }

  // ---------- internal ----------

  private async loginWithPopup(provider: GoogleAuthProvider | FacebookAuthProvider): Promise<void> {
    try {
      const credential = await signInWithPopup(this.auth, provider);
      const { user } = credential;
      if (!(await this.hasProfile(user.uid))) {
        if (!REGISTRATION_OPEN) {
          // Do not keep an account that this login has just created
          if (getAdditionalUserInfo(credential)?.isNewUser) {
            await deleteUser(user);
          } else {
            await signOut(this.auth);
          }
          this.ui.notify('auth.registrationClosed', undefined, 4000);
          return;
        }
        if ((await getDoc(doc(this.db, BLOCKED, user.uid))).exists()) {
          await signOut(this.auth);
          this.ui.notify('auth.loginDisabled');
          return;
        }
        await this.router.navigate(['/complete-profile']);
        return;
      }
      this.ui.notify('auth.loginSuccessful');
      await this.router.navigate(['/shop']);
    } catch (err) {
      // Replaced by a newer login window: nothing the user has to know
      if ((err as { code?: string }).code !== 'auth/cancelled-popup-request') {
        this.handleError(err);
      }
      throw err;
    }
  }

  private async hasProfile(uid: string): Promise<boolean> {
    const snapshot = await getDocs(query(collection(this.db, USERS), where('authId', '==', uid)));
    return !snapshot.empty;
  }

  /** The document id is the auth uid, so `id` and `authId` are identical for new users. */
  private createProfile(user: User, data: ProfileData): Promise<void> {
    const profile: UserModel = {
      id: user.uid,
      authId: user.uid,
      gender: data.gender,
      firstName: data.firstName,
      lastName: data.lastName,
      email: user.email ?? '',
      birth: data.birth,
      role: 'user',
      countOrders: 0,
    };
    return setDoc(doc(this.db, USERS, user.uid), profile);
  }

  private watchProfile(user: User | null): void {
    this.profileUnsubscribe?.();
    this.profileUnsubscribe = null;
    this._profile.set(null);
    this._profileMissing.set(false);
    this.resolveProfileReady();
    if (!user) {
      this._profileReady = Promise.resolve();
      return;
    }
    let resolveReady!: () => void;
    this._profileReady = new Promise<void>((resolve) => (resolveReady = resolve));
    this.resolveProfileReady = resolveReady;
    this.profileUnsubscribe = onSnapshot(
      query(collection(this.db, USERS), where('authId', '==', user.uid)),
      // Needed to notice when an empty offline result is confirmed by the server
      { includeMetadataChanges: true },
      (snapshot) => {
        const d = snapshot.docs[0];
        this._profile.set(d ? ({ ...d.data(), id: d.id } as UserModel) : null);
        this._profileMissing.set(!d && !snapshot.metadata.fromCache);
        resolveReady();
      },
      (error) => {
        console.error(error);
        resolveReady();
      },
    );
  }

  private handleError(err: unknown): void {
    this.ui.showError(err);
  }
}
