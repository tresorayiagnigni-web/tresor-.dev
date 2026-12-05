import { api } from "./api";
import * as SecureStore from "expo-secure-store";
import axios from "axios";

export interface User {
  id: number;
  nom: string;
  email: string;
  role: "ADMIN" | "EMPLOYEE";
}

export interface LoginResponse {
  access_token: string;
  refresh_token: string;
  user: User;
}

// ============================================
// ENREGISTRER LA SESSION
// ============================================

const saveSession = async (data: LoginResponse): Promise<void> => {
  await SecureStore.setItemAsync("access_token", data.access_token);
  await SecureStore.setItemAsync("refresh_token", data.refresh_token);
  await SecureStore.setItemAsync("user", JSON.stringify(data.user));
};

// ============================================
// CONNEXION
// ============================================

export const login = async (
  email: string,
  password: string,
): Promise<LoginResponse> => {
  const response = await api.post<LoginResponse>("/auth/login", {
    email,
    password,
  });

  await saveSession(response.data);

  return response.data;
};

// ============================================
// RÉCUPÉRER L'UTILISATEUR ENREGISTRÉ
// ============================================

export const getStoredUser = async (): Promise<User | null> => {
  const userData = await SecureStore.getItemAsync("user");

  if (!userData) {
    return null;
  }

  try {
    const user = JSON.parse(userData) as User;

    if (!user.id || !user.email || !["ADMIN", "EMPLOYEE"].includes(user.role)) {
      await SecureStore.deleteItemAsync("user");
      return null;
    }

    return user;
  } catch {
    await SecureStore.deleteItemAsync("user");
    return null;
  }
};

// ============================================
// RESTAURER LA SESSION AU DÉMARRAGE
// ============================================

export const restoreSession = async (): Promise<User | null> => {
  const refreshToken = await SecureStore.getItemAsync("refresh_token");
  const storedUser = await getStoredUser();

  // Aucune session enregistrée
  if (!refreshToken || !storedUser) {
    await clearSession();
    return null;
  }

  try {
    // Vérifier le Refresh Token et renouveler les tokens
    const response = await api.post<LoginResponse>("/auth/refresh", {
      refresh_token: refreshToken,
    });

    // Enregistrer les nouveaux tokens et les données utilisateur
    await saveSession(response.data);

    return response.data.user;
  } catch (error: unknown) {
    // Refresh Token invalide ou expiré : nouvelle connexion nécessaire
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      await clearSession();
      return null;
    }

    // Problème réseau ou serveur indisponible :
    // conserver la session pour permettre une nouvelle tentative.
    throw error;
  }
};

// ============================================
// EFFACER LA SESSION LOCALE
// ============================================

export const clearSession = async (): Promise<void> => {
  await SecureStore.deleteItemAsync("access_token");
  await SecureStore.deleteItemAsync("refresh_token");
  await SecureStore.deleteItemAsync("user");
};

// ============================================
// DÉCONNEXION
// ============================================

export const logout = async (): Promise<void> => {
  const refreshToken = await SecureStore.getItemAsync("refresh_token");

  try {
    if (refreshToken) {
      await api.post("/auth/logout", {
        refresh_token: refreshToken,
      });
    }
  } catch {
    // La déconnexion locale reste possible même sans serveur.
  } finally {
    await clearSession();
  }
};
