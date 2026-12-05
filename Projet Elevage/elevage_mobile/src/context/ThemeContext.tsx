import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import AsyncStorage from "@react-native-async-storage/async-storage";
import { useColorScheme } from "react-native";

export type ThemeMode = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

export interface ThemeColors {
  background: string;
  white: string;
  surface: string;
  card: string;
  primary: string;
  primaryLight: string;
  text: string;
  secondary: string;
  border: string;
  green: string;
  orange: string;
  red: string;
  inputBackground: string;
  placeholder: string;
  overlay: string;
}

const STORAGE_KEY = "@elevage_app_theme";

const lightColors: ThemeColors = {
  background: "#F7F4F1",
  white: "#FFFFFF",
  surface: "#FFFFFF",
  card: "#FFFFFF",
  primary: "#C97965",
  primaryLight: "#F9E8E3",
  text: "#292524",
  secondary: "#89817D",
  border: "#EAE4DF",
  green: "#648B69",
  orange: "#D69A55",
  red: "#C65353",
  inputBackground: "#FEFDFC",
  placeholder: "#AAA19B",
  overlay: "rgba(0, 0, 0, 0.35)",
};

const darkColors: ThemeColors = {
  background: "#151413",
  white: "#211F1D",
  surface: "#211F1D",
  card: "#292623",
  primary: "#D58A75",
  primaryLight: "#432D27",
  text: "#F5F0EC",
  secondary: "#B0A69F",
  border: "#3B3632",
  green: "#8CB894",
  orange: "#E4AD6B",
  red: "#E07878",
  inputBackground: "#292623",
  placeholder: "#918780",
  overlay: "rgba(0, 0, 0, 0.60)",
};

interface ThemeContextValue {
  themeMode: ThemeMode;
  theme: ResolvedTheme;
  colors: ThemeColors;
  isThemeLoaded: boolean;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

interface ThemeProviderProps {
  children: ReactNode;
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  const systemColorScheme = useColorScheme();

  const [themeMode, setThemeModeState] = useState<ThemeMode>("system");
  const [isThemeLoaded, setIsThemeLoaded] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const loadTheme = async () => {
      try {
        const savedTheme = await AsyncStorage.getItem(STORAGE_KEY);

        if (
          isMounted &&
          (savedTheme === "light" ||
            savedTheme === "dark" ||
            savedTheme === "system")
        ) {
          setThemeModeState(savedTheme);
        }
      } catch (error) {
        console.warn("Impossible de charger le thème :", error);
      } finally {
        if (isMounted) {
          setIsThemeLoaded(true);
        }
      }
    };

    loadTheme();

    return () => {
      isMounted = false;
    };
  }, []);

  const setThemeMode = useCallback(async (mode: ThemeMode) => {
    setThemeModeState(mode);

    try {
      await AsyncStorage.setItem(STORAGE_KEY, mode);
    } catch (error) {
      console.warn("Impossible de sauvegarder le thème :", error);
    }
  }, []);

  const theme: ResolvedTheme =
    themeMode === "system"
      ? systemColorScheme === "dark"
        ? "dark"
        : "light"
      : themeMode;

  const colors = theme === "dark" ? darkColors : lightColors;

  const value = useMemo(
    () => ({
      themeMode,
      theme,
      colors,
      isThemeLoaded,
      setThemeMode,
    }),
    [themeMode, theme, colors, isThemeLoaded, setThemeMode],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error("useTheme doit être utilisé dans un ThemeProvider.");
  }

  return context;
}
