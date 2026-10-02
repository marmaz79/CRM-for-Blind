import {
  collection,
  doc,
  getDocs,
  setDoc,
  deleteDoc,
  query,
  where,
} from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "./firebase";
import { api } from "./api";

const LOCAL_STORAGE_KEY = "nexus_funnels_cache";

function getLocalFunnels(userId) {
  try {
    const raw = localStorage.getItem(`${LOCAL_STORAGE_KEY}_${userId || "default"}`);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function setLocalFunnels(userId, funnels) {
  try {
    localStorage.setItem(
      `${LOCAL_STORAGE_KEY}_${userId || "default"}`,
      JSON.stringify(funnels)
    );
  } catch {}
}

/**
 * Loads funnels for the current user.
 * Tries Firestore first if Firebase user is authenticated, otherwise falls back to API, with localStorage backup.
 */
export async function fetchUserFunnels(userId) {
  const localCached = getLocalFunnels(userId);

  if (!userId) {
    try {
      const { data } = await api.get("/funnels");
      if (Array.isArray(data) && data.length > 0) {
        setLocalFunnels("default", data);
        return data;
      }
    } catch {}
    return localCached;
  }

  const path = "funnels";
  try {
    const q = query(collection(db, path), where("ownerId", "==", userId));
    const snapshot = await getDocs(q);
    const results = [];
    snapshot.forEach((d) => {
      results.push({ id: d.id, ...d.data() });
    });

    if (results.length > 0) {
      const sorted = results.sort(
        (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
      );
      setLocalFunnels(userId, sorted);
      return sorted;
    }

    // Check API
    try {
      const { data } = await api.get("/funnels");
      if (Array.isArray(data) && data.length > 0) {
        setLocalFunnels(userId, data);
        return data;
      }
    } catch {}

    return localCached;
  } catch (error) {
    console.warn("Firestore fetchUserFunnels error, checking API and local cache:", error);
    try {
      const { data } = await api.get("/funnels");
      if (Array.isArray(data) && data.length > 0) {
        setLocalFunnels(userId, data);
        return data;
      }
    } catch {
      handleFirestoreError(error, OperationType.LIST, path);
    }
    return localCached;
  }
}

/**
 * Saves a funnel (create or update) to Firestore, API, and localStorage.
 */
export async function saveUserFunnel(funnel, userId) {
  const funnelId = funnel.id || `funnel_${Date.now()}`;
  const now = new Date().toISOString();

  const funnelPayload = {
    id: funnelId,
    ownerId: userId || "default",
    name: (funnel.name || "Nuovo Funnel").slice(0, 120),
    description: (funnel.description || "").slice(0, 1000),
    steps: Array.isArray(funnel.steps) ? funnel.steps : [],
    createdAt: funnel.createdAt || now,
    updatedAt: now,
  };

  // 1. Immediately save to localStorage cache to guarantee zero data loss
  const currentList = getLocalFunnels(userId).filter((f) => f.id !== funnelId);
  setLocalFunnels(userId, [funnelPayload, ...currentList]);

  // 2. Save to Firestore
  const path = `funnels/${funnelId}`;
  try {
    await setDoc(doc(db, "funnels", funnelId), funnelPayload);
  } catch (error) {
    console.warn("Firestore saveUserFunnel fallback:", error);
    handleFirestoreError(error, OperationType.WRITE, path);
  }

  // 3. Save to backend API (which persists to server disk)
  try {
    if (funnel.id) {
      await api.patch(`/funnels/${funnel.id}`, funnelPayload);
    } else {
      await api.post("/funnels", funnelPayload);
    }
  } catch (apiErr) {
    console.warn("API save funnel fallback:", apiErr);
  }

  return funnelPayload;
}

/**
 * Deletes a funnel from Firestore, API, and localStorage.
 */
export async function deleteUserFunnel(funnelId, userId) {
  // Update local cache
  const updated = getLocalFunnels(userId).filter((f) => f.id !== funnelId);
  setLocalFunnels(userId, updated);

  const path = `funnels/${funnelId}`;
  try {
    await deleteDoc(doc(db, "funnels", funnelId));
  } catch (error) {
    console.warn("Firestore deleteUserFunnel fallback:", error);
    handleFirestoreError(error, OperationType.DELETE, path);
  }

  try {
    await api.delete(`/funnels/${funnelId}`);
  } catch {}

  return true;
}
