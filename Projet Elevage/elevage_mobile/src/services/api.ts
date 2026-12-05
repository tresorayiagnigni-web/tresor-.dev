import axios, { type InternalAxiosRequestConfig } from "axios";
import * as SecureStore from "expo-secure-store";

const BASE_URL = "http://192.168.1.102:3000/api";

export const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Client indépendant pour renouveler les tokens
const refreshClient = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Éviter plusieurs renouvellements simultanés
let refreshPromise: Promise<string> | null = null;

// ============================================
// EFFACER LA SESSION LOCALE
// ============================================

const clearLocalSession = async (): Promise<void> => {
  await SecureStore.deleteItemAsync("access_token");
  await SecureStore.deleteItemAsync("refresh_token");
  await SecureStore.deleteItemAsync("user");
};

// ============================================
// RENOUVELER LES TOKENS
// ============================================

const refreshAccessToken = async (): Promise<string> => {
  const refreshToken = await SecureStore.getItemAsync("refresh_token");

  if (!refreshToken) {
    throw new Error("Refresh Token absent.");
  }

  const response = await refreshClient.post("/auth/refresh", {
    refresh_token: refreshToken,
  });

  const newAccessToken = response.data.access_token;
  const newRefreshToken = response.data.refresh_token;

  if (!newAccessToken || !newRefreshToken) {
    throw new Error("Réponse de renouvellement invalide.");
  }

  // Enregistrer les nouveaux tokens
  await SecureStore.setItemAsync("access_token", newAccessToken);
  await SecureStore.setItemAsync("refresh_token", newRefreshToken);

  // Actualiser les informations utilisateur
  if (response.data.user) {
    await SecureStore.setItemAsync("user", JSON.stringify(response.data.user));
  }

  return newAccessToken;
};

// ============================================
// INTERCEPTEUR DES REQUÊTES
// ============================================

api.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync("access_token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

// ============================================
// INTERCEPTEUR DES RÉPONSES
// ============================================

api.interceptors.response.use(
  (response) => response,

  async (error: unknown) => {
    if (!axios.isAxiosError(error)) {
      return Promise.reject(error);
    }

    const originalRequest = error.config as
      | (InternalAxiosRequestConfig & {
          _retry?: boolean;
        })
      | undefined;

    if (!originalRequest || error.response?.status !== 401) {
      return Promise.reject(error);
    }

    const url = originalRequest.url ?? "";

    // Ne pas renouveler sur les routes d'authentification
    if (
      url.includes("/auth/login") ||
      url.includes("/auth/refresh") ||
      url.includes("/auth/logout")
    ) {
      return Promise.reject(error);
    }

    // Empêcher les tentatives infinies
    if (originalRequest._retry) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      // Mutualiser le renouvellement entre les requêtes
      if (!refreshPromise) {
        refreshPromise = refreshAccessToken().finally(() => {
          refreshPromise = null;
        });
      }

      const newAccessToken = await refreshPromise;

      // Réessayer la requête avec le nouveau token
      originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;

      return api(originalRequest);
    } catch (refreshError: unknown) {
      // Effacer la session uniquement si le Refresh Token
      // est refusé ou s'il est absent.
      const isUnauthorized =
        axios.isAxiosError(refreshError) &&
        refreshError.response?.status === 401;

      const isMissingRefreshToken =
        refreshError instanceof Error &&
        refreshError.message === "Refresh Token absent.";

      if (isUnauthorized || isMissingRefreshToken) {
        await clearLocalSession();
      }

      // En cas de panne réseau ou serveur (500, etc.),
      // conserver les tokens pour une prochaine tentative.
      return Promise.reject(refreshError);
    }
  },
);
