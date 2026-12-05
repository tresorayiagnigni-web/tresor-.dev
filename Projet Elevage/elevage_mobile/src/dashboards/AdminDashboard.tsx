import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  Animated,
  Easing,
  View,
  Text,
  Image,
  ImageBackground,
  ImageSourcePropType,
  Pressable,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Dimensions,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";

import Svg, {
  Circle,
  Ellipse,
  G,
  Line,
  Path,
  Polygon,
  Rect,
} from "react-native-svg";

import EmployeesScreen from "../screens/admin/EmployeesScreen";
import BandesScreen from "../screens/shared/BandesScreen";
import FarmsScreen from "../screens/shared/FarmsScreen";
import EffectifsScreen from "../screens/admin/EffectifsScreen";
import ProductionScreen from "../screens/admin/ProductionScreen";
import InventoryScreen from "../screens/admin/InventoryScreen";
import StockScreen from "../screens/admin/StockScreen";
import FeedingScreen from "../screens/admin/FeedingScreen";
import ReportsScreen from "../screens/admin/ReportsScreen";
import SettingsScreen from "../screens/admin/SettingsScreen";

import { getBandes, Bande } from "../services/bandeService";
import { getBandRecords, BandRecord } from "../services/bandRecordService";
import { preferencesService } from "../services/preferencesService";
import { getFarms, Farm } from "../services/farmService";

const COLORS = {
  background: "#EDE3DD",
  white: "#FFFFFF",
  primary: "#F26B1D",
  primaryLight: "#FCE5D4",
  dark: "#8B3A0F",
  text: "#5A2A0F",
  secondary: "#A08675",
  border: "#E6D8CE",
  green: "#648B69",
  orange: "#F59A4B",
  red: "#E03A2F",
};

const PHOTOS: Partial<Record<string, ImageSourcePropType>> = {};
const WELCOME_BG = require("../../assets/farm-welcome-bg.png");

const { width: SCREEN_WIDTH } = Dimensions.get("window");

interface Props {
  user?: {
    nom?: string;
    email?: string;
    role?: string;
  };
  onLogout?: () => void;
}

type MenuItem = {
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
};

type DailyProduction = {
  date: string;
  label: string;
  fullLabel: string;
  total: number;
};

type ArtName = "hen" | "egg" | "basket" | "wheat" | "barn" | "box" | "chart";

const menuItems: MenuItem[] = [
  { title: "Tableau de bord", icon: "grid-outline" },
  { title: "Effectifs", icon: "people-outline" },
  { title: "Production", icon: "egg-outline" },
  { title: "Alimentation", icon: "leaf-outline" },
  { title: "Stock", icon: "cube-outline" },
  { title: "Inventaire", icon: "clipboard-outline" },
  { title: "Gestion des employés", icon: "people-circle-outline" },
  { title: "Exploitations", icon: "business-outline" },
  { title: "Rapports", icon: "bar-chart-outline" },
  { title: "Bandes de poulettes", icon: "layers-outline" },
];

const moduleEmojis: Record<string, string> = {
  Effectifs: "🐔",
  Production: "🥚",
  Alimentation: "🌾",
  Stock: "📦",
  Inventaire: "📋",
  "Gestion des employés": "👩‍🌾",
  Exploitations: "🏡",
  Rapports: "📊",
  "Bandes de poulettes": "🐥",
};

const shortcuts: {
  title: string;
  description: string;
  art: ArtName;
  artSmall: ArtName;
  tint: string;
  badge: string;
}[] = [
  {
    title: "Production",
    description: "Saisir les alvéoles collectées du jour",
    art: "basket",
    artSmall: "egg",
    tint: COLORS.primaryLight,
    badge: "Quotidien",
  },
  {
    title: "Alimentation",
    description: "Suivre la consommation d'aliment",
    art: "wheat",
    artSmall: "hen",
    tint: "#EAF1EA",
    badge: "Essentiel",
  },
  {
    title: "Stock",
    description: "Contrôler vos entrées et sorties",
    art: "box",
    artSmall: "egg",
    tint: "#FAD7BC",
    badge: "Stock",
  },
  {
    title: "Rapports",
    description: "Analyser les performances de l'élevage",
    art: "chart",
    artSmall: "hen",
    tint: COLORS.primaryLight,
    badge: "Analyse",
  },
];

const quickActions: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  section: string;
}[] = [
  { label: "Saisir la production", icon: "egg-outline", section: "Production" },
  { label: "Alimentation", icon: "leaf-outline", section: "Alimentation" },
  { label: "Stock", icon: "cube-outline", section: "Stock" },
];

// ======================================================
// OUTILS
// ======================================================

const getLocalDateKey = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const formatNumber = (value: number): string => {
  return value.toLocaleString("fr-FR", {
    maximumFractionDigits: 2,
  });
};

const getBandId = (record: BandRecord): number | undefined => {
  const id = record.bandId ?? record.band?.id;

  return id !== undefined && id !== null ? Number(id) : undefined;
};

const getProduction = (record: BandRecord): number | null => {
  const value = record.alveoles_collectees;

  if (value === null || value === undefined) {
    return null;
  }

  const numberValue = Number(value);

  return Number.isFinite(numberValue) && numberValue >= 0 ? numberValue : null;
};

const getGreeting = (hour: number): string => {
  if (hour < 12) return "Bonjour";
  if (hour < 18) return "Bon après-midi";
  return "Bonsoir";
};

// ======================================================
// ILLUSTRATIONS VECTORIELLES
// ======================================================

const Art = ({ name, size = 100 }: { name: ArtName; size?: number }) => {
  const props = { width: size, height: size, viewBox: "0 0 120 120" };

  switch (name) {
    case "hen":
      return (
        <Svg {...props}>
          <Path
            d="M20 60 C4 52 6 30 22 28 C20 42 28 50 38 55 Z"
            fill="#E07B2E"
          />
          <Ellipse cx="58" cy="72" rx="34" ry="29" fill="#F59A4B" />
          <Ellipse cx="52" cy="75" rx="18" ry="12" fill="#E07B2E" />
          <Circle cx="86" cy="44" r="17" fill="#F59A4B" />
          <Circle cx="80" cy="27" r="5.5" fill="#E03A2F" />
          <Circle cx="87" cy="24" r="6" fill="#E03A2F" />
          <Circle cx="94" cy="28" r="5" fill="#E03A2F" />
          <Polygon points="100,42 114,47 100,52" fill="#FFC94D" />
          <Ellipse cx="98" cy="58" rx="4" ry="6" fill="#E03A2F" />
          <Circle cx="91" cy="41" r="2.6" fill="#5A2A0F" />
          <Line
            x1="52"
            y1="98"
            x2="52"
            y2="114"
            stroke="#FFC94D"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <Line
            x1="68"
            y1="98"
            x2="68"
            y2="114"
            stroke="#FFC94D"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </Svg>
      );

    case "egg":
      return (
        <Svg {...props}>
          <Ellipse cx="60" cy="68" rx="31" ry="40" fill="#FFF3E6" />
          <Ellipse
            cx="60"
            cy="68"
            rx="31"
            ry="40"
            fill="none"
            stroke="#F5CBA7"
            strokeWidth="3"
          />
          <Ellipse
            cx="48"
            cy="52"
            rx="7"
            ry="12"
            fill="#FFFFFF"
            opacity={0.8}
          />
        </Svg>
      );

    case "basket":
      return (
        <Svg {...props}>
          <Ellipse
            cx="36"
            cy="58"
            rx="15"
            ry="19"
            fill="#FFF3E6"
            stroke="#F5CBA7"
            strokeWidth="2"
          />
          <Ellipse
            cx="60"
            cy="52"
            rx="15"
            ry="19"
            fill="#FFF3E6"
            stroke="#F5CBA7"
            strokeWidth="2"
          />
          <Ellipse
            cx="84"
            cy="58"
            rx="15"
            ry="19"
            fill="#FFF3E6"
            stroke="#F5CBA7"
            strokeWidth="2"
          />
          <Path
            d="M14 68 L106 68 L96 106 Q95 111 89 111 L31 111 Q25 111 24 106 Z"
            fill="#C98B52"
          />
          <Line
            x1="30"
            y1="76"
            x2="34"
            y2="108"
            stroke="#B07440"
            strokeWidth="3"
          />
          <Line
            x1="50"
            y1="76"
            x2="51"
            y2="108"
            stroke="#B07440"
            strokeWidth="3"
          />
          <Line
            x1="70"
            y1="76"
            x2="69"
            y2="108"
            stroke="#B07440"
            strokeWidth="3"
          />
          <Line
            x1="90"
            y1="76"
            x2="86"
            y2="108"
            stroke="#B07440"
            strokeWidth="3"
          />
          <Rect x="10" y="63" width="100" height="10" rx="5" fill="#B07440" />
        </Svg>
      );

    case "wheat":
      return (
        <Svg {...props}>
          <Line
            x1="60"
            y1="112"
            x2="60"
            y2="30"
            stroke="#C99A3B"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <Ellipse cx="60" cy="22" rx="6" ry="12" fill="#E5B94E" />
          <Ellipse
            cx="49"
            cy="44"
            rx="6"
            ry="12"
            fill="#E5B94E"
            rotation={-28}
            origin="49, 44"
          />
          <Ellipse
            cx="71"
            cy="44"
            rx="6"
            ry="12"
            fill="#E5B94E"
            rotation={28}
            origin="71, 44"
          />
          <Ellipse
            cx="49"
            cy="64"
            rx="6"
            ry="12"
            fill="#E5B94E"
            rotation={-28}
            origin="49, 64"
          />
          <Ellipse
            cx="71"
            cy="64"
            rx="6"
            ry="12"
            fill="#E5B94E"
            rotation={28}
            origin="71, 64"
          />
          <Ellipse
            cx="49"
            cy="84"
            rx="6"
            ry="12"
            fill="#E5B94E"
            rotation={-28}
            origin="49, 84"
          />
          <Ellipse
            cx="71"
            cy="84"
            rx="6"
            ry="12"
            fill="#E5B94E"
            rotation={28}
            origin="71, 84"
          />
        </Svg>
      );

    case "barn":
      return (
        <Svg {...props}>
          <Polygon points="8,54 60,14 112,54" fill="#8B3A0F" />
          <Rect x="20" y="52" width="80" height="56" fill="#F26B1D" />
          <Rect x="46" y="70" width="28" height="38" fill="#FCE5D4" />
          <Line
            x1="46"
            y1="70"
            x2="74"
            y2="108"
            stroke="#F26B1D"
            strokeWidth="3"
          />
          <Line
            x1="74"
            y1="70"
            x2="46"
            y2="108"
            stroke="#F26B1D"
            strokeWidth="3"
          />
          <Circle cx="60" cy="40" r="6" fill="#FCE5D4" />
        </Svg>
      );

    case "box":
      return (
        <Svg {...props}>
          <Rect x="18" y="40" width="84" height="66" rx="6" fill="#D9A066" />
          <Rect x="18" y="40" width="84" height="16" rx="6" fill="#C98B52" />
          <Rect x="52" y="40" width="16" height="34" fill="#F5DEB3" />
          <Line
            x1="30"
            y1="86"
            x2="46"
            y2="86"
            stroke="#B07440"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <Line
            x1="30"
            y1="94"
            x2="40"
            y2="94"
            stroke="#B07440"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </Svg>
      );

    case "chart":
      return (
        <Svg {...props}>
          <Rect x="18" y="68" width="18" height="36" rx="5" fill="#F59A4B" />
          <Rect x="44" y="48" width="18" height="56" rx="5" fill="#F26B1D" />
          <Rect x="70" y="30" width="18" height="74" rx="5" fill="#8B3A0F" />
          <Line
            x1="12"
            y1="108"
            x2="104"
            y2="108"
            stroke="#A08675"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <G>
            <Path
              d="M20 52 L52 34 L78 18"
              stroke="#648B69"
              strokeWidth="4"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Circle cx="78" cy="18" r="5" fill="#648B69" />
          </G>
        </Svg>
      );

    default:
      return null;
  }
};

// Photo réelle si fournie, sinon illustration vectorielle.
const Visual = ({
  photo,
  art,
  size,
  cover = false,
}: {
  photo?: ImageSourcePropType;
  art: ArtName;
  size: number;
  cover?: boolean;
}) => {
  const [failed, setFailed] = useState(false);

  if (photo && !failed) {
    return (
      <Image
        source={photo}
        style={cover ? StyleSheet.absoluteFill : { width: size, height: size }}
        resizeMode={cover ? "cover" : "contain"}
        onError={() => setFailed(true)}
      />
    );
  }

  return <Art name={art} size={size} />;
};

// ======================================================
// COMPOSANTS ANIMÉS
// ======================================================

// Élément qui flotte doucement.
const Floating = ({
  children,
  style,
  amplitude = 6,
  duration = 2200,
  delay = 0,
}: {
  children: React.ReactNode;
  style?: any;
  amplitude?: number;
  duration?: number;
  delay?: number;
}) => {
  const value = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(value, {
          toValue: 1,
          duration,
          delay,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(value, {
          toValue: 0,
          duration,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );

    loop.start();

    return () => loop.stop();
  }, [value, duration, delay]);

  const translateY = value.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -amplitude],
  });

  return (
    <Animated.View style={[style, { transform: [{ translateY }] }]}>
      {children}
    </Animated.View>
  );
};

// Carte : apparition progressive + effet d'appui.
const Interactive = ({
  children,
  style,
  layoutStyle,
  onPress,
  delay = 0,
}: {
  children: React.ReactNode;
  style?: any;
  layoutStyle?: any;
  onPress?: () => void;
  delay?: number;
}) => {
  const enter = useRef(new Animated.Value(0)).current;
  const press = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.timing(enter, {
      toValue: 1,
      duration: 520,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [enter, delay]);

  const translateY = enter.interpolate({
    inputRange: [0, 1],
    outputRange: [26, 0],
  });

  return (
    <Pressable
      style={layoutStyle}
      disabled={!onPress}
      onPress={onPress}
      onPressIn={() =>
        Animated.spring(press, {
          toValue: 0.96,
          speed: 40,
          bounciness: 0,
          useNativeDriver: true,
        }).start()
      }
      onPressOut={() =>
        Animated.spring(press, {
          toValue: 1,
          speed: 20,
          bounciness: 10,
          useNativeDriver: true,
        }).start()
      }
    >
      <Animated.View
        style={[
          style,
          {
            opacity: enter,
            transform: [{ translateY }, { scale: press }],
          },
        ]}
      >
        {children}
      </Animated.View>
    </Pressable>
  );
};

// Nombre qui défile jusqu'à sa valeur.
const CountUp = ({ value, style }: { value: number; style?: any }) => {
  const anim = useRef(new Animated.Value(0)).current;
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    anim.setValue(0);

    const id = anim.addListener(({ value: v }) => setDisplay(v));

    Animated.timing(anim, {
      toValue: value,
      duration: 900,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();

    return () => anim.removeListener(id);
  }, [value, anim]);

  const shown = Number.isInteger(value) ? Math.round(display) : display;

  return <Text style={style}>{formatNumber(shown)}</Text>;
};

// Barre verticale qui "pousse".
const GrowBar = ({ target, style }: { target: number; style?: any }) => {
  const height = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(height, {
      toValue: target,
      duration: 650,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [target, height]);

  return <Animated.View style={[style, { height }]} />;
};

// Barre de progression horizontale animée.
const GrowProgress = ({ percent, style }: { percent: number; style?: any }) => {
  const width = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(width, {
      toValue: Math.min(100, Math.max(0, percent)),
      duration: 800,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [percent, width]);

  return (
    <Animated.View
      style={[
        style,
        {
          width: width.interpolate({
            inputRange: [0, 100],
            outputRange: ["0%", "100%"],
          }),
        },
      ]}
    />
  );
};

// Bloc "squelette" pendant le chargement.
const SkeletonBlock = ({ style }: { style?: any }) => {
  const opacity = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 700,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.45,
          duration: 700,
          useNativeDriver: true,
        }),
      ]),
    );

    loop.start();

    return () => loop.stop();
  }, [opacity]);

  return <Animated.View style={[style, { opacity }]} />;
};

// Point "en direct" qui pulse.
const LiveDot = () => {
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(scale, {
          toValue: 1.9,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.timing(scale, {
          toValue: 1,
          duration: 900,
          useNativeDriver: true,
        }),
      ]),
    );

    loop.start();

    return () => loop.stop();
  }, [scale]);

  return (
    <View style={styles.liveDotWrap}>
      <Animated.View
        style={[styles.liveDotHalo, { transform: [{ scale }], opacity: 0.35 }]}
      />
      <View style={styles.liveDot} />
    </View>
  );
};

export default function AdminDashboard({ user, onLogout }: Props) {
  const [sidebarVisible, setSidebarVisible] = useState(false);

  // Gestion de la page d'accueil et de l'exploitation sélectionnée
  const [farms, setFarms] = useState<Farm[]>([]);
  const [selectedFarm, setSelectedFarm] = useState<Farm | null>(null);
  const [farmsLoading, setFarmsLoading] = useState(true);
  const [farmsError, setFarmsError] = useState<string | null>(null);

  const [activeSection, setActiveSection] = useState("Tableau de bord");
  const screenPreferenceKey = `@elevage_plus_last_screen_ADMIN_${
    user?.email?.trim().toLowerCase() || "default"
  }`;

  useEffect(() => {
    let cancelled = false;

    const loadFarms = async () => {
      try {
        setFarmsLoading(true);
        setFarmsError(null);

        const data = await getFarms();
        const exploitationsActives = data.filter((farm) =>
          Boolean(farm.status),
        );

        if (cancelled) return;

        setFarms(exploitationsActives);

        if (exploitationsActives.length <= 1) {
          setSelectedFarm(exploitationsActives[0] ?? null);
        } else {
          setSelectedFarm(null);
        }
      } catch (error) {
        console.error("Erreur chargement exploitations :", error);

        if (!cancelled) {
          setFarmsError(
            "Impossible de récupérer vos exploitations. Vérifiez votre connexion.",
          );
        }
      } finally {
        if (!cancelled) {
          setFarmsLoading(false);
        }
      }
    };

    loadFarms();

    return () => {
      cancelled = true;
    };
  }, []);

  const [bandes, setBandes] = useState<Bande[]>([]);
  const [records, setRecords] = useState<BandRecord[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  // Interactions
  const [chartDays, setChartDays] = useState<7 | 14>(7);
  const [selectedBar, setSelectedBar] = useState<string | null>(null);
  const [fabOpen, setFabOpen] = useState(false);

  const scrollY = useRef(new Animated.Value(0)).current;
  const fabAnim = useRef(new Animated.Value(0)).current;

  // Charger les données depuis le backend.
  const loadDashboardData = useCallback(async () => {
    try {
      setError(null);

      if (!selectedFarm) {
        return;
      }

      const [bandesData, recordsData] = await Promise.all([
        getBandes(selectedFarm.id),
        getBandRecords(selectedFarm.id),
      ]);

      setBandes(bandesData);
      setRecords(recordsData);
      setLastUpdated(new Date());
    } catch (err) {
      console.error("Erreur chargement tableau de bord ADMIN :", err);

      setError(
        "Impossible de charger les statistiques. Vérifiez votre connexion.",
      );
    }
  }, [selectedFarm]);

  useEffect(() => {
    if (!selectedFarm) {
      setBandes([]);
      setRecords([]);
      setLoading(false);
      return;
    }

    const initialize = async () => {
      setLoading(true);
      await loadDashboardData();
      setLoading(false);
    };

    initialize();
  }, [selectedFarm, loadDashboardData]);

  // Actualisation manuelle.
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadDashboardData();
    setRefreshing(false);
  }, [loadDashboardData]);

  // Dates de référence.
  const today = new Date();
  const todayKey = getLocalDateKey(today);

  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const yesterdayKey = getLocalDateKey(yesterday);

  // Début de semaine : lundi.
  const monday = new Date(today);
  const dayOfWeek = monday.getDay();

  const daysSinceMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;

  monday.setDate(monday.getDate() - daysSinceMonday);

  const mondayKey = getLocalDateKey(monday);

  // Bandes actuellement en croissance.
  const activeBands = useMemo(
    () => bandes.filter((band) => band.status === "CROISSANCE"),
    [bandes],
  );

  // Effectif actuel : dernier relevé de chaque bande active.
  const totalEffectif = useMemo(() => {
    return activeBands.reduce((total, band) => {
      const bandRecords = records
        .filter((record) => getBandId(record) === band.id)
        .sort((a, b) => {
          const dateComparison = b.date_releve.localeCompare(a.date_releve);

          if (dateComparison !== 0) {
            return dateComparison;
          }

          return b.id - a.id;
        });

      const latestRecord = bandRecords[0];

      const effectif = latestRecord
        ? Number(latestRecord.effectif_restant)
        : Number(band.effectif_initial);

      return total + (Number.isFinite(effectif) && effectif > 0 ? effectif : 0);
    }, 0);
  }, [activeBands, records]);

  const todayRecords = useMemo(
    () =>
      records.filter((record) => record.date_releve.slice(0, 10) === todayKey),
    [records, todayKey],
  );

  const yesterdayRecords = useMemo(
    () =>
      records.filter(
        (record) => record.date_releve.slice(0, 10) === yesterdayKey,
      ),
    [records, yesterdayKey],
  );

  const todayProduction = useMemo(() => {
    return todayRecords.reduce((total, record) => {
      const production = getProduction(record);

      return total + (production ?? 0);
    }, 0);
  }, [todayRecords]);

  const yesterdayProduction = useMemo(() => {
    return yesterdayRecords.reduce((total, record) => {
      const production = getProduction(record);

      return total + (production ?? 0);
    }, 0);
  }, [yesterdayRecords]);

  // Comparaison sur les mêmes bandes uniquement.
  const productionComparison = useMemo(() => {
    const yesterdayMap = new Map<number, number>();

    yesterdayRecords.forEach((record) => {
      const bandId = getBandId(record);
      const production = getProduction(record);

      if (bandId !== undefined && production !== null) {
        yesterdayMap.set(bandId, production);
      }
    });

    let todayTotal = 0;
    let yesterdayTotal = 0;
    let comparedBands = 0;

    todayRecords.forEach((record) => {
      const bandId = getBandId(record);
      const production = getProduction(record);

      if (
        bandId === undefined ||
        production === null ||
        !yesterdayMap.has(bandId)
      ) {
        return;
      }

      todayTotal += production;
      yesterdayTotal += yesterdayMap.get(bandId)!;
      comparedBands += 1;
    });

    return {
      today: todayTotal,
      yesterday: yesterdayTotal,
      difference: todayTotal - yesterdayTotal,
      comparedBands,
    };
  }, [todayRecords, yesterdayRecords]);

  // Production hebdomadaire : lundi jusqu'à aujourd'hui.
  const weeklyProduction = useMemo(() => {
    return records.reduce((total, record) => {
      const date = record.date_releve.slice(0, 10);

      if (date < mondayKey || date > todayKey) {
        return total;
      }

      const production = getProduction(record);

      return total + (production ?? 0);
    }, 0);
  }, [records, mondayKey, todayKey]);

  // Production du jour par bande.
  const productionByBand = useMemo(() => {
    return activeBands
      .map((band) => {
        const bandProduction = todayRecords
          .filter((record) => getBandId(record) === band.id)
          .reduce((total, record) => {
            const production = getProduction(record);

            return total + (production ?? 0);
          }, 0);

        const hasRecord = todayRecords.some(
          (record) =>
            getBandId(record) === band.id && getProduction(record) !== null,
        );

        return {
          id: band.id,
          nom: band.nom,
          production: bandProduction,
          hasRecord,
        };
      })
      .filter((band) => band.hasRecord)
      .sort((a, b) => b.production - a.production);
  }, [activeBands, todayRecords]);

  // Graphique : 7 ou 14 derniers jours.
  const chartData = useMemo<DailyProduction[]>(() => {
    const result: DailyProduction[] = [];

    for (let i = chartDays - 1; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);

      const dateKey = getLocalDateKey(date);

      const total = records
        .filter((record) => record.date_releve.slice(0, 10) === dateKey)
        .reduce((sum, record) => {
          const production = getProduction(record);

          return sum + (production ?? 0);
        }, 0);

      result.push({
        date: dateKey,
        label:
          chartDays === 7
            ? date.toLocaleDateString("fr-FR", { weekday: "short" })
            : String(date.getDate()),
        fullLabel: date.toLocaleDateString("fr-FR", {
          weekday: "long",
          day: "2-digit",
          month: "long",
        }),
        total,
      });
    }

    return result;
  }, [records, todayKey, chartDays]);

  const maxChartValue = Math.max(...chartData.map((item) => item.total), 1);
  const chartTotal = chartData.reduce((sum, item) => sum + item.total, 0);
  const selectedDay = chartData.find((item) => item.date === selectedBar);

  const initials =
    user?.nom
      ?.trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0))
      .join("")
      .toUpperCase() || "AD";

  const selectSection = (section: string) => {
    setActiveSection(section);
    setSidebarVisible(false);

    if (fabOpen) {
      setFabOpen(false);
      fabAnim.setValue(0);
    }

    void preferencesService
      .setPreference(screenPreferenceKey, section)
      .catch((error) => {
        console.log("Erreur sauvegarde dernière rubrique ADMIN :", error);
      });
  };

  // Sélectionner une exploitation
  const selectFarm = (farm: Farm) => {
    setSelectedFarm(farm);
    setActiveSection("Tableau de bord");
    setSidebarVisible(false);
    setFabOpen(false);

    // Effacer immédiatement les anciennes données
    setBandes([]);
    setRecords([]);

    setLoading(true);
    setError(null);
    setLastUpdated(null);
  };

  const toggleFab = () => {
    const next = !fabOpen;

    setFabOpen(next);

    Animated.spring(fabAnim, {
      toValue: next ? 1 : 0,
      friction: 7,
      tension: 70,
      useNativeDriver: true,
    }).start();
  };

  // Cartes de statistiques (chacune ouvre la rubrique correspondante).
  const stats = [
    {
      title: "Sujets Restants",
      value: totalEffectif,
      detail: "Sujets dans les bandes actives",
      icon: "people-outline" as const,
      emoji: "🐔",
      color: COLORS.primary,
      section: "Effectifs",
    },
    {
      title: "Production en Oeufs",
      value: todayProduction,
      detail: "Alvéoles collectées aujourd'hui",
      icon: "nutrition-outline" as const,
      emoji: "🥚",
      color: COLORS.orange,
      section: "Production",
    },
    {
      title: "Bandes actives",
      value: activeBands.length,
      detail: "Bandes en croissance",
      icon: "layers-outline" as const,
      emoji: "🐥",
      color: COLORS.green,
      section: "Bandes de poulettes",
    },
    {
      title: "Relevés du jour",
      value: todayRecords.length,
      detail: "Fiches journalières enregistrées",
      icon: "clipboard-outline" as const,
      emoji: "📋",
      color: COLORS.primary,
      section: "Rapports",
    },
  ];

  // Carte de comparaison.
  const renderComparison = () => {
    if (productionComparison.comparedBands === 0) {
      return (
        <Text style={styles.comparisonDescription}>
          Pas encore assez de données pour comparer les mêmes bandes avec la
          veille.
        </Text>
      );
    }

    const difference = productionComparison.difference;

    const isPositive = difference > 0;
    const isNegative = difference < 0;

    const color = isPositive
      ? COLORS.green
      : isNegative
        ? COLORS.red
        : COLORS.secondary;

    const icon = isPositive
      ? "trending-up-outline"
      : isNegative
        ? "trending-down-outline"
        : "remove-outline";

    const label = isPositive
      ? "En hausse"
      : isNegative
        ? "En baisse"
        : "Stable";

    return (
      <View style={styles.comparisonResult}>
        <View
          style={[styles.comparisonIcon, { backgroundColor: `${color}18` }]}
        >
          <Ionicons name={icon} size={22} color={color} />
        </View>

        <View style={{ flex: 1 }}>
          <Text style={[styles.comparisonValue, { color }]}>
            {difference > 0 ? "+" : ""}
            {formatNumber(difference)} alvéoles
          </Text>

          <Text style={styles.comparisonDescription}>
            {label} · {productionComparison.comparedBands} bande(s) comparée(s)
          </Text>
        </View>
      </View>
    );
  };

  // Carte "À savoir" calculée à partir des données.
  const renderInsight = () => {
    if (loading || error) return null;

    let emoji = "✅";
    let title = "Tout est à jour";
    let text = "Les relevés du jour sont enregistrés. Beau travail !";
    let action: { label: string; section: string } | null = null;

    if (todayRecords.length === 0) {
      emoji = "📝";
      title = "Production d'aujourd'hui";
      text = "Pensez à consulter la production du jour.";
      action = { label: "Consulter maintenant", section: "Production" };
    } else if (
      productionComparison.comparedBands > 0 &&
      productionComparison.difference < 0
    ) {
      emoji = "⚠️";
      title = "Production en baisse";
      text = `${formatNumber(Math.abs(productionComparison.difference))} alvéole(s) de moins qu'hier. Vérifiez l'alimentation et la santé des bandes.`;
      action = { label: "Voir l'alimentation", section: "Alimentation" };
    } else if (
      productionComparison.comparedBands > 0 &&
      productionComparison.difference > 0
    ) {
      emoji = "🎉";
      title = "Belle dynamique";
      text = `+${formatNumber(productionComparison.difference)} alvéole(s) par rapport à hier sur les mêmes bandes.`;
    }

    return (
      <Interactive style={styles.insightCard} delay={60}>
        <View style={styles.insightEmojiBox}>
          <Text style={styles.insightEmoji}>{emoji}</Text>
        </View>

        <View style={{ flex: 1 }}>
          <Text style={styles.insightTitle}>{title}</Text>
          <Text style={styles.insightText}>{text}</Text>

          {action && (
            <TouchableOpacity
              style={styles.insightButton}
              activeOpacity={0.85}
              onPress={() => selectSection(action!.section)}
            >
              <Text style={styles.insightButtonText}>{action.label}</Text>
              <Ionicons name="arrow-forward" size={13} color={COLORS.white} />
            </TouchableOpacity>
          )}
        </View>
      </Interactive>
    );
  };

  const heroParallax = scrollY.interpolate({
    inputRange: [0, 220],
    outputRange: [0, -26],
    extrapolate: "clamp",
  });

  const renderDashboard = () => (
    <>
      {/* HERO */}
      <View style={styles.hero}>
        <View style={styles.heroCircleLarge} />
        <View style={styles.heroCircleSmall} />

        <View style={styles.heroTop}>
          <View style={styles.heroTextBlock}>
            <Text style={styles.greeting}>
              {getGreeting(today.getHours())}, administrateur 👋
            </Text>

            <Text style={styles.userName} numberOfLines={1}>
              {user?.nom || "Bienvenue sur Elevage+"}
            </Text>

            <Text style={styles.welcomeSubtitle}>
              Voici un aperçu de votre exploitation.
            </Text>
          </View>

          <Animated.View
            style={[
              styles.heroIllustration,
              { transform: [{ translateY: heroParallax }] },
            ]}
          >
            {PHOTOS.hero ? (
              <Visual photo={PHOTOS.hero} art="hen" size={116} />
            ) : (
              <>
                <Floating style={styles.heroBigCircle} amplitude={5}>
                  <Art name="hen" size={84} />
                </Floating>

                <Floating
                  style={styles.heroFloatEgg}
                  amplitude={8}
                  duration={1800}
                  delay={300}
                >
                  <Art name="egg" size={30} />
                </Floating>

                <Floating
                  style={styles.heroFloatWheat}
                  amplitude={7}
                  duration={2500}
                  delay={600}
                >
                  <Art name="wheat" size={30} />
                </Floating>
              </>
            )}
          </Animated.View>
        </View>

        <View style={styles.heroActions}>
          <TouchableOpacity
            style={styles.heroPrimaryButton}
            activeOpacity={0.85}
            onPress={() => selectSection("Production")}
          >
            <Ionicons name="egg-outline" size={17} color={COLORS.white} />
            <Text style={styles.heroPrimaryText}>Voir la production</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.heroSecondaryButton}
            activeOpacity={0.85}
            onPress={() => selectSection("Alimentation")}
          >
            <Ionicons name="leaf-outline" size={17} color={COLORS.primary} />
            <Text style={styles.heroSecondaryText}>Alimentation</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* ÉTAT EN DIRECT */}
      <View style={styles.liveRow}>
        <View style={styles.livePill}>
          <LiveDot />
          <Text style={styles.liveText}>
            En direct
            {lastUpdated
              ? ` · mis à jour à ${lastUpdated.toLocaleTimeString("fr-FR", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}`
              : ""}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.refreshChip}
          activeOpacity={0.8}
          onPress={handleRefresh}
        >
          <Ionicons name="refresh-outline" size={15} color={COLORS.primary} />
          <Text style={styles.refreshChipText}>Actualiser</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Vue d'ensemble</Text>

        <View style={styles.datePill}>
          <Ionicons name="calendar-outline" size={12} color={COLORS.primary} />
          <Text style={styles.today}>
            {today.toLocaleDateString("fr-FR", {
              day: "2-digit",
              month: "long",
              year: "numeric",
            })}
          </Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.statsGrid}>
          {[0, 1, 2, 3].map((index) => (
            <SkeletonBlock key={index} style={styles.skeletonCard} />
          ))}
        </View>
      ) : error ? (
        <View style={styles.errorCard}>
          <Ionicons name="alert-circle-outline" size={30} color={COLORS.red} />

          <Text style={styles.errorText}>{error}</Text>

          <TouchableOpacity style={styles.retryButton} onPress={handleRefresh}>
            <Text style={styles.retryButtonText}>Réessayer</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          {renderInsight()}

          <View style={styles.statsGrid}>
            {stats.map((item, index) => (
              <Interactive
                key={item.title}
                layoutStyle={styles.statLayout}
                style={styles.statCard}
                delay={index * 90}
                onPress={() => selectSection(item.section)}
              >
                <Text style={styles.statWatermark}>{item.emoji}</Text>

                <View style={styles.statTopRow}>
                  <View
                    style={[
                      styles.iconCircle,
                      { backgroundColor: `${item.color}18` },
                    ]}
                  >
                    <Ionicons name={item.icon} size={23} color={item.color} />
                  </View>

                  <Ionicons
                    name="arrow-up-outline"
                    size={15}
                    color={COLORS.secondary}
                    style={{ transform: [{ rotate: "45deg" }] }}
                  />
                </View>

                <CountUp value={item.value} style={styles.statValue} />

                <Text style={styles.statTitle}>{item.title}</Text>

                <Text style={styles.statDetail}>{item.detail}</Text>

                <View
                  style={[styles.statAccent, { backgroundColor: item.color }]}
                />
              </Interactive>
            ))}
          </View>

          {/* COMPARAISON AVEC LA VEILLE */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Évolution de la production</Text>
          </View>

          <Interactive
            style={styles.comparisonCard}
            layoutStyle={styles.cardLayout}
          >
            <View style={styles.comparisonHeader}>
              <Text style={styles.cardTitle}>Aujourd'hui / Hier</Text>

              <View style={styles.cardHeaderIcon}>
                <Ionicons
                  name="analytics-outline"
                  size={19}
                  color={COLORS.primary}
                />
              </View>
            </View>

            <View style={styles.comparisonNumbers}>
              <View style={styles.comparisonColumn}>
                <Text style={styles.smallLabel}>Aujourd'hui</Text>

                <CountUp value={todayProduction} style={styles.largeNumber} />

                <Text style={styles.unitLabel}>alvéoles</Text>
              </View>

              <View style={styles.comparisonDivider} />

              <View style={styles.comparisonColumn}>
                <Text style={styles.smallLabel}>Hier</Text>

                <CountUp
                  value={yesterdayProduction}
                  style={styles.largeNumber}
                />

                <Text style={styles.unitLabel}>alvéoles</Text>
              </View>
            </View>

            <View style={styles.cardDivider} />

            {renderComparison()}
          </Interactive>

          {/* BILAN HEBDOMADAIRE */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Bilan hebdomadaire</Text>
          </View>

          <Interactive
            style={styles.weeklyCard}
            layoutStyle={styles.cardLayout}
            onPress={() => selectSection("Production")}
          >
            <View style={styles.weeklyArt}>
              <Art name="basket" size={92} />
            </View>

            <View style={styles.weeklyHeader}>
              <View style={styles.weeklyIcon}>
                <Ionicons
                  name="calendar-outline"
                  size={23}
                  color={COLORS.primary}
                />
              </View>

              <View style={{ flex: 1 }}>
                <Text style={styles.weeklyTitle}>Production de la semaine</Text>

                <Text style={styles.weeklySubtitle}>Depuis lundi</Text>
              </View>
            </View>

            <CountUp value={weeklyProduction} style={styles.weeklyValue} />

            <Text style={styles.weeklyUnit}>Alvéoles collectées</Text>
          </Interactive>

          {/* GRAPHIQUE INTERACTIF */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Historique de production</Text>
          </View>

          <Interactive style={styles.chartCard} layoutStyle={styles.cardLayout}>
            <View style={styles.chartHeader}>
              <View>
                <Text style={styles.cardTitle}>Alvéoles par jour</Text>
                <Text style={styles.chartTotal}>
                  Total : {formatNumber(chartTotal)} sur {chartDays} jours
                </Text>
              </View>

              <View style={styles.segment}>
                {([7, 14] as const).map((days) => (
                  <TouchableOpacity
                    key={days}
                    style={[
                      styles.segmentItem,
                      chartDays === days && styles.segmentItemActive,
                    ]}
                    activeOpacity={0.85}
                    onPress={() => {
                      setChartDays(days);
                      setSelectedBar(null);
                    }}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        chartDays === days && styles.segmentTextActive,
                      ]}
                    >
                      {days} j
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.tooltip}>
              {selectedDay ? (
                <Text style={styles.tooltipText}>
                  <Text style={styles.tooltipStrong}>
                    {formatNumber(selectedDay.total)} alvéoles
                  </Text>
                  {"  ·  "}
                  {selectedDay.fullLabel}
                </Text>
              ) : (
                <Text style={styles.tooltipHint}>
                  👆 Touchez une barre pour voir le détail du jour
                </Text>
              )}
            </View>

            <View style={styles.chart}>
              {chartData.map((item) => {
                const barHeight =
                  item.total > 0
                    ? Math.max((item.total / maxChartValue) * 120, 6)
                    : 3;

                const isToday = item.date === todayKey;
                const isSelected = item.date === selectedBar;

                return (
                  <TouchableOpacity
                    key={`${chartDays}-${item.date}`}
                    style={styles.chartColumn}
                    activeOpacity={0.7}
                    onPress={() =>
                      setSelectedBar(isSelected ? null : item.date)
                    }
                  >
                    <View style={styles.barContainer}>
                      <GrowBar
                        target={barHeight}
                        style={[
                          styles.chartBar,
                          {
                            backgroundColor: isSelected
                              ? COLORS.dark
                              : isToday
                                ? COLORS.primary
                                : COLORS.orange,
                            opacity: selectedBar && !isSelected ? 0.4 : 1,
                          },
                        ]}
                      />
                    </View>

                    <Text
                      style={[
                        styles.chartLabel,
                        (isToday || isSelected) && styles.chartLabelActive,
                      ]}
                    >
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </Interactive>

          {/* PRODUCTION PAR BANDE */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Production par bande</Text>

            <Text style={styles.today}>Aujourd'hui</Text>
          </View>

          <Interactive
            style={styles.bandProductionCard}
            layoutStyle={styles.cardLayout}
          >
            {productionByBand.length === 0 ? (
              <View style={styles.emptyContainer}>
                <View style={styles.emptyIllustration}>
                  <Art name="hen" size={50} />
                </View>

                <Text style={styles.emptyText}>
                  Aucun relevé de production disponible pour aujourd'hui.
                </Text>

                <TouchableOpacity
                  style={styles.emptyButton}
                  activeOpacity={0.85}
                  onPress={() => selectSection("Production")}
                >
                  <Text style={styles.emptyButtonText}>Saisir un relevé</Text>
                </TouchableOpacity>
              </View>
            ) : (
              productionByBand.map((band, index) => {
                const percentage =
                  todayProduction > 0
                    ? (band.production / todayProduction) * 100
                    : 0;

                return (
                  <View key={band.id}>
                    {index > 0 && <View style={styles.bandDivider} />}

                    <View style={styles.bandProductionRow}>
                      <View style={styles.bandEggIcon}>
                        <Art name="egg" size={30} />
                      </View>

                      <View style={styles.bandProductionInfo}>
                        <View style={styles.bandNameRow}>
                          <Text style={styles.bandName}>{band.nom}</Text>
                          <Text style={styles.bandPercent}>
                            {Math.round(percentage)} %
                          </Text>
                        </View>

                        <View style={styles.progressBackground}>
                          <GrowProgress
                            percent={percentage}
                            style={styles.progressBar}
                          />
                        </View>
                      </View>

                      <Text style={styles.bandProductionValue}>
                        {formatNumber(band.production)}
                      </Text>
                    </View>
                  </View>
                );
              })
            )}
          </Interactive>
        </>
      )}

      {/* RACCOURCIS ILLUSTRÉS */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Accès rapide</Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.shortcutsContent}
        style={styles.shortcutsScroll}
        decelerationRate="fast"
        snapToInterval={246}
      >
        {shortcuts.map((item, index) => (
          <Interactive
            key={item.title}
            style={styles.shortcutCard}
            delay={index * 100}
            onPress={() => selectSection(item.title)}
          >
            <View
              style={[styles.shortcutVisual, { backgroundColor: item.tint }]}
            >
              {PHOTOS[item.title] ? (
                <Visual
                  photo={PHOTOS[item.title]}
                  art={item.art}
                  size={112}
                  cover
                />
              ) : (
                <>
                  <Floating
                    style={styles.shortcutArtSmall}
                    amplitude={5}
                    delay={index * 200}
                  >
                    <Art name={item.artSmall} size={44} />
                  </Floating>

                  <Floating
                    style={styles.shortcutArtMain}
                    amplitude={4}
                    duration={2600}
                  >
                    <Art name={item.art} size={84} />
                  </Floating>
                </>
              )}

              <View style={styles.shortcutBadge}>
                <Text style={styles.shortcutBadgeText}>{item.badge}</Text>
              </View>
            </View>

            <View style={styles.shortcutBody}>
              <Text style={styles.shortcutTitle}>{item.title}</Text>

              <Text style={styles.shortcutDescription} numberOfLines={2}>
                {item.description}
              </Text>

              <View style={styles.shortcutFooter}>
                <View style={styles.shortcutMeta}>
                  <Ionicons
                    name="checkmark-circle-outline"
                    size={14}
                    color={COLORS.green}
                  />
                  <Text style={styles.shortcutMetaText}>Accès direct</Text>
                </View>

                <View style={styles.shortcutButton}>
                  <Text style={styles.shortcutButtonText}>Ouvrir</Text>
                </View>
              </View>
            </View>
          </Interactive>
        ))}
      </ScrollView>

      {/* MODULES DE GESTION */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Gestion de l'exploitation</Text>
      </View>

      <View style={styles.modulesGrid}>
        {menuItems.slice(1).map((item, index) => (
          <Interactive
            key={item.title}
            layoutStyle={styles.moduleLayout}
            style={styles.moduleCard}
            delay={index * 45}
            onPress={() => selectSection(item.title)}
          >
            <View style={styles.moduleIcon}>
              <Text style={styles.moduleEmoji}>
                {moduleEmojis[item.title] || "🐔"}
              </Text>
            </View>

            <Text style={styles.moduleTitle} numberOfLines={2}>
              {item.title}
            </Text>
          </Interactive>
        ))}
      </View>

      {/* BANDEAU ILLUSTRÉ DE FIN */}
      <View style={styles.footerBanner}>
        <View style={styles.footerBannerText}>
          <Text style={styles.footerBannerTitle}>Votre élevage, connecté</Text>
          <Text style={styles.footerBannerSub}>
            Chaque relevé compte : saisissez-les chaque jour pour des
            statistiques fiables.
          </Text>
        </View>

        <Floating amplitude={5}>
          <Art name="barn" size={78} />
        </Floating>
      </View>
    </>
  );

  return (
    <View style={styles.container}>
      {selectedFarm ? <StatusBar style="dark" /> : <StatusBar style="light" />}

      {!farmsLoading &&
      farms.length >= 2 &&
      !selectedFarm &&
      activeSection === "Tableau de bord" ? (
        <ImageBackground
          source={WELCOME_BG}
          style={styles.welcomeBg}
          resizeMode="cover"
        >
          <View style={styles.welcomeOverlay} />

          <View style={styles.welcomeTopBar}>
            <TouchableOpacity
              style={styles.welcomeGlassBtn}
              onPress={() => setSidebarVisible(true)}
              activeOpacity={0.85}
            >
              <Ionicons name="menu-outline" size={24} color="#FFFFFF" />
            </TouchableOpacity>

            <Text style={styles.welcomeBrand}>
              Elevage<Text style={styles.welcomeBrandPlus}>+</Text>
            </Text>

            <View style={styles.welcomeGlassBtn}>
              <Text style={styles.welcomeInitials}>{initials}</Text>
            </View>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.welcomeScroll}
          >
            <View style={styles.welcomeHero}>
              <View style={styles.welcomeLiveBadge}>
                <View style={styles.welcomeLiveDot} />
                <Text style={styles.welcomeLiveText}>
                  Espace administrateur
                </Text>
              </View>

              <Text style={styles.welcomeGreeting}>
                {getGreeting(new Date().getHours())}
                {user?.nom ? "," : ""}
              </Text>
              <Text style={styles.welcomeUserName} numberOfLines={1}>
                {user?.nom || "Bienvenue"}
              </Text>
              <Text style={styles.welcomeSubtitle}>
                Sélectionnez une exploitation pour accéder à son tableau de bord
                et piloter votre élevage en temps réel.
              </Text>
            </View>

            <View style={styles.welcomeSectionGlass}>
              <Ionicons
                name="business-outline"
                size={18}
                color={COLORS.primary}
              />
              <Text style={styles.welcomeSectionTitle}>Mes exploitations</Text>
              {!farmsLoading && !farmsError ? (
                <View style={styles.welcomeCountPill}>
                  <Text style={styles.welcomeCountText}>{farms.length}</Text>
                </View>
              ) : null}
            </View>

            {farmsLoading ? (
              <View style={styles.welcomeStateCard}>
                <ActivityIndicator size="large" color={COLORS.primary} />
                <Text style={styles.welcomeStateText}>
                  Chargement des exploitations...
                </Text>
              </View>
            ) : farmsError ? (
              <View style={styles.welcomeStateCard}>
                <Ionicons
                  name="cloud-offline-outline"
                  size={36}
                  color={COLORS.red}
                />
                <Text style={[styles.welcomeStateText, { color: "#FFE4E0" }]}>
                  {farmsError}
                </Text>
                <TouchableOpacity
                  style={styles.welcomeRetryBtn}
                  activeOpacity={0.9}
                  onPress={() => {
                    setFarmsError(null);
                    setFarmsLoading(true);
                    getFarms()
                      .then((data) =>
                        setFarms(data.filter((farm) => Boolean(farm.status))),
                      )
                      .catch(() =>
                        setFarmsError(
                          "Impossible de charger les exploitations.",
                        ),
                      )
                      .finally(() => setFarmsLoading(false));
                  }}
                >
                  <Text style={styles.welcomeRetryText}>Réessayer</Text>
                </TouchableOpacity>
              </View>
            ) : farms.length === 0 ? (
              <View style={styles.welcomeStateCard}>
                <Ionicons
                  name="business-outline"
                  size={36}
                  color="rgba(255,255,255,0.7)"
                />
                <Text style={styles.welcomeStateTitle}>
                  Aucune exploitation active
                </Text>
                <Text style={styles.welcomeStateText}>
                  Ajoutez ou réactivez une exploitation pour commencer.
                </Text>
              </View>
            ) : (
              farms.map((farm) => (
                <TouchableOpacity
                  key={farm.id}
                  activeOpacity={0.88}
                  onPress={() => selectFarm(farm)}
                  style={styles.welcomeFarmCard}
                >
                  <View style={styles.welcomeFarmIcon}>
                    <Ionicons name="home" size={26} color={COLORS.primary} />
                  </View>

                  <View style={styles.welcomeFarmInfo}>
                    <Text style={styles.welcomeFarmName} numberOfLines={1}>
                      {farm.nom}
                    </Text>
                    <Text style={styles.welcomeFarmMeta} numberOfLines={1}>
                      {farm.localisation || "Localisation non renseignée"}
                    </Text>
                    {farm.responsable ? (
                      <Text
                        style={styles.welcomeFarmMetaSmall}
                        numberOfLines={1}
                      >
                        Responsable · {farm.responsable}
                      </Text>
                    ) : null}
                  </View>

                  <View style={styles.welcomeFarmChevron}>
                    <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
                  </View>
                </TouchableOpacity>
              ))
            )}

            <View style={styles.welcomeFooterGlass}>
              <Ionicons
                name="shield-checkmark"
                size={22}
                color={COLORS.green}
              />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.welcomeFooterTitle}>
                  Données sécurisées
                </Text>
                <Text style={styles.welcomeFooterSub}>
                  Chaque relevé compte pour des statistiques fiables.
                </Text>
              </View>
            </View>

            <Text style={styles.welcomeCopyright}>
              Elevage+ · Gestion intelligente
            </Text>
          </ScrollView>
        </ImageBackground>
      ) : (
        <>
          <Animated.ScrollView
            showsVerticalScrollIndicator={false}
            scrollEventThrottle={16}
            onScroll={Animated.event(
              [{ nativeEvent: { contentOffset: { y: scrollY } } }],
              { useNativeDriver: true },
            )}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                tintColor={COLORS.primary}
                colors={[COLORS.primary]}
              />
            }
          >
            {/* HEADER */}
            <View style={styles.header}>
              <View style={styles.headerLeft}>
                <TouchableOpacity
                  style={styles.menuButton}
                  onPress={() => setSidebarVisible(true)}
                >
                  <Ionicons name="menu-outline" size={27} color={COLORS.text} />
                </TouchableOpacity>

                <View>
                  <Text style={styles.brand}>
                    Elevage<Text style={styles.brandPlus}>+</Text>
                  </Text>
                  <Text style={styles.headerSubtitle}>
                    ESPACE ADMINISTRATEUR
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.profileButton}
                onPress={() => setSidebarVisible(true)}
              >
                <Text style={styles.profileInitials}>{initials}</Text>
              </TouchableOpacity>
            </View>

            {activeSection === "Tableau de bord" ? (
              renderDashboard()
            ) : activeSection === "Gestion des employés" ? (
              <EmployeesScreen />
            ) : activeSection === "Effectifs" ? (
              <EffectifsScreen />
            ) : activeSection === "Production" ? (
              <ProductionScreen records={records} loading={loading} />
            ) : activeSection === "Stock" ? (
              selectedFarm ? (
                <StockScreen farmId={selectedFarm.id} />
              ) : (
                renderDashboard()
              )
            ) : activeSection === "Inventaire" ? (
              selectedFarm ? (
                <InventoryScreen role="ADMIN" farmId={selectedFarm.id} />
              ) : (
                renderDashboard()
              )
            ) : activeSection === "Alimentation" ? (
              selectedFarm ? (
                <FeedingScreen farmId={selectedFarm.id} />
              ) : (
                renderDashboard()
              )
            ) : activeSection === "Rapports" ? (
              selectedFarm ? (
                <ReportsScreen farmId={selectedFarm.id} />
              ) : (
                renderDashboard()
              )
            ) : activeSection === "Exploitations" ? (
              <FarmsScreen />
            ) : activeSection === "Bandes de poulettes" ? (
              selectedFarm ? (
                <BandesScreen role="ADMIN" farmId={selectedFarm.id} />
              ) : (
                <View style={styles.sectionPage}>
                  <Ionicons
                    name="layers-outline"
                    size={42}
                    color={COLORS.primary}
                  />

                  <Text style={styles.sectionPageTitle}>
                    Aucune exploitation sélectionnée
                  </Text>

                  <Text style={styles.sectionPageDescription}>
                    {farms.length === 0
                      ? "Vous devez d'abord créer une exploitation avant de créer une bande."
                      : "Sélectionnez une exploitation pour pouvoir gérer ses bandes de poulettes."}
                  </Text>

                  <TouchableOpacity
                    style={styles.backButton}
                    onPress={() =>
                      farms.length === 0
                        ? selectSection("Exploitations")
                        : selectSection("Tableau de bord")
                    }
                  >
                    <Text style={styles.backButtonText}>
                      {farms.length === 0
                        ? "Créer une exploitation"
                        : "Choisir une exploitation"}
                    </Text>
                  </TouchableOpacity>
                </View>
              )
            ) : activeSection === "Paramètres" ? (
              <SettingsScreen />
            ) : (
              // Conserve ici le contenu de ton dernier else actuel

              <View style={styles.sectionPage}>
                <View style={styles.sectionPageIcon}>
                  <Ionicons
                    name={
                      menuItems.find((item) => item.title === activeSection)
                        ?.icon || "grid-outline"
                    }
                    size={38}
                    color={COLORS.primary}
                  />
                </View>

                <Text style={styles.sectionPageTitle}>{activeSection}</Text>

                <Text style={styles.sectionPageDescription}>
                  La rubrique {activeSection.toLowerCase()} sera développée ici.
                </Text>

                <TouchableOpacity
                  style={styles.backButton}
                  onPress={() => selectSection("Tableau de bord")}
                >
                  <Ionicons
                    name="arrow-back-outline"
                    size={19}
                    color={COLORS.white}
                  />

                  <Text style={styles.backButtonText}>
                    Retour au tableau de bord
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            <Text style={styles.footer}>
              Elevage+ · Gestion intelligente de votre élevage
            </Text>

            <View style={{ height: 70 }} />
          </Animated.ScrollView>

          {/* BOUTON D'ACTION FLOTTANT */}
          {selectedFarm &&
            activeSection === "Tableau de bord" &&
            !sidebarVisible && (
              <>
                {fabOpen && (
                  <Pressable style={styles.fabBackdrop} onPress={toggleFab} />
                )}

                <View style={styles.fabWrap} pointerEvents="box-none">
                  {quickActions.map((action, index) => {
                    const translateY = fabAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, -(index + 1) * 60],
                    });

                    return (
                      <Animated.View
                        key={action.section}
                        pointerEvents={fabOpen ? "auto" : "none"}
                        style={[
                          styles.fabAction,
                          { opacity: fabAnim, transform: [{ translateY }] },
                        ]}
                      >
                        <TouchableOpacity
                          style={styles.fabActionInner}
                          activeOpacity={0.85}
                          onPress={() => selectSection(action.section)}
                        >
                          <Text style={styles.fabActionLabel}>
                            {action.label}
                          </Text>
                          <View style={styles.fabActionIcon}>
                            <Ionicons
                              name={action.icon}
                              size={19}
                              color={COLORS.white}
                            />
                          </View>
                        </TouchableOpacity>
                      </Animated.View>
                    );
                  })}

                  <TouchableOpacity
                    style={styles.fab}
                    activeOpacity={0.9}
                    onPress={toggleFab}
                  >
                    <Animated.View
                      style={{
                        transform: [
                          {
                            rotate: fabAnim.interpolate({
                              inputRange: [0, 1],
                              outputRange: ["0deg", "135deg"],
                            }),
                          },
                        ],
                      }}
                    >
                      <Ionicons name="add" size={30} color={COLORS.white} />
                    </Animated.View>
                  </TouchableOpacity>
                </View>
              </>
            )}
        </>
      )}

      {/* SIDEBAR */}
      {sidebarVisible && (
        <View style={styles.sidebarOverlay}>
          <TouchableOpacity
            style={styles.overlayBackground}
            activeOpacity={1}
            onPress={() => setSidebarVisible(false)}
          />

          <View style={styles.sidebar}>
            {/* PROFIL */}
            <View style={styles.sidebarProfile}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{initials}</Text>
              </View>

              <View style={styles.profileInfo}>
                <Text style={styles.profileName} numberOfLines={1}>
                  {user?.nom || "Administrateur"}
                </Text>

                <Text style={styles.profileEmail} numberOfLines={1}>
                  {user?.email || "Compte administrateur"}
                </Text>

                <View style={styles.roleBadge}>
                  <View style={styles.onlineDot} />

                  <Text style={styles.roleText}>Administrateur</Text>
                </View>
              </View>

              <TouchableOpacity onPress={() => setSidebarVisible(false)}>
                <Ionicons
                  name="close-outline"
                  size={25}
                  color={COLORS.secondary}
                />
              </TouchableOpacity>
            </View>

            <View style={styles.sidebarDivider} />

            <Text style={styles.menuLabel}>MENU PRINCIPAL</Text>
            {selectedFarm && (
              <TouchableOpacity
                style={{
                  marginHorizontal: 12,
                  marginBottom: 15,
                  padding: 13,
                  borderRadius: 12,
                  backgroundColor: COLORS.primaryLight,
                  flexDirection: "row",
                  alignItems: "center",
                }}
                onPress={() => {
                  setSelectedFarm(null);
                  setActiveSection("Tableau de bord");
                  setSidebarVisible(false);
                  setBandes([]);
                  setRecords([]);
                }}
              >
                <Ionicons
                  name="business-outline"
                  size={20}
                  color={COLORS.primary}
                />

                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={{ fontSize: 11, color: COLORS.secondary }}>
                    EXPLOITATION ACTUELLE
                  </Text>
                  <Text style={{ color: COLORS.dark, fontWeight: "800" }}>
                    Changer d'exploitation
                  </Text>
                </View>

                <Ionicons
                  name="swap-horizontal"
                  size={20}
                  color={COLORS.primary}
                />
              </TouchableOpacity>
            )}

            <ScrollView
              showsVerticalScrollIndicator={false}
              style={styles.sidebarMenu}
            >
              {menuItems.map((item) => {
                const active = activeSection === item.title;

                return (
                  <TouchableOpacity
                    key={item.title}
                    style={[
                      styles.sidebarItem,
                      active && styles.sidebarItemActive,
                    ]}
                    onPress={() => selectSection(item.title)}
                  >
                    <Ionicons
                      name={item.icon}
                      size={21}
                      color={active ? COLORS.primary : COLORS.secondary}
                    />

                    <Text
                      style={[
                        styles.sidebarItemText,
                        active && styles.sidebarItemTextActive,
                      ]}
                    >
                      {item.title}
                    </Text>

                    {active && <View style={styles.activeIndicator} />}
                  </TouchableOpacity>
                );
              })}

              <View style={styles.sidebarDivider} />

              <TouchableOpacity
                style={[
                  styles.sidebarItem,
                  activeSection === "Paramètres" && styles.sidebarItemActive,
                ]}
                onPress={() => selectSection("Paramètres")}
              >
                <Ionicons
                  name="settings-outline"
                  size={21}
                  color={
                    activeSection === "Paramètres"
                      ? COLORS.primary
                      : COLORS.secondary
                  }
                />

                <Text
                  style={[
                    styles.sidebarItemText,
                    activeSection === "Paramètres" &&
                      styles.sidebarItemTextActive,
                  ]}
                >
                  Paramètres
                </Text>
              </TouchableOpacity>
            </ScrollView>

            {/* DECONNEXION */}
            <View style={styles.sidebarBottom}>
              {onLogout && (
                <TouchableOpacity
                  style={styles.logoutButton}
                  onPress={() => {
                    setSidebarVisible(false);
                    onLogout();
                  }}
                >
                  <Ionicons
                    name="log-out-outline"
                    size={21}
                    color={COLORS.primary}
                  />

                  <Text style={styles.logoutText}>Se déconnecter</Text>
                </TouchableOpacity>
              )}

              <Text style={styles.sidebarFooter}>Elevage+ · Version 1.0</Text>
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

const softShadow = {
  shadowColor: "#8B3A0F",
  shadowOffset: { width: 0, height: 6 },
  shadowOpacity: 0.1,
  shadowRadius: 14,
  elevation: 3,
} as const;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  /* ---------- ACCUEIL (sélection exploitation) ---------- */
  welcomeBg: {
    flex: 1,
    width: "100%",
    height: "100%",
  },
  welcomeOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(18, 8, 3, 0.58)",
  },
  welcomeTopBar: {
    paddingTop: 52,
    paddingHorizontal: 18,
    paddingBottom: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    zIndex: 2,
  },
  welcomeGlassBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.18)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.28)",
    alignItems: "center",
    justifyContent: "center",
  },
  welcomeBrand: {
    fontSize: 22,
    fontWeight: "900",
    color: "#FFFFFF",
  },
  welcomeBrandPlus: {
    color: COLORS.primary,
  },
  welcomeInitials: {
    color: "#FFFFFF",
    fontWeight: "900",
    fontSize: 14,
  },
  welcomeScroll: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 48,
  },
  welcomeHero: {
    marginBottom: 22,
    marginTop: 8,
  },
  welcomeLiveBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 8,
    backgroundColor: "rgba(255,255,255,0.16)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.25)",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    marginBottom: 14,
  },
  welcomeLiveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.green,
  },
  welcomeLiveText: {
    color: "rgba(255,255,255,0.92)",
    fontSize: 11,
    fontWeight: "700",
  },
  welcomeGreeting: {
    fontSize: 15,
    color: "rgba(255,255,255,0.75)",
    fontWeight: "600",
  },
  welcomeUserName: {
    fontSize: 32,
    fontWeight: "900",
    color: "#FFFFFF",
    marginTop: 4,
    letterSpacing: -0.5,
  },
  welcomeSubtitle: {
    marginTop: 10,
    fontSize: 14,
    lineHeight: 21,
    color: "rgba(255,255,255,0.72)",
  },
  welcomeSectionGlass: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "rgba(255,255,255,0.14)",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.28)",
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginBottom: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 6,
  },
  welcomeSectionTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  welcomeCountPill: {
    backgroundColor: COLORS.primary,
    minWidth: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  welcomeCountText: {
    color: "#FFF",
    fontWeight: "900",
    fontSize: 13,
  },
  welcomeFarmCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.16)",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.32)",
    padding: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.22,
    shadowRadius: 18,
    elevation: 7,
  },
  welcomeFarmIcon: {
    width: 54,
    height: 54,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.94)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  welcomeFarmInfo: {
    flex: 1,
    paddingRight: 8,
  },
  welcomeFarmName: {
    fontSize: 17,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  welcomeFarmMeta: {
    marginTop: 4,
    fontSize: 12,
    color: "rgba(255,255,255,0.78)",
  },
  welcomeFarmMetaSmall: {
    marginTop: 3,
    fontSize: 11,
    color: "rgba(255,255,255,0.6)",
  },
  welcomeFarmChevron: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  welcomeStateCard: {
    backgroundColor: "rgba(255,255,255,0.14)",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.28)",
    padding: 28,
    alignItems: "center",
    marginBottom: 14,
  },
  welcomeStateTitle: {
    marginTop: 12,
    fontSize: 16,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  welcomeStateText: {
    marginTop: 8,
    fontSize: 13,
    lineHeight: 19,
    color: "rgba(255,255,255,0.75)",
    textAlign: "center",
  },
  welcomeRetryBtn: {
    marginTop: 16,
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 14,
  },
  welcomeRetryText: {
    color: "#FFF",
    fontWeight: "800",
    fontSize: 13,
  },
  welcomeFooterGlass: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.12)",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.24)",
    padding: 16,
    marginTop: 8,
    marginBottom: 16,
  },
  welcomeFooterTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  welcomeFooterSub: {
    marginTop: 3,
    fontSize: 11,
    color: "rgba(255,255,255,0.65)",
    lineHeight: 16,
  },
  welcomeCopyright: {
    textAlign: "center",
    color: "rgba(255,255,255,0.45)",
    fontSize: 11,
    marginBottom: 8,
  },

  header: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 20,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  menuButton: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: COLORS.white,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
    ...softShadow,
  },
  brand: {
    fontSize: 25,
    fontWeight: "900",
    color: COLORS.text,
  },
  brandPlus: {
    color: COLORS.primary,
  },
  headerSubtitle: {
    color: COLORS.secondary,
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 1.2,
    marginTop: 3,
  },
  profileButton: {
    width: 43,
    height: 43,
    borderRadius: 15,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  profileInitials: {
    color: COLORS.primary,
    fontWeight: "900",
    fontSize: 15,
  },

  hero: {
    marginHorizontal: 20,
    padding: 20,
    backgroundColor: COLORS.primaryLight,
    borderRadius: 28,
    marginBottom: 16,
    overflow: "hidden",
  },
  heroCircleLarge: {
    position: "absolute",
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: "rgba(242, 107, 29, 0.12)",
    right: -55,
    top: -65,
  },
  heroCircleSmall: {
    position: "absolute",
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: "rgba(255, 255, 255, 0.55)",
    left: -25,
    bottom: -30,
  },
  heroTop: {
    flexDirection: "row",
    alignItems: "center",
  },
  heroTextBlock: {
    flex: 1,
    paddingRight: 8,
  },
  greeting: {
    fontSize: 14,
    color: COLORS.secondary,
  },
  userName: {
    fontSize: 26,
    fontWeight: "900",
    color: COLORS.text,
    marginTop: 5,
  },
  welcomeSubtitleDash: {
    color: COLORS.secondary,
    fontSize: 12,
    marginTop: 8,
    lineHeight: 18,
  },
  heroIllustration: {
    width: 120,
    height: 120,
    alignItems: "center",
    justifyContent: "center",
  },
  heroBigCircle: {
    width: 102,
    height: 102,
    borderRadius: 51,
    backgroundColor: COLORS.white,
    alignItems: "center",
    justifyContent: "center",
    ...softShadow,
  },
  heroFloatEgg: {
    position: "absolute",
    right: -4,
    bottom: 0,
  },
  heroFloatWheat: {
    position: "absolute",
    left: -4,
    top: 0,
  },
  heroActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 20,
  },
  heroPrimaryButton: {
    flex: 1.3,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    backgroundColor: COLORS.dark,
    paddingVertical: 12,
    borderRadius: 14,
  },
  heroPrimaryText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: "800",
  },
  heroSecondaryButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    backgroundColor: "rgba(255, 255, 255, 0.75)",
    borderWidth: 1,
    borderColor: COLORS.white,
    paddingVertical: 12,
    borderRadius: 14,
  },
  heroSecondaryText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: "800",
  },

  liveRow: {
    marginHorizontal: 20,
    marginBottom: 22,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  livePill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 14,
  },
  liveDotWrap: {
    width: 14,
    height: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  liveDotHalo: {
    position: "absolute",
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.green,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.green,
  },
  liveText: {
    flex: 1,
    fontSize: 11,
    color: COLORS.secondary,
    fontWeight: "600",
  },
  refreshChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: COLORS.primaryLight,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 14,
  },
  refreshChipText: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: "800",
  },

  sectionHeader: {
    paddingHorizontal: 22,
    marginBottom: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: COLORS.text,
  },
  today: {
    fontSize: 11,
    color: COLORS.primary,
    fontWeight: "700",
  },
  datePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: COLORS.primaryLight,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 20,
  },

  insightCard: {
    marginHorizontal: 20,
    marginBottom: 18,
    padding: 16,
    backgroundColor: COLORS.dark,
    borderRadius: 24,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 13,
    ...softShadow,
  },
  insightEmojiBox: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  insightEmoji: { fontSize: 24 },
  insightTitle: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: "900",
  },
  insightText: {
    color: "#F6D9C5",
    fontSize: 11,
    lineHeight: 17,
    marginTop: 4,
  },
  insightButton: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingVertical: 8,
    paddingHorizontal: 13,
    borderRadius: 11,
    marginTop: 11,
  },
  insightButtonText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: "800",
  },

  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 14,
    marginBottom: 27,
  },
  statLayout: {
    width: "46%",
    margin: "2%",
  },
  statCard: {
    padding: 15,
    backgroundColor: COLORS.white,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: "hidden",
    ...softShadow,
  },
  skeletonCard: {
    width: "46%",
    height: 150,
    margin: "2%",
    borderRadius: 24,
    backgroundColor: "#DFD2CA",
  },
  statTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  statWatermark: {
    position: "absolute",
    right: -6,
    bottom: -8,
    fontSize: 58,
    opacity: 0.14,
  },
  statAccent: {
    position: "absolute",
    left: 0,
    bottom: 0,
    height: 4,
    width: "38%",
    borderTopRightRadius: 4,
  },
  iconCircle: {
    width: 43,
    height: 43,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  statValue: {
    fontSize: 24,
    fontWeight: "900",
    color: COLORS.text,
  },
  statTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.text,
    marginTop: 5,
  },
  statDetail: {
    fontSize: 10,
    color: COLORS.secondary,
    marginTop: 4,
    lineHeight: 15,
    marginBottom: 6,
  },

  errorCard: {
    marginHorizontal: 20,
    marginBottom: 25,
    padding: 22,
    backgroundColor: COLORS.white,
    borderRadius: 20,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  errorText: {
    color: COLORS.secondary,
    fontSize: 12,
    textAlign: "center",
    lineHeight: 19,
    marginTop: 10,
  },
  retryButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 11,
    paddingHorizontal: 22,
    borderRadius: 12,
    marginTop: 15,
  },
  retryButtonText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: "800",
  },

  cardLayout: {
    marginHorizontal: 20,
    marginBottom: 26,
  },
  comparisonCard: {
    padding: 18,
    backgroundColor: COLORS.white,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...softShadow,
  },
  comparisonHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: COLORS.text,
  },
  cardHeaderIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  comparisonNumbers: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 20,
    marginBottom: 18,
  },
  comparisonColumn: { flex: 1 },
  smallLabel: {
    fontSize: 11,
    color: COLORS.secondary,
  },
  largeNumber: {
    fontSize: 26,
    fontWeight: "900",
    color: COLORS.text,
    marginTop: 7,
  },
  unitLabel: {
    fontSize: 10,
    color: COLORS.secondary,
    marginTop: 3,
  },
  comparisonDivider: {
    width: 1,
    height: 55,
    backgroundColor: COLORS.border,
    marginHorizontal: 15,
  },
  cardDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginBottom: 15,
  },
  comparisonResult: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  comparisonIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  comparisonValue: {
    fontSize: 15,
    fontWeight: "900",
  },
  comparisonDescription: {
    fontSize: 11,
    color: COLORS.secondary,
    lineHeight: 17,
    marginTop: 4,
  },

  weeklyCard: {
    padding: 19,
    backgroundColor: COLORS.white,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: "hidden",
    ...softShadow,
  },
  weeklyArt: {
    position: "absolute",
    right: 10,
    bottom: 6,
    opacity: 0.95,
  },
  weeklyHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  weeklyIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  weeklyTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: COLORS.text,
  },
  weeklySubtitle: {
    fontSize: 10,
    color: COLORS.secondary,
    marginTop: 4,
  },
  weeklyValue: {
    fontSize: 36,
    fontWeight: "900",
    color: COLORS.primary,
    marginTop: 22,
  },
  weeklyUnit: {
    fontSize: 11,
    color: COLORS.secondary,
    marginTop: 4,
  },

  chartCard: {
    padding: 18,
    backgroundColor: COLORS.white,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...softShadow,
  },
  chartHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  chartTotal: {
    fontSize: 10,
    color: COLORS.secondary,
    marginTop: 4,
  },
  segment: {
    flexDirection: "row",
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 3,
  },
  segmentItem: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 9,
  },
  segmentItemActive: {
    backgroundColor: COLORS.dark,
  },
  segmentText: {
    fontSize: 11,
    fontWeight: "800",
    color: COLORS.secondary,
  },
  segmentTextActive: {
    color: COLORS.white,
  },
  tooltip: {
    minHeight: 34,
    justifyContent: "center",
    backgroundColor: COLORS.primaryLight,
    borderRadius: 12,
    paddingHorizontal: 12,
    marginBottom: 14,
  },
  tooltipText: {
    fontSize: 11,
    color: COLORS.text,
    textTransform: "capitalize",
  },
  tooltipStrong: {
    fontWeight: "900",
    color: COLORS.primary,
    textTransform: "none",
  },
  tooltipHint: {
    fontSize: 11,
    color: COLORS.secondary,
  },
  chart: {
    height: 165,
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
  },
  chartColumn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "flex-end",
    height: "100%",
  },
  barContainer: {
    height: 130,
    width: "70%",
    justifyContent: "flex-end",
    alignItems: "center",
  },
  chartBar: {
    width: "100%",
    borderRadius: 8,
    minHeight: 3,
  },
  chartLabel: {
    fontSize: 10,
    color: COLORS.secondary,
    marginTop: 9,
    textTransform: "capitalize",
  },
  chartLabelActive: {
    color: COLORS.text,
    fontWeight: "900",
  },

  bandProductionCard: {
    padding: 18,
    backgroundColor: COLORS.white,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...softShadow,
  },
  emptyContainer: {
    paddingVertical: 12,
    alignItems: "center",
  },
  emptyIllustration: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyText: {
    color: COLORS.secondary,
    fontSize: 11,
    textAlign: "center",
    marginTop: 12,
    lineHeight: 18,
  },
  emptyButton: {
    backgroundColor: COLORS.dark,
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 12,
    marginTop: 14,
  },
  emptyButtonText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: "800",
  },
  bandProductionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    paddingVertical: 8,
  },
  bandEggIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  bandProductionInfo: { flex: 1 },
  bandNameRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  bandName: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: "800",
  },
  bandPercent: {
    color: COLORS.secondary,
    fontSize: 10,
    fontWeight: "700",
  },
  progressBackground: {
    height: 7,
    borderRadius: 5,
    backgroundColor: COLORS.background,
    overflow: "hidden",
  },
  progressBar: {
    height: "100%",
    borderRadius: 5,
    backgroundColor: COLORS.primary,
  },
  bandProductionValue: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: "900",
    minWidth: 45,
    textAlign: "right",
  },
  bandDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 9,
  },

  shortcutsScroll: { marginBottom: 27 },
  shortcutsContent: {
    paddingHorizontal: 20,
    paddingBottom: 14,
    gap: 14,
  },
  shortcutCard: {
    width: 232,
    backgroundColor: COLORS.white,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: "hidden",
    ...softShadow,
  },
  shortcutVisual: {
    height: 124,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  shortcutArtMain: { marginTop: 6 },
  shortcutArtSmall: {
    position: "absolute",
    right: 18,
    bottom: 12,
  },
  shortcutBadge: {
    position: "absolute",
    top: 10,
    left: 10,
    backgroundColor: COLORS.white,
    paddingVertical: 4,
    paddingHorizontal: 9,
    borderRadius: 9,
  },
  shortcutBadgeText: {
    fontSize: 10,
    fontWeight: "800",
    color: COLORS.green,
  },
  shortcutBody: { padding: 14 },
  shortcutTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: COLORS.text,
  },
  shortcutDescription: {
    fontSize: 11,
    color: COLORS.secondary,
    lineHeight: 16,
    marginTop: 5,
    minHeight: 32,
  },
  shortcutFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 12,
  },
  shortcutMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  shortcutMetaText: {
    fontSize: 10,
    color: COLORS.secondary,
  },
  shortcutButton: {
    backgroundColor: COLORS.dark,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 11,
  },
  shortcutButtonText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: "800",
  },

  modulesGrid: {
    paddingHorizontal: 20,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  moduleLayout: {
    width: "31.5%",
    marginBottom: 12,
  },
  moduleCard: {
    backgroundColor: COLORS.white,
    borderRadius: 22,
    paddingVertical: 14,
    paddingHorizontal: 6,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
    ...softShadow,
  },
  moduleIcon: {
    width: 52,
    height: 52,
    borderRadius: 17,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 9,
  },
  moduleEmoji: { fontSize: 27 },
  moduleTitle: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.text,
    textAlign: "center",
    minHeight: 28,
  },

  footerBanner: {
    marginHorizontal: 20,
    padding: 18,
    backgroundColor: COLORS.white,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    ...softShadow,
  },
  footerBannerText: { flex: 1 },
  footerBannerTitle: {
    fontSize: 15,
    fontWeight: "900",
    color: COLORS.text,
  },
  footerBannerSub: {
    fontSize: 11,
    color: COLORS.secondary,
    lineHeight: 17,
    marginTop: 5,
  },
  footer: {
    textAlign: "center",
    color: COLORS.secondary,
    fontSize: 10,
    marginTop: 24,
    marginBottom: 10,
  },

  fabBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(60, 25, 8, 0.35)",
    zIndex: 40,
  },
  fabWrap: {
    position: "absolute",
    right: 20,
    bottom: 26,
    width: 220,
    height: 62,
    alignItems: "flex-end",
    justifyContent: "flex-end",
    zIndex: 50,
  },
  fab: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 14,
    elevation: 8,
  },
  fabAction: {
    position: "absolute",
    right: 0,
    bottom: 0,
  },
  fabActionInner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    height: 50,
  },
  fabActionLabel: {
    backgroundColor: COLORS.white,
    color: COLORS.text,
    fontSize: 12,
    fontWeight: "800",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    overflow: "hidden",
  },
  fabActionIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: COLORS.dark,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 7,
  },

  sidebarOverlay: {
    ...StyleSheet.absoluteFill,
    flexDirection: "row",
    zIndex: 100,
  },
  overlayBackground: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(60, 25, 8, 0.5)",
  },
  sidebar: {
    width: "82%",
    maxWidth: 330,
    height: "100%",
    backgroundColor: COLORS.white,
    paddingTop: 55,
    paddingHorizontal: 19,
    paddingBottom: 18,
    elevation: 15,
    shadowColor: "#000",
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
  },
  sidebarProfile: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 22,
  },
  avatar: {
    width: 53,
    height: 53,
    borderRadius: 18,
    backgroundColor: COLORS.primaryLight,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    color: COLORS.primary,
    fontWeight: "900",
    fontSize: 18,
  },
  profileInfo: {
    flex: 1,
    marginLeft: 12,
    marginRight: 7,
  },
  profileName: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: "800",
  },
  profileEmail: {
    color: COLORS.secondary,
    fontSize: 10,
    marginTop: 4,
  },
  roleBadge: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 7,
    gap: 5,
  },
  onlineDot: {
    width: 7,
    height: 7,
    borderRadius: 5,
    backgroundColor: COLORS.green,
  },
  roleText: {
    fontSize: 10,
    color: COLORS.green,
    fontWeight: "700",
  },
  sidebarDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 17,
  },
  menuLabel: {
    color: COLORS.secondary,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.2,
    marginBottom: 13,
  },
  sidebarMenu: { flex: 1 },
  sidebarItem: {
    minHeight: 49,
    paddingHorizontal: 13,
    borderRadius: 13,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 5,
    gap: 13,
  },
  sidebarItemActive: {
    backgroundColor: COLORS.primaryLight,
  },
  sidebarItemText: {
    flex: 1,
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.secondary,
  },
  sidebarItemTextActive: {
    color: COLORS.primary,
    fontWeight: "800",
  },
  activeIndicator: {
    width: 5,
    height: 23,
    borderRadius: 5,
    backgroundColor: COLORS.primary,
  },
  sidebarBottom: { paddingTop: 10 },
  logoutButton: {
    padding: 14,
    borderRadius: 14,
    backgroundColor: COLORS.primaryLight,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  logoutText: {
    color: COLORS.primary,
    fontWeight: "800",
    fontSize: 13,
  },
  sidebarFooter: {
    textAlign: "center",
    color: COLORS.secondary,
    fontSize: 10,
    marginTop: 15,
  },

  sectionPage: {
    margin: 20,
    padding: 25,
    backgroundColor: COLORS.white,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    marginTop: 35,
  },
  sectionPageIcon: {
    width: 75,
    height: 75,
    borderRadius: 24,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  sectionPageTitle: {
    fontSize: 23,
    fontWeight: "900",
    color: COLORS.text,
  },
  sectionPageDescription: {
    fontSize: 13,
    color: COLORS.secondary,
    textAlign: "center",
    lineHeight: 21,
    marginTop: 12,
  },
  backButton: {
    marginTop: 25,
    backgroundColor: COLORS.primary,
    paddingVertical: 13,
    paddingHorizontal: 18,
    borderRadius: 13,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  backButtonText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: "800",
  },
});
