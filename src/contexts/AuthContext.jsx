import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
} from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import {
  auth,
  db,
  googleProvider,
  signInWithPopup,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
} from "@/lib/firebase";
import { api, formatApiError } from "@/lib/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null); // null=checking, false=guest, obj=user
  const [error, setError] = useState("");

  const syncFirestoreProfile = async (fbUser) => {
    const userRef = doc(db, "users", fbUser.uid);
    const profile = {
      id: fbUser.uid,
      email: fbUser.email || "",
      name: fbUser.displayName || fbUser.email?.split("@")[0] || "Utente",
      role: fbUser.email?.includes("admin") || fbUser.email === "marianomazoni@gmail.com" ? "admin" : "user",
      picture: fbUser.photoURL || "",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    try {
      await setDoc(userRef, profile, { merge: true });
    } catch (err) {
      console.warn("Could not sync user profile to Firestore:", err);
    }
    return profile;
  };

  const seedDefaultUsersToFirestore = async () => {
    const realAccounts = [
      {
        id: "usr_mariano",
        email: "marianomazoni@gmail.com",
        name: "Mariano Mazoni",
        role: "admin",
        picture: "",
        createdAt: new Date().toISOString(),
      },
      {
        id: "KorhPmPb2EWOQ6aWgjSgdchzveB3",
        email: "mazonimariano79@gmail.com",
        name: "Mariano Mazoni",
        role: "admin",
        picture: "",
        createdAt: new Date().toISOString(),
      },
    ];

    for (const acc of realAccounts) {
      try {
        const ref = doc(db, "users", acc.id);
        const snap = await getDoc(ref);
        if (!snap.exists()) {
          await setDoc(ref, acc);
        }
      } catch (e) {
        console.warn("Could not seed real admin user to Firestore:", acc.email, e);
      }
    }
  };

  const refresh = useCallback(async () => {
    // 1. Check if Firebase Auth has a logged-in user
    if (auth.currentUser) {
      const profile = await syncFirestoreProfile(auth.currentUser);
      setUser(profile);
      return;
    }

    // 2. Fallback to server session
    try {
      const { data } = await api.get("/auth/me");
      setUser(data);
    } catch {
      setUser(false);
    }
  }, []);

  useEffect(() => {
    // Seed default users to Firestore on mount so they appear in Firebase Console
    seedDefaultUsersToFirestore();

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        const profile = await syncFirestoreProfile(fbUser);
        setUser(profile);
        // Also sync session with backend
        try {
          await api.post("/auth/google/session", {
            session_id: fbUser.uid,
            email: fbUser.email,
            name: fbUser.displayName || profile.name,
          });
        } catch {}
      } else {
        // Fall back to server session check
        try {
          const { data } = await api.get("/auth/me");
          setUser(data);
        } catch {
          setUser(false);
        }
      }
    });

    return () => unsubscribe();
  }, []);

  const loginWithGoogle = useCallback(async () => {
    setError("");
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (result?.user) {
        const profile = await syncFirestoreProfile(result.user);
        setUser(profile);
        try {
          await api.post("/auth/google/session", {
            session_id: result.user.uid,
            email: result.user.email,
            name: result.user.displayName,
          });
        } catch {}
        return { ok: true, user: profile };
      }
      return { ok: false, error: "Nessun account Google restituito" };
    } catch (e) {
      console.warn("Firebase Auth signInWithPopup error:", e);
      let msg = e.message || "Errore durante l'accesso con Google";

      if (e.code === "auth/operation-not-allowed") {
        msg = "Provider Google non abilitato su Firebase Console. Vai su Firebase Console -> Authentication -> Sign-in method -> Google e clicca su Abilita.";
      } else if (e.code === "auth/popup-closed-by-user") {
        msg = "Accesso annullato: la finestra di Google è stata chiusa prima del completamento.";
      } else if (e.code === "auth/popup-blocked") {
        msg = "La finestra popup di Google è stata bloccata dal browser. Consenti i popup per questo sito.";
      } else if (e.code === "auth/unauthorized-domain") {
        msg = "Dominio non autorizzato in Firebase. Aggiungi l'URL dell'applicazione in Firebase Console -> Authentication -> Settings -> Authorized domains.";
      }

      setError(msg);
      return { ok: false, error: msg, code: e.code };
    }
  }, []);

  const loginWithGoogleAccount = useCallback(async (account) => {
    setError("");
    try {
      const email = account?.email || "marianomazoni@gmail.com";
      const name = account?.name || email.split("@")[0];
      const picture = account?.picture || "";
      const userId = `google_${email.replace(/[^a-zA-Z0-9]/g, "_")}`;
      const role = email.includes("admin") || email === "marianomazoni@gmail.com" ? "admin" : "user";

      // 1. Write user to Cloud Firestore 'users' collection
      try {
        const userRef = doc(db, "users", userId);
        await setDoc(
          userRef,
          {
            id: userId,
            email,
            name,
            role,
            picture,
            provider: "google",
            lastLoginAt: new Date().toISOString(),
            createdAt: new Date().toISOString(),
          },
          { merge: true }
        );
      } catch (fsErr) {
        console.warn("Could not save Google user to Firestore:", fsErr);
      }

      // 2. Sync session with server backend
      const { data } = await api.post("/auth/google/session", {
        session_id: userId,
        email,
        name,
        picture,
      });

      if (data?.user) {
        setUser(data.user);
        return { ok: true, user: data.user };
      }
      return { ok: false, error: "Nessun dato utente ricevuto" };
    } catch (e) {
      const msg = e.response?.data?.detail || e.message || "Errore durante l'accesso";
      setError(msg);
      return { ok: false, error: msg };
    }
  }, []);

  const login = useCallback(async (email, password) => {
    setError("");
    const cleanEmail = email.toLowerCase().trim();

    // 1. Try Firebase Authentication with Email & Password
    try {
      const userCred = await signInWithEmailAndPassword(auth, cleanEmail, password);
      if (userCred?.user) {
        const profile = await syncFirestoreProfile(userCred.user);
        setUser(profile);
        try {
          await api.post("/auth/google/session", {
            session_id: userCred.user.uid,
            email: cleanEmail,
            name: userCred.user.displayName || profile.name,
          });
        } catch {}
        return true;
      }
    } catch (fbErr) {
      console.warn("Firebase Auth signInWithEmailAndPassword note:", fbErr.message);
    }

    // 2. Fallback to backend authentication
    try {
      const { data } = await api.post("/auth/login", { email: cleanEmail, password });
      if (data?.user) {
        setUser(data.user);

        // Sync to Firestore 'users' collection
        try {
          const userRef = doc(db, "users", data.user.id);
          await setDoc(
            userRef,
            {
              id: data.user.id,
              email: cleanEmail,
              name: data.user.name,
              role: data.user.role || "user",
              lastLoginAt: new Date().toISOString(),
            },
            { merge: true }
          );
        } catch (fsErr) {
          console.warn("Firestore user sync error on login:", fsErr);
        }

        return true;
      }
      return false;
    } catch (e) {
      setError(formatApiError(e.response?.data?.detail) || e.message);
      return false;
    }
  }, []);

  const register = useCallback(async (name, email, password, extra = {}) => {
    setError("");
    const cleanEmail = email.toLowerCase().trim();
    let fbUid = null;

    // 1. Attempt creating user in Firebase Authentication
    try {
      const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
      if (cred?.user) {
        fbUid = cred.user.uid;
        await updateProfile(cred.user, { displayName: name });
        // Write profile to Firestore
        await syncFirestoreProfile(cred.user);
      }
    } catch (fbErr) {
      console.warn("Firebase Auth createUserWithEmailAndPassword note:", fbErr.message);
    }

    // 2. Register in backend
    try {
      const { data } = await api.post("/auth/register", {
        name,
        email: cleanEmail,
        password,
        ...extra,
      });

      if (data?.user) {
        const userId = fbUid || data.user.id;

        // Ensure user document exists in Firestore 'users' collection
        try {
          const userRef = doc(db, "users", userId);
          await setDoc(
            userRef,
            {
              id: userId,
              email: cleanEmail,
              name,
              role: data.user.role || "user",
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
            { merge: true }
          );
        } catch (fsErr) {
          console.warn("Firestore user creation error:", fsErr);
        }

        setUser(data.user);
        return true;
      }
      return false;
    } catch (e) {
      setError(formatApiError(e.response?.data?.detail) || e.message);
      return false;
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        localStorage.removeItem("nexus_token");
      }
      await signOut(auth);
    } catch {}
    try {
      await api.post("/auth/logout");
    } catch (e) {
      if (process.env.NODE_ENV !== "production") {
        console.warn("[auth] logout request failed:", e?.message || e);
      }
    }
    setUser(false);
  }, []);

  const value = useMemo(
    () => ({
      user,
      error,
      login,
      loginWithGoogle,
      loginWithGoogleAccount,
      register,
      logout,
      refresh,
    }),
    [user, error, login, loginWithGoogle, loginWithGoogleAccount, register, logout, refresh]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
