import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signOut,
  sendPasswordResetEmail,
  sendEmailVerification,
  updatePassword,
  EmailAuthProvider,
  reauthenticateWithCredential,
  type User,
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db, googleProvider, ADMIN_EMAIL, OperationType, handleFirestoreError } from '../lib/firebase';
import { emailToStaffId } from '../lib/roles';
import type { StaffAssignment, StaffRole, UserProfile } from '../lib/types';
import { clampStr, sanitizePhone } from '../lib/validation';

interface ResolvedAccess {
  isSuperAdmin: boolean;
  isAdmin: boolean;
  isManagerOrAdmin: boolean;
  isStaffPanel: boolean;
  staffRole: StaffRole | null;
  staffRecord: StaffAssignment | null;
}

const EMPTY_ACCESS: ResolvedAccess = {
  isSuperAdmin: false,
  isAdmin: false,
  isManagerOrAdmin: false,
  isStaffPanel: false,
  staffRole: null,
  staffRecord: null,
};

interface AuthContextValue extends ResolvedAccess {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  loginWithEmail: (email: string, password: string) => Promise<User>;
  registerWithEmail: (fullName: string, email: string, phone: string, password: string) => Promise<User>;
  loginWithGoogle: () => Promise<User>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  resendVerification: () => Promise<void>;
  reloadCurrentUser: () => Promise<User | null>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  ensureUserProfile: (u: User, fallbackName?: string, fallbackPhone?: string) => Promise<UserProfile>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [access, setAccess] = useState<ResolvedAccess>(EMPTY_ACCESS);

  const resolveAccess = useCallback(async (u: User | null): Promise<ResolvedAccess> => {
    if (!u || !u.emailVerified || !u.email) return EMPTY_ACCESS;
    const normalizedEmail = u.email.trim().toLowerCase();

    // 1. Primary bootstrapped super admin (newshuntexpress@gmail.com)
    if (normalizedEmail === ADMIN_EMAIL.toLowerCase()) {
      return {
        isSuperAdmin: true,
        isAdmin: true,
        isManagerOrAdmin: true,
        isStaffPanel: true,
        staffRole: 'admin',
        staffRecord: {
          staffId: emailToStaffId(normalizedEmail),
          fullName: u.displayName || 'Primary Admin',
          email: normalizedEmail,
          phone: '',
          role: 'admin',
          assignedBranch: 'Head Office',
          assignedArea: 'All Areas',
          isActive: true,
          createdByUid: u.uid,
        },
      };
    }

    // 2. Legacy /admins/{uid} allowlist
    try {
      const adminDoc = await getDoc(doc(db, 'admins', u.uid));
      if (adminDoc.exists()) {
        return {
          isSuperAdmin: false,
          isAdmin: true,
          isManagerOrAdmin: true,
          isStaffPanel: true,
          staffRole: 'admin',
          staffRecord: null,
        };
      }
    } catch {
      // continue to staffRoles check
    }

    // 3. Admin-assigned staff role in /staffRoles/{staffId}
    try {
      const staffId = emailToStaffId(normalizedEmail);
      const staffSnap = await getDoc(doc(db, 'staffRoles', staffId));
      if (staffSnap.exists()) {
        const rec = staffSnap.data() as StaffAssignment;
        if (rec.isActive && rec.email.toLowerCase() === normalizedEmail) {
          const role = rec.role;
          const isFullAdmin = role === 'admin';
          const isManagerOrAdmin = role === 'admin' || role === 'manager';
          return {
            isSuperAdmin: false,
            isAdmin: isFullAdmin,
            isManagerOrAdmin,
            isStaffPanel: true,
            staffRole: role,
            staffRecord: rec,
          };
        }
      }
    } catch {
      // no staff role assigned
    }

    return EMPTY_ACCESS;
  }, []);

  const ensureUserProfile = useCallback(
    async (u: User, fallbackName?: string, fallbackPhone?: string): Promise<UserProfile> => {
      const userRef = doc(db, 'users', u.uid);
      try {
        const safeEmail = (u.email || '').trim().toLowerCase();
        const isBootstrappedAdmin =
          u.emailVerified && safeEmail === ADMIN_EMAIL.toLowerCase();

        const snap = await getDoc(userRef);
        if (snap.exists()) {
          const data = snap.data() as UserProfile;
          // Ensure primary admin profile is always flagged as 'admin'
          if (isBootstrappedAdmin && data.role !== 'admin') {
            await updateDoc(userRef, {
              role: 'admin',
              isActive: true,
              updatedAt: serverTimestamp(),
            });
            const updated: UserProfile = { ...data, role: 'admin', isActive: true };
            setProfile(updated);
            return updated;
          }
          setProfile(data);
          return data;
        }

        const newProfile: UserProfile = {
          uid: u.uid,
          fullName: clampStr(fallbackName || u.displayName || (isBootstrappedAdmin ? 'Primary Admin' : 'Shopkeeper'), 80),
          email: safeEmail,
          phone: sanitizePhone(fallbackPhone || ''),
          role: isBootstrappedAdmin ? 'admin' : 'shopkeeper',
          isActive: true,
        };
        await setDoc(userRef, {
          ...newProfile,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setProfile(newProfile);
        return newProfile;
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `users/${u.uid}`);
      }
    },
    []
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        const [resolved, snap] = await Promise.all([
          resolveAccess(currentUser),
          getDoc(doc(db, 'users', currentUser.uid)).catch(() => null),
        ]);
        setAccess(resolved);
        if (snap && snap.exists()) {
          const data = snap.data() as UserProfile;
          if (resolved.isSuperAdmin && data.role !== 'admin') {
            updateDoc(doc(db, 'users', currentUser.uid), {
              role: 'admin',
              isActive: true,
              updatedAt: serverTimestamp(),
            }).catch(() => {});
            setProfile({ ...data, role: 'admin', isActive: true });
          } else {
            setProfile(data);
          }
        } else {
          setProfile(null);
        }
      } else {
        setAccess(EMPTY_ACCESS);
        setProfile(null);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, [resolveAccess]);

  const loginWithEmail = useCallback(async (email: string, password: string) => {
    const cred = await signInWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
    const resolved = await resolveAccess(cred.user);
    setAccess(resolved);
    return cred.user;
  }, [resolveAccess]);

  const registerWithEmail = useCallback(
    async (fullName: string, email: string, phone: string, password: string) => {
      const normalizedEmail = email.trim().toLowerCase();
      const cred = await createUserWithEmailAndPassword(auth, normalizedEmail, password);
      await ensureUserProfile(cred.user, fullName, phone);
      try {
        await sendEmailVerification(cred.user);
      } catch {
        // Non-fatal: user can resend verification later
      }
      return cred.user;
    },
    [ensureUserProfile]
  );

  const loginWithGoogle = useCallback(async () => {
    const cred = await signInWithPopup(auth, googleProvider);
    await ensureUserProfile(cred.user);
    const resolved = await resolveAccess(cred.user);
    setAccess(resolved);
    return cred.user;
  }, [ensureUserProfile, resolveAccess]);

  const logout = useCallback(async () => {
    await signOut(auth);
    setProfile(null);
    setAccess(EMPTY_ACCESS);
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim().toLowerCase());
  }, []);

  const resendVerification = useCallback(async () => {
    if (!auth.currentUser) throw new Error('Not signed in');
    await sendEmailVerification(auth.currentUser);
  }, []);

  const reloadCurrentUser = useCallback(async () => {
    if (!auth.currentUser) return null;
    await auth.currentUser.reload();
    await auth.currentUser.getIdToken(true);
    const refreshed = auth.currentUser;
    setUser(refreshed);
    const resolved = await resolveAccess(refreshed);
    setAccess(resolved);
    return refreshed;
  }, [resolveAccess]);

  const changePassword = useCallback(async (currentPassword: string, newPassword: string) => {
    const current = auth.currentUser;
    if (!current || !current.email) {
      throw new Error('Password change is only available for email/password accounts.');
    }
    const cred = EmailAuthProvider.credential(current.email, currentPassword);
    await reauthenticateWithCredential(current, cred);
    await updatePassword(current, newPassword);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authReady,
        ...access,
        loginWithEmail,
        registerWithEmail,
        loginWithGoogle,
        logout,
        resetPassword,
        resendVerification,
        reloadCurrentUser,
        changePassword,
        ensureUserProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
