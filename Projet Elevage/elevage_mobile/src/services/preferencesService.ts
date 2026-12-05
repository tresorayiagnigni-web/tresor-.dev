import AsyncStorage from "@react-native-async-storage/async-storage";

const KEYS = {
  THEME: "@elevage_plus_theme",
  USER: "@elevage_plus_user",
  FIRST_LAUNCH: "@elevage_plus_first_launch",
  LAST_SELECTED_FARM: "@elevage_plus_last_selected_farm_id",
};

export const preferencesService = {
  // Enregistrer une préférence
  async setPreference(key: string, value: string): Promise<void> {
    await AsyncStorage.setItem(key, value);
  },

  // Lire une préférence
  async getPreference(key: string): Promise<string | null> {
    return AsyncStorage.getItem(key);
  },

  // Supprimer une préférence
  async removePreference(key: string): Promise<void> {
    await AsyncStorage.removeItem(key);
  },

  // Thème
  async saveTheme(theme: "light" | "dark" | "system"): Promise<void> {
    await AsyncStorage.setItem(KEYS.THEME, theme);
  },

  async getTheme(): Promise<"light" | "dark" | "system"> {
    const theme = await AsyncStorage.getItem(KEYS.THEME);

    if (theme === "light" || theme === "dark" || theme === "system") {
      return theme;
    }

    return "system";
  },

  // Dernière exploitation sélectionnée
  async saveLastSelectedFarm(farmId: number | string): Promise<void> {
    await AsyncStorage.setItem(
      KEYS.LAST_SELECTED_FARM,
      String(farmId)
    );
  },

  async getLastSelectedFarm(): Promise<string | null> {
    return AsyncStorage.getItem(KEYS.LAST_SELECTED_FARM);
  },

  async clearLastSelectedFarm(): Promise<void> {
    await AsyncStorage.removeItem(KEYS.LAST_SELECTED_FARM);
  },

  // Première ouverture
  async isFirstLaunch(): Promise<boolean> {
    const value = await AsyncStorage.getItem(KEYS.FIRST_LAUNCH);
    return value === null;
  },

  async markAppLaunched(): Promise<void> {
    await AsyncStorage.setItem(KEYS.FIRST_LAUNCH, "false");
  },

  // Clés disponibles
  KEYS,
};