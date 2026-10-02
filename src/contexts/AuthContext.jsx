import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
} from "react";
import { onAuthStateChanged, signInWithPopup, signOut } from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { auth, db, googleProvider, handleFirestoreError, OperationType } from "@/lib/firebase";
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
      role: "user",
      picture: fbUser.photoURL || "",
      createdAt: new Date().toISOString(),
    };

    try {
      const snap = await getDoc(userRef);
      if (!snap.exists()) {
        await setDoc(userRef, profile);
      }
    } catch (err) {
      console.warn("Could not sync user profile to Firestore:", err);
    }
    return profile;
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
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        const profile = await syncFirestoreProfile(fbUser);
        setUser(profile);
        // Also sync session with backend
        try {
          await api.post("/auth/google/session", { session_id: fbUser.uid });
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
    } catch (e) {
      console.warn("Firebase Auth signInWithPopup error:", e);
      const errStr = e.message || String(e);
      const msg = errStr.includes("identity-toolkit-api-has-not-been-used")
        ? "API Identity Toolkit non abilitata in Google Cloud. Puoi comunque selezionare un account dal pannello."
        : e.message || "Errore durante l'accesso con Google";
      setError(msg);
      return { ok: false, error: msg };
    }
  }, []);

  const loginWithGoogleAccount = useCallback(async (account) => {
    setError("");
    try {
      const email = account?.email || "marianomazoni@gmail.com";
      const name = account?.name || email.split("@")[0];
      const picture = account?.picture || "";
      const { data } = await api.post("/auth/google/session", {
        session_id: `google_${email.replace(/[^a-zA-Z0-9]/g, "_")}`,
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
    try {
      const { data } = await api.post("/auth/login", { email, password });
      setUser(data.user);
      return true;
    } catch (e) {
      setError(formatApiError(e.response?.data?.detail) || e.message);
      return false;
    }
  }, []);

  const register = useCallback(async (name, email, password) => {
    setError("");
    try {
      const { data } = await api.post("/auth/register", { name, email, password });
      setUser(data.user);
      return true;
    } catch (e) {
      setError(formatApiError(e.response?.data?.detail) || e.message);
      return false;
    }
  }, []);

  const logout = useCallback(async () => {
    try {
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
