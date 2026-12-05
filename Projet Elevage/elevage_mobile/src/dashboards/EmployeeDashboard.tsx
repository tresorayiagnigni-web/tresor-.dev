import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Animated,
  LayoutAnimation,
  Platform,
  Pressable,
  UIManager,
  ImageSourcePropType,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  ScrollView,
  Modal,
  RefreshControl,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

import BandesScreen from "../screens/shared/BandesScreen";
import DailyTrackingScreen from "../screens/employee/DailyTrackingScreen";
import HistoryScreen from "../screens/employee/HistoryScreen";
import InventoryScreen from "../screens/admin/InventoryScreen";

import { getBandes, Bande } from "../services/bandeService";
import { getBandRecords, BandRecord } from "../services/bandRecordService";
import { preferencesService } from "../services/preferencesService";

import {
  Art,
  ArtName,
  CountUp,
  Floating,
  GrowBar,
  GrowProgress,
  Interactive,
  LiveDot,
  SkeletonBlock,
  Visual,
} from "../components/DashboardKit";

if (
  Platform.OS === "android" &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

// ======================================================
// COULEURS (palette brun / orange)
// ======================================================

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

/**
 * PHOTOS RÉELLES (optionnel)
 * Ajoutez vos images dans assets/ puis décommentez / adaptez :
 *   hero: require("../../assets/images/poules.jpg"),
 *   "Suivi journalier": require("../../assets/images/oeufs.jpg"),
 * Si une image ne charge pas, l'illustration vectorielle prend le relais.
 */
const PHOTOS: Partial<Record<string, ImageSourcePropType>> = {
  // hero: require("../../assets/images/poules.jpg"),
};

interface Props {
  user?: {
    nom?: string;
    email?: string;
  };
  onLogout?: () => void;
}

type Section =
  | "Tableau de bord"
  | "Mes bandes"
  | "Suivi journalier"
  | "Historique"
  | "Inventaire physique"
  | "Mon profil";

type MenuItem = {
  title: Section;
  icon: keyof typeof Ionicons.glyphMap;
  description: string;
};

const menuItems: MenuItem[] = [
  {
    title: "Tableau de bord",
    icon: "grid-outline",
    description: "Vue générale",
  },
  {
    title: "Mes bandes",
    icon: "layers-outline",
    description: "Consulter mes bandes",
  },
  {
    title: "Suivi journalier",
    icon: "clipboard-outline",
    description: "Enregistrer les relevés",
  },
  {
    title: "Historique",
    icon: "time-outline",
    description: "Consulter les anciens relevés",
  },
  {
    title: "Inventaire physique",
    icon: "file-tray-full-outline",
    description: "Gérer les inventaires de mes bandes",
  },
  {
    title: "Mon profil",
    icon: "person-outline",
    description: "Mes informations",
  },
];

const shortcutVisuals: Record<
  string,
  { art: ArtName; artSmall: ArtName; tint: string; badge: string }
> = {
  "Mes bandes": {
    art: "hen",
    artSmall: "barn",
    tint: COLORS.primaryLight,
    badge: "Élevage",
  },
  "Suivi journalier": {
    art: "basket",
    artSmall: "egg",
    tint: "#FAD7BC",
    badge: "Quotidien",
  },
  Historique: {
    art: "chart",
    artSmall: "egg",
    tint: "#EAF1EA",
    badge: "Archives",
  },
  "Inventaire physique": {
    art: "box",
    artSmall: "hen",
    tint: COLORS.primaryLight,
    badge: "Contrôle",
  },
  "Mon profil": {
    art: "barn",
    artSmall: "wheat",
    tint: "#FAD7BC",
    badge: "Compte",
  },
};

const quickActions: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  section: Section;
}[] = [
  {
    label: "Nouveau relevé",
    icon: "add-circle-outline",
    section: "Suivi journalier",
  },
  { label: "Historique", icon: "time-outline", section: "Historique" },
  {
    label: "Inventaire",
    icon: "file-tray-full-outline",
    section: "Inventaire physique",
  },
];

const getLocalDateKey = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const getDateLabel = (dateKey: string): string => {
  const [year, month, day] = dateKey.split("-").map(Number);

  return new Date(year, month - 1, day).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
  });
};

const formatProduction = (value: number): string =>
  value.toLocaleString("fr-FR", {
    maximumFractionDigits: 2,
  });

const getRecordDate = (record: BandRecord): string =>
  record.date_releve?.slice(0, 10) ?? "";

const getProduction = (record: BandRecord): number | null => {
  const value = Number(record.alveoles_collectees);

  return record.alveoles_collectees !== null &&
    record.alveoles_collectees !== undefined &&
    Number.isFinite(value)
    ? value
    : null;
};

const getGreeting = (hour: number): string => {
  if (hour < 12) return "Bonjour";
  if (hour < 18) return "Bon après-midi";
  return "Bonsoir";
};

const displayValue = (
  value: number | string | null | undefined,
  unit = "",
): string => {
  if (value === null || value === undefined || value === "") return "—";
  const number = Number(value);
  return Number.isNaN(number)
    ? String(value)
    : `${number.toLocaleString("fr-FR")}${unit}`;
};

export default function EmployeeDashboard({ user, onLogout }: Props) {
  const [activeSection, setActiveSection] =
    useState<Section>("Tableau de bord");

  const [sidebarVisible, setSidebarVisible] = useState(false);
  const hasUserNavigated = useRef(false);
  const screenPreferenceKey = `@elevage_plus_last_screen_EMPLOYEE_${
    user?.email?.trim().toLowerCase() || "default"
  }`;

  // Restaurer la dernière rubrique visitée par cet employé.
  useEffect(() => {
    let cancelled = false;
    hasUserNavigated.current = false;

    const restoreLastSection = async () => {
      try {
        const savedSection =
          await preferencesService.getPreference(screenPreferenceKey);
        const allowedSections: Section[] = [
          "Tableau de bord",
          "Mes bandes",
          "Suivi journalier",
          "Historique",
          "Inventaire physique",
          "Mon profil",
        ];

        if (
          !cancelled &&
          !hasUserNavigated.current &&
          savedSection &&
          allowedSections.includes(savedSection as Section)
        ) {
          setActiveSection(savedSection as Section);
        }
      } catch (error) {
        console.log("Erreur restauration dernière rubrique EMPLOYEE :", error);
      }
    };

    restoreLastSection();

    return () => {
      cancelled = true;
    };
  }, [screenPreferenceKey]);

  const [bandes, setBandes] = useState<Bande[]>([]);
  const [records, setRecords] = useState<BandRecord[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  // Interactions
  const [chartDays, setChartDays] = useState<7 | 14>(7);
  const [selectedBar, setSelectedBar] = useState<string | null>(null);
  const [expandedRecordId, setExpandedRecordId] = useState<number | null>(null);
  const [fabOpen, setFabOpen] = useState(false);

  const scrollY = useRef(new Animated.Value(0)).current;
  const fabAnim = useRef(new Animated.Value(0)).current;

  const loadDashboard = useCallback(async () => {
    try {
      setLoadError("");

      const [bandesData, recordsData] = await Promise.all([
        getBandes(),
        getBandRecords(),
      ]);

      setBandes(bandesData);
      setRecords(recordsData);
      setLastUpdated(new Date());
    } catch (error) {
      console.error("Erreur chargement dashboard employé :", error);

      setLoadError(
        "Impossible de charger les données. Vérifiez votre connexion.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadDashboard();
  }, [loadDashboard]);
  // ====================================================
  // NAVIGATION
  // ====================================================
  const navigateTo = (section: Section) => {
    hasUserNavigated.current = true;
    setActiveSection(section);
    setSidebarVisible(false);

    if (fabOpen) {
      setFabOpen(false);
      fabAnim.setValue(0);
    }

    void preferencesService
      .setPreference(screenPreferenceKey, section)
      .catch((error) => {
        console.log("Erreur sauvegarde dernière rubrique EMPLOYEE :", error);
      });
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

  const toggleRecord = (id: number) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedRecordId((current) => (current === id ? null : id));
  };

  const initials =
    user?.nom
      ?.trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0))
      .join("")
      .toUpperCase() || "EM";

  const today = new Date();
  const todayKey = getLocalDateKey(today);

  const yesterday = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() - 1,
  );

  const yesterdayKey = getLocalDateKey(yesterday);

  const bandesActives = useMemo(
    () => bandes.filter((bande) => bande.status === "CROISSANCE"),
    [bandes],
  );

  const getBandId = (record: BandRecord): number | undefined => {
    const id = record.bandId ?? record.band?.id;
    return id !== undefined && id !== null ? Number(id) : undefined;
  };

  const getLatestRecord = (bandId: number) => {
    return [...records]
      .filter((record) => getBandId(record) === Number(bandId))
      .sort((a, b) => getRecordDate(b).localeCompare(getRecordDate(a)))[0];
  };

  const recordsToday = records.filter(
    (record) => getRecordDate(record) === todayKey,
  );

  const recordsYesterday = records.filter(
    (record) => getRecordDate(record) === yesterdayKey,
  );

  const productionToday = recordsToday.reduce(
    (total, record) => total + (getProduction(record) ?? 0),
    0,
  );

  const bandsReportingToday = new Set(
    recordsToday
      .filter((record) => getProduction(record) !== null)
      .map((record) => getBandId(record))
      .filter((id): id is number => id !== undefined),
  ).size;

  const yesterdayByBand = new Map<number, number>();

  recordsYesterday.forEach((record) => {
    const bandId = getBandId(record);
    const production = getProduction(record);

    if (bandId !== undefined && production !== null) {
      yesterdayByBand.set(bandId, production);
    }
  });

  const todayByBand = new Map<number, number>();

  recordsToday.forEach((record) => {
    const bandId = getBandId(record);
    const production = getProduction(record);

    if (bandId === undefined || production === null) {
      return;
    }

    todayByBand.set(bandId, (todayByBand.get(bandId) ?? 0) + production);
  });

  let productionComparableToday = 0;
  let productionComparableYesterday = 0;
  let comparableBandsCount = 0;

  todayByBand.forEach((productionTodayByBand, bandId) => {
    const previousProduction = yesterdayByBand.get(bandId);

    if (previousProduction === undefined) {
      return;
    }

    productionComparableToday += productionTodayByBand;
    productionComparableYesterday += previousProduction;
    comparableBandsCount += 1;
  });

  const productionDifference =
    productionComparableToday - productionComparableYesterday;

  const productionPercentage =
    productionComparableYesterday > 0
      ? (productionDifference / productionComparableYesterday) * 100
      : null;

  const monday = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
  );

  const dayOfWeek = (monday.getDay() + 6) % 7;
  monday.setDate(monday.getDate() - dayOfWeek);

  const mondayKey = getLocalDateKey(monday);

  const recordsThisWeek = records.filter((record) => {
    const dateKey = getRecordDate(record);

    return dateKey >= mondayKey && dateKey <= todayKey;
  });

  const productionThisWeek = recordsThisWeek.reduce(
    (total, record) => total + (getProduction(record) ?? 0),
    0,
  );

  const daysWithProduction = new Set(
    recordsThisWeek
      .filter((record) => getProduction(record) !== null)
      .map((record) => getRecordDate(record)),
  ).size;

  const productionByBand = bandesActives.map((bande) => {
    const bandRecords = recordsToday.filter(
      (record) => getBandId(record) === Number(bande.id),
    );

    const production = bandRecords.reduce(
      (total, record) => total + (getProduction(record) ?? 0),
      0,
    );

    const hasProduction = bandRecords.some(
      (record) => getProduction(record) !== null,
    );

    return {
      id: bande.id,
      nom: bande.nom,
      production,
      hasProduction,
      done: bandRecords.length > 0,
    };
  });

  // "Ma journée" : bandes déjà renseignées aujourd'hui.
  const doneCount = productionByBand.filter((band) => band.done).length;
  const totalBands = productionByBand.length;
  const dayPercent = totalBands > 0 ? (doneCount / totalBands) * 100 : 0;
  const allDone = totalBands > 0 && doneCount === totalBands;

  // Graphique : 7 ou 14 derniers jours.
  const chartData = Array.from({ length: chartDays }, (_, index) => {
    const date = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() - (chartDays - 1 - index),
    );

    const dateKey = getLocalDateKey(date);

    const dayRecords = records.filter(
      (record) => getRecordDate(record) === dateKey,
    );

    const production = dayRecords.reduce(
      (total, record) => total + (getProduction(record) ?? 0),
      0,
    );

    return {
      dateKey,
      label:
        chartDays === 7
          ? date.toLocaleDateString("fr-FR", { weekday: "short" })
          : String(date.getDate()),
      fullLabel: date.toLocaleDateString("fr-FR", {
        weekday: "long",
        day: "2-digit",
        month: "long",
      }),
      production,
      hasData: dayRecords.some((record) => getProduction(record) !== null),
    };
  });

  const maxDailyProduction = Math.max(
    1,
    ...chartData.map((day) => day.production),
  );
  const chartTotal = chartData.reduce((sum, day) => sum + day.production, 0);
  const selectedDay = chartData.find((day) => day.dateKey === selectedBar);

  const effectifTotal = bandesActives.reduce((total, bande) => {
    const latest = getLatestRecord(bande.id);

    const effectif = Number(latest?.effectif_restant ?? bande.effectif_initial);

    return total + (Number.isFinite(effectif) ? effectif : 0);
  }, 0);

  const mortaliteTotale = records.reduce((total, record) => {
    const mortalite = Number(record.mortalite_jour);

    return total + (Number.isFinite(mortalite) ? mortalite : 0);
  }, 0);

  const activiteRecente = [...records]
    .sort((a, b) => getRecordDate(b).localeCompare(getRecordDate(a)))
    .slice(0, 5);

  const formatDate = (dateString: string) => {
    if (!dateString) return "Date inconnue";

    const date = new Date(`${dateString.slice(0, 10)}T00:00:00`);

    if (Number.isNaN(date.getTime())) {
      return dateString;
    }

    return date.toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const getBandName = (record: BandRecord) => {
    const bandId = getBandId(record);

    return (
      record.band?.nom ||
      bandes.find((bande) => Number(bande.id) === bandId)?.nom ||
      `Bande ${bandId ?? ""}`
    );
  };

  const evolutionColor =
    productionDifference > 0
      ? COLORS.green
      : productionDifference < 0
        ? COLORS.red
        : COLORS.secondary;

  const heroParallax = scrollY.interpolate({
    inputRange: [0, 220],
    outputRange: [0, -26],
    extrapolate: "clamp",
  });

  const stats: {
    icon: keyof typeof Ionicons.glyphMap;
    value: number;
    label: string;
    color: string;
    emoji: string;
    section: Section;
  }[] = [
    {
      icon: "layers-outline",
      value: bandesActives.length,
      label: "Bandes actives",
      color: COLORS.primary,
      emoji: "🐥",
      section: "Mes bandes",
    },
    {
      icon: "paw-outline",
      value: effectifTotal,
      label: "Effectif actuel",
      color: COLORS.green,
      emoji: "🐔",
      section: "Mes bandes",
    },
    {
      icon: "trending-down-outline",
      value: mortaliteTotale,
      label: "Mortalité cumulée",
      color: COLORS.orange,
      emoji: "📉",
      section: "Historique",
    },
    {
      icon: "clipboard-outline",
      value: records.length,
      label: "Relevés enregistrés",
      color: COLORS.primary,
      emoji: "📋",
      section: "Historique",
    },
  ];

  const renderSidebar = () => (
    <View style={styles.sidebar}>
      <View style={styles.sidebarHeader}>
        <View>
          <Text style={styles.sidebarBrand}>
            ÉLEVAGE<Text style={styles.brandPlus}>+</Text>
          </Text>

          <Text style={styles.sidebarSubtitle}>ESPACE EMPLOYÉ</Text>
        </View>

        <TouchableOpacity
          onPress={() => setSidebarVisible(false)}
          accessibilityLabel="Fermer le menu"
        >
          <Ionicons name="close" size={25} color={COLORS.white} />
        </TouchableOpacity>
      </View>

      <View style={styles.sidebarProfile}>
        <View style={styles.sidebarAvatar}>
          <Text style={styles.sidebarAvatarText}>{initials}</Text>
        </View>

        <View style={{ flex: 1 }}>
          <Text style={styles.sidebarName} numberOfLines={1}>
            {user?.nom || "Employé"}
          </Text>

          <Text style={styles.sidebarRole}>Employé</Text>
        </View>
      </View>

      <Text style={styles.menuLabel}>MENU PRINCIPAL</Text>

      {menuItems.map((item) => {
        const active = activeSection === item.title;

        return (
          <TouchableOpacity
            key={item.title}
            style={[styles.sidebarItem, active && styles.sidebarItemActive]}
            onPress={() => navigateTo(item.title)}
            activeOpacity={0.8}
          >
            <Ionicons
              name={item.icon}
              size={20}
              color={active ? COLORS.primary : "#E8CDB9"}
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

      <View style={{ flex: 1 }} />

      <View style={styles.sidebarDivider} />

      <TouchableOpacity
        style={styles.logoutButton}
        onPress={() => {
          setSidebarVisible(false);
          onLogout?.();
        }}
      >
        <Ionicons name="log-out-outline" size={21} color="#F7B58C" />

        <Text style={styles.logoutText}>Se déconnecter</Text>
      </TouchableOpacity>

      <Text style={styles.sidebarFooter}>Élevage+ · Version employé</Text>
    </View>
  );

  const renderHeader = () => (
    <View style={styles.topHeader}>
      <TouchableOpacity
        style={styles.menuButton}
        onPress={() => setSidebarVisible(true)}
        accessibilityLabel="Ouvrir le menu"
      >
        <Ionicons name="menu" size={25} color={COLORS.text} />
      </TouchableOpacity>

      <View style={{ flex: 1 }}>
        <Text style={styles.headerBrand}>
          ÉLEVAGE<Text style={styles.brandPlus}>+</Text>
        </Text>

        <Text style={styles.headerSubtitle}>ESPACE EMPLOYÉ</Text>
      </View>

      <TouchableOpacity
        style={styles.profileCircle}
        onPress={() => navigateTo("Mon profil")}
      >
        <Text style={styles.profileInitials}>{initials}</Text>
      </TouchableOpacity>
    </View>
  );

  const renderHome = () => (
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
          onRefresh={onRefresh}
          tintColor={COLORS.primary}
          colors={[COLORS.primary]}
        />
      }
      contentContainerStyle={styles.homeContent}
    >
      {/* HERO */}
      <View style={styles.hero}>
        <View style={styles.heroCircleLarge} />
        <View style={styles.heroCircleSmall} />

        <View style={styles.heroTop}>
          <View style={styles.heroTextBlock}>
            <Text style={styles.greeting}>
              {getGreeting(today.getHours())} 👋
            </Text>

            <Text style={styles.userName} numberOfLines={1}>
              {user?.nom || "Employé"}
            </Text>

            <Text style={styles.welcomeText}>
              Voici le résumé de votre activité d'élevage.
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
                  <Art name="hen" size={80} />
                </Floating>

                <Floating
                  style={styles.heroFloatEgg}
                  amplitude={8}
                  duration={1800}
                  delay={300}
                >
                  <Art name="egg" size={28} />
                </Floating>

                <Floating
                  style={styles.heroFloatWheat}
                  amplitude={7}
                  duration={2500}
                  delay={600}
                >
                  <Art name="wheat" size={28} />
                </Floating>
              </>
            )}
          </Animated.View>
        </View>

        <View style={styles.heroActions}>
          <TouchableOpacity
            style={styles.heroPrimaryButton}
            activeOpacity={0.85}
            onPress={() => navigateTo("Suivi journalier")}
          >
            <Ionicons name="clipboard-outline" size={17} color={COLORS.white} />
            <Text style={styles.heroPrimaryText}>Suivi journalier</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.heroSecondaryButton}
            activeOpacity={0.85}
            onPress={() => navigateTo("Historique")}
          >
            <Ionicons name="time-outline" size={17} color={COLORS.primary} />
            <Text style={styles.heroSecondaryText}>Historique</Text>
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
          onPress={onRefresh}
        >
          <Ionicons name="refresh-outline" size={15} color={COLORS.primary} />
          <Text style={styles.refreshChipText}>Actualiser</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.statsGrid}>
          {[0, 1, 2, 3].map((index) => (
            <SkeletonBlock key={index} style={styles.skeletonCard} />
          ))}
        </View>
      ) : (
        <>
          {loadError !== "" && (
            <View style={styles.errorCard}>
              <Ionicons
                name="alert-circle-outline"
                size={22}
                color={COLORS.red}
              />

              <View style={{ flex: 1 }}>
                <Text style={styles.errorText}>{loadError}</Text>

                <TouchableOpacity onPress={loadDashboard}>
                  <Text style={styles.retryText}>Réessayer</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* MA JOURNÉE */}
          {totalBands > 0 && (
            <>
              <View style={styles.sectionHeading}>
                <Text style={styles.sectionTitle}>Ma journée</Text>

                <Text style={styles.sectionSubtitle}>
                  Relevés à enregistrer aujourd'hui.
                </Text>
              </View>

              <Interactive
                style={styles.missionCard}
                layoutStyle={styles.cardLayout}
              >
                <View style={styles.missionHeader}>
                  <View style={styles.missionEmojiBox}>
                    <Text style={styles.missionEmoji}>
                      {allDone ? "🎉" : "📝"}
                    </Text>
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text style={styles.missionTitle}>
                      {allDone
                        ? "Journée terminée, bravo !"
                        : `${totalBands - doneCount} bande(s) à renseigner`}
                    </Text>

                    <Text style={styles.missionSub}>
                      {doneCount} / {totalBands} relevé(s) fait(s)
                    </Text>
                  </View>

                  <Text style={styles.missionPercent}>
                    {Math.round(dayPercent)} %
                  </Text>
                </View>

                <View style={styles.missionTrack}>
                  <GrowProgress
                    percent={dayPercent}
                    style={styles.missionFill}
                  />
                </View>

                {productionByBand.map((band) => (
                  <TouchableOpacity
                    key={band.id}
                    style={styles.missionRow}
                    activeOpacity={0.8}
                    onPress={() => navigateTo("Suivi journalier")}
                  >
                    <Ionicons
                      name={band.done ? "checkmark-circle" : "ellipse-outline"}
                      size={22}
                      color={band.done ? COLORS.green : COLORS.secondary}
                    />

                    <Text
                      style={[
                        styles.missionBand,
                        band.done && styles.missionBandDone,
                      ]}
                      numberOfLines={1}
                    >
                      {band.nom}
                    </Text>

                    {band.done ? (
                      <Text style={styles.missionDoneText}>Fait</Text>
                    ) : (
                      <View style={styles.missionChip}>
                        <Text style={styles.missionChipText}>Saisir</Text>
                        <Ionicons
                          name="arrow-forward"
                          size={12}
                          color={COLORS.white}
                        />
                      </View>
                    )}
                  </TouchableOpacity>
                ))}
              </Interactive>
            </>
          )}

          {/* STATISTIQUES */}
          <View style={styles.sectionHeading}>
            <Text style={styles.sectionTitle}>Vue générale</Text>

            <Text style={styles.sectionSubtitle}>
              Touchez une carte pour ouvrir la rubrique.
            </Text>
          </View>

          <View style={styles.statsGrid}>
            {stats.map((item, index) => (
              <Interactive
                key={item.label}
                layoutStyle={styles.statLayout}
                style={styles.statCard}
                delay={index * 90}
                onPress={() => navigateTo(item.section)}
              >
                <Text style={styles.statWatermark}>{item.emoji}</Text>

                <View style={styles.statTopRow}>
                  <View style={styles.statIcon}>
                    <Ionicons name={item.icon} size={22} color={item.color} />
                  </View>

                  <Ionicons
                    name="arrow-up-outline"
                    size={15}
                    color={COLORS.secondary}
                    style={{ transform: [{ rotate: "45deg" }] }}
                  />
                </View>

                <CountUp value={item.value} style={styles.statValue} />

                <Text style={styles.statLabel}>{item.label}</Text>

                <View
                  style={[styles.statAccent, { backgroundColor: item.color }]}
                />
              </Interactive>
            ))}
          </View>

          {/* PRODUCTION D'ŒUFS */}
          <View style={styles.sectionHeading}>
            <Text style={styles.sectionTitle}>Production d'œufs</Text>

            <Text style={styles.sectionSubtitle}>
              Suivi de la collecte de vos bandes.
            </Text>
          </View>

          <Interactive
            style={styles.productionMainCard}
            layoutStyle={styles.cardLayout}
            onPress={() => navigateTo("Historique")}
          >
            <View style={styles.productionArt}>
              <Art name="basket" size={92} />
            </View>

            <View style={styles.productionMainHeader}>
              <View>
                <Text style={styles.productionMainLabel}>
                  Production enregistrée aujourd'hui
                </Text>

                <Text style={styles.productionMainDate}>
                  {getDateLabel(todayKey)}
                </Text>
              </View>

              <View style={styles.eggIcon}>
                <Ionicons name="egg-outline" size={25} color={COLORS.primary} />
              </View>
            </View>

            <CountUp
              value={productionToday}
              style={styles.productionMainValue}
            />

            <Text style={styles.productionUnit}>alvéoles collectées</Text>

            <View style={styles.productionDivider} />

            <Text style={styles.productionFooterText}>
              {bandsReportingToday} bande(s) avec production renseignée
            </Text>
          </Interactive>

          {/* COMPARAISON AVEC LA VEILLE */}
          <Interactive
            style={styles.productionComparisonCard}
            layoutStyle={styles.cardLayout}
          >
            <View style={styles.comparisonHeader}>
              <Text style={styles.comparisonTitle}>
                Évolution par rapport à hier
              </Text>

              <View style={styles.cardHeaderIcon}>
                <Ionicons
                  name="analytics-outline"
                  size={19}
                  color={COLORS.primary}
                />
              </View>
            </View>

            {comparableBandsCount === 0 ? (
              <Text style={styles.comparisonUnavailable}>
                Comparaison indisponible : aucune bande n'a de production
                renseignée sur les deux journées.
              </Text>
            ) : (
              <>
                <View style={styles.comparisonValues}>
                  <View>
                    <Text style={styles.comparisonLabel}>Aujourd'hui</Text>

                    <CountUp
                      value={productionComparableToday}
                      style={styles.comparisonValue}
                    />
                  </View>

                  <View>
                    <Text style={styles.comparisonLabel}>Hier</Text>

                    <CountUp
                      value={productionComparableYesterday}
                      style={styles.comparisonValue}
                    />
                  </View>
                </View>

                <View style={styles.evolutionRow}>
                  <Ionicons
                    name={
                      productionDifference > 0
                        ? "trending-up"
                        : productionDifference < 0
                          ? "trending-down"
                          : "remove"
                    }
                    size={21}
                    color={evolutionColor}
                  />

                  <Text
                    style={[styles.evolutionText, { color: evolutionColor }]}
                  >
                    {productionDifference > 0 ? "+" : ""}
                    {formatProduction(productionDifference)} alvéole(s)
                    {productionPercentage !== null
                      ? ` (${productionPercentage > 0 ? "+" : ""}${productionPercentage.toFixed(1)} %) `
                      : ""}
                  </Text>
                </View>

                <Text style={styles.comparisonFootnote}>
                  Comparaison sur {comparableBandsCount} bande(s) ayant des
                  données les deux jours.
                </Text>
              </>
            )}
          </Interactive>

          {/* PRODUCTION HEBDOMADAIRE */}
          <Interactive
            style={styles.weeklyProductionCard}
            layoutStyle={styles.cardLayoutLarge}
          >
            <View style={styles.weeklyArt}>
              <Art name="egg" size={78} />
            </View>

            <View style={styles.weeklyIcon}>
              <Ionicons
                name="calendar-outline"
                size={23}
                color={COLORS.primary}
              />
            </View>

            <View style={{ flex: 1 }}>
              <Text style={styles.weeklyLabel}>Production de la semaine</Text>

              <CountUp value={productionThisWeek} style={styles.weeklyValue} />

              <Text style={styles.weeklyDescription}>
                Depuis lundi · {daysWithProduction} jour(s) avec relevé
              </Text>
            </View>
          </Interactive>

          {/* GRAPHIQUE INTERACTIF */}
          <View style={styles.sectionHeading}>
            <Text style={styles.sectionTitle}>Évolution de la production</Text>

            <Text style={styles.sectionSubtitle}>
              Production quotidienne enregistrée.
            </Text>
          </View>

          <Interactive
            style={styles.chartCard}
            layoutStyle={styles.cardLayoutLarge}
          >
            <View style={styles.chartHeader}>
              <View>
                <Text style={styles.chartTitle}>Alvéoles par jour</Text>
                <Text style={styles.chartTotal}>
                  Total : {formatProduction(chartTotal)} sur {chartDays} jours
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
                    {selectedDay.hasData
                      ? `${formatProduction(selectedDay.production)} alvéoles`
                      : "Aucun relevé"}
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

            <View style={styles.chartBars}>
              {chartData.map((day) => {
                const barHeight = day.hasData
                  ? Math.max(6, (day.production / maxDailyProduction) * 120)
                  : 3;

                const isToday = day.dateKey === todayKey;
                const isSelected = day.dateKey === selectedBar;

                return (
                  <TouchableOpacity
                    key={`${chartDays}-${day.dateKey}`}
                    style={styles.chartColumn}
                    activeOpacity={0.7}
                    onPress={() =>
                      setSelectedBar(isSelected ? null : day.dateKey)
                    }
                  >
                    <View style={styles.chartBarContainer}>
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
                            opacity: !day.hasData
                              ? 0.2
                              : selectedBar && !isSelected
                                ? 0.4
                                : 1,
                          },
                        ]}
                      />
                    </View>

                    <Text
                      style={[
                        styles.chartDay,
                        (isToday || isSelected) && styles.chartDayActive,
                      ]}
                    >
                      {day.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.chartFootnote}>
              Les jours sans relevé apparaissent en bas, très clairs.
            </Text>
          </Interactive>

          {/* PRODUCTION PAR BANDE */}
          <View style={styles.sectionHeading}>
            <Text style={styles.sectionTitle}>Production par bande</Text>

            <Text style={styles.sectionSubtitle}>
              Collecte enregistrée aujourd'hui.
            </Text>
          </View>

          <Interactive
            style={styles.bandProductionCard}
            layoutStyle={styles.cardLayoutLarge}
          >
            {productionByBand.length === 0 ? (
              <View style={styles.emptyBlock}>
                <View style={styles.emptyIllustration}>
                  <Art name="hen" size={48} />
                </View>

                <Text style={styles.noProductionText}>
                  Aucune bande active ne vous est affectée.
                </Text>
              </View>
            ) : (
              productionByBand.map((item, index) => {
                const percent =
                  productionToday > 0
                    ? (item.production / productionToday) * 100
                    : 0;

                return (
                  <View
                    key={item.id}
                    style={[
                      styles.bandProductionRow,
                      index === productionByBand.length - 1 &&
                        styles.bandProductionRowLast,
                    ]}
                  >
                    <View style={styles.bandProductionIcon}>
                      <Art name="egg" size={28} />
                    </View>

                    <View style={{ flex: 1 }}>
                      <Text style={styles.bandProductionName}>{item.nom}</Text>

                      {item.hasProduction ? (
                        <View style={styles.bandTrack}>
                          <GrowProgress
                            percent={percent}
                            style={styles.bandFill}
                          />
                        </View>
                      ) : (
                        <Text style={styles.bandProductionStatus}>
                          Aucun relevé de production aujourd'hui
                        </Text>
                      )}
                    </View>

                    <Text style={styles.bandProductionValue}>
                      {item.hasProduction
                        ? formatProduction(item.production)
                        : "—"}
                    </Text>
                  </View>
                );
              })
            )}
          </Interactive>

          {/* RACCOURCIS ILLUSTRÉS */}
          <View style={styles.sectionHeading}>
            <Text style={styles.sectionTitle}>Mon espace de travail</Text>

            <Text style={styles.sectionSubtitle}>
              Accédez rapidement à vos modules.
            </Text>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.shortcutsScroll}
            contentContainerStyle={styles.shortcutsContent}
            decelerationRate="fast"
            snapToInterval={246}
          >
            {menuItems
              .filter((item) => item.title !== "Tableau de bord")
              .map((item, index) => {
                const visual = shortcutVisuals[item.title];

                return (
                  <Interactive
                    key={item.title}
                    style={styles.shortcutCard}
                    delay={index * 100}
                    onPress={() => navigateTo(item.title)}
                  >
                    <View
                      style={[
                        styles.shortcutVisual,
                        { backgroundColor: visual.tint },
                      ]}
                    >
                      {PHOTOS[item.title] ? (
                        <Visual
                          photo={PHOTOS[item.title]}
                          art={visual.art}
                          size={110}
                          cover
                        />
                      ) : (
                        <>
                          <Floating
                            style={styles.shortcutArtSmall}
                            amplitude={5}
                            delay={index * 200}
                          >
                            <Art name={visual.artSmall} size={42} />
                          </Floating>

                          <Floating
                            style={styles.shortcutArtMain}
                            amplitude={4}
                            duration={2600}
                          >
                            <Art name={visual.art} size={80} />
                          </Floating>
                        </>
                      )}

                      <View style={styles.shortcutBadge}>
                        <Text style={styles.shortcutBadgeText}>
                          {visual.badge}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.shortcutBody}>
                      <View style={styles.shortcutTitleRow}>
                        <Ionicons
                          name={item.icon}
                          size={16}
                          color={COLORS.primary}
                        />
                        <Text style={styles.shortcutTitle} numberOfLines={1}>
                          {item.title}
                        </Text>
                      </View>

                      <Text
                        style={styles.shortcutDescription}
                        numberOfLines={2}
                      >
                        {item.description}
                      </Text>

                      <View style={styles.shortcutFooter}>
                        <View style={styles.shortcutMeta}>
                          <Ionicons
                            name="checkmark-circle-outline"
                            size={14}
                            color={COLORS.green}
                          />
                          <Text style={styles.shortcutMetaText}>
                            Accès direct
                          </Text>
                        </View>

                        <View style={styles.shortcutButton}>
                          <Text style={styles.shortcutButtonText}>Ouvrir</Text>
                        </View>
                      </View>
                    </View>
                  </Interactive>
                );
              })}
          </ScrollView>

          {/* ACTIVITÉ RÉCENTE (dépliable) */}
          <View style={styles.sectionHeading}>
            <Text style={styles.sectionTitle}>Activité récente</Text>

            <Text style={styles.sectionSubtitle}>
              Touchez un relevé pour voir le détail.
            </Text>
          </View>

          <Interactive
            style={styles.activityCard}
            layoutStyle={styles.cardLayout}
          >
            {activiteRecente.length === 0 ? (
              <View style={styles.emptyActivity}>
                <View style={styles.emptyIllustration}>
                  <Art name="basket" size={48} />
                </View>

                <Text style={styles.emptyActivityText}>
                  Aucun relevé enregistré pour le moment.
                </Text>

                <TouchableOpacity
                  style={styles.emptyButton}
                  activeOpacity={0.85}
                  onPress={() => navigateTo("Suivi journalier")}
                >
                  <Text style={styles.emptyButtonText}>
                    Enregistrer un relevé
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              activiteRecente.map((record, index) => {
                const expanded = expandedRecordId === record.id;

                return (
                  <View
                    key={record.id}
                    style={[
                      styles.activityItem,
                      index === activiteRecente.length - 1 &&
                        styles.activityRowLast,
                    ]}
                  >
                    <Pressable
                      style={styles.activityRow}
                      onPress={() => toggleRecord(record.id)}
                    >
                      <View style={styles.activityIcon}>
                        <Ionicons
                          name="clipboard-outline"
                          size={19}
                          color={COLORS.primary}
                        />
                      </View>

                      <View style={{ flex: 1 }}>
                        <Text style={styles.activityBand}>
                          {getBandName(record)}
                        </Text>

                        <Text style={styles.activityDate}>
                          {formatDate(record.date_releve)}
                        </Text>

                        <Text style={styles.activityDetails}>
                          Mortalité : {record.mortalite_jour ?? 0}
                          {"  "}•{"  "}
                          Effectif : {record.effectif_restant ?? "—"}
                        </Text>
                      </View>

                      <Ionicons
                        name={expanded ? "chevron-up" : "chevron-down"}
                        size={18}
                        color={COLORS.secondary}
                      />
                    </Pressable>

                    {expanded && (
                      <View style={styles.activityExpanded}>
                        <View style={styles.expandedGrid}>
                          <View style={styles.expandedCell}>
                            <Text style={styles.expandedLabel}>
                              🥚 Alvéoles
                            </Text>
                            <Text style={styles.expandedValue}>
                              {displayValue(record.alveoles_collectees)}
                            </Text>
                          </View>

                          <View style={styles.expandedCell}>
                            <Text style={styles.expandedLabel}>🌾 Sacs</Text>
                            <Text style={styles.expandedValue}>
                              {displayValue(record.nombre_sacs)}
                            </Text>
                          </View>

                          <View style={styles.expandedCell}>
                            <Text style={styles.expandedLabel}>💧 Eau</Text>
                            <Text style={styles.expandedValue}>
                              {displayValue(record.eau_litres, " L")}
                            </Text>
                          </View>
                        </View>

                        <TouchableOpacity
                          style={styles.expandedButton}
                          activeOpacity={0.85}
                          onPress={() => navigateTo("Historique")}
                        >
                          <Text style={styles.expandedButtonText}>
                            Voir tout l'historique
                          </Text>
                          <Ionicons
                            name="arrow-forward"
                            size={13}
                            color={COLORS.white}
                          />
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                );
              })
            )}
          </Interactive>

          {/* MISSION */}
          <View style={styles.infoCard}>
            <Floating amplitude={4}>
              <View style={styles.infoIllustration}>
                <Art name="hen" size={38} />
              </View>
            </Floating>

            <View style={{ flex: 1 }}>
              <Text style={styles.infoTitle}>Votre mission</Text>

              <Text style={styles.infoText}>
                Consultez vos bandes affectées et assurez régulièrement leur
                suivi journalier.
              </Text>
            </View>
          </View>
        </>
      )}

      <Text style={styles.footer}>Élevage+ · Gestion et suivi d'élevage</Text>

      <View style={{ height: 70 }} />
    </Animated.ScrollView>
  );

  const renderProfile = () => (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.pageContent}
    >
      <View style={styles.profileCard}>
        <View style={styles.largeAvatar}>
          <Text style={styles.largeAvatarText}>{initials}</Text>
        </View>

        <Text style={styles.profileName}>{user?.nom || "Employé"}</Text>

        <Text style={styles.profileRole}>EMPLOYÉ</Text>
      </View>

      <View style={styles.detailsCard}>
        <Text style={styles.detailsTitle}>Informations personnelles</Text>

        <View style={styles.detailRow}>
          <Ionicons name="person-outline" size={20} color={COLORS.primary} />

          <View style={{ flex: 1 }}>
            <Text style={styles.detailLabel}>Nom complet</Text>

            <Text style={styles.detailValue}>
              {user?.nom || "Non renseigné"}
            </Text>
          </View>
        </View>

        <View style={styles.detailRow}>
          <Ionicons name="mail-outline" size={20} color={COLORS.primary} />

          <View style={{ flex: 1 }}>
            <Text style={styles.detailLabel}>Adresse e-mail</Text>

            <Text style={styles.detailValue}>
              {user?.email || "Non renseignée"}
            </Text>
          </View>
        </View>

        <View style={styles.detailRow}>
          <Ionicons
            name="shield-checkmark-outline"
            size={20}
            color={COLORS.primary}
          />

          <View style={{ flex: 1 }}>
            <Text style={styles.detailLabel}>Rôle</Text>

            <Text style={styles.detailValue}>EMPLOYEE</Text>
          </View>
        </View>
      </View>
    </ScrollView>
  );

  const renderContent = () => {
    switch (activeSection) {
      case "Tableau de bord":
        return renderHome();

      case "Mes bandes":
        return <BandesScreen role="EMPLOYEE" />;

      case "Suivi journalier":
        return <DailyTrackingScreen />;

      case "Historique":
        return <HistoryScreen />;

      case "Inventaire physique":
        return <InventoryScreen role="EMPLOYEE" />;

      case "Mon profil":
        return renderProfile();

      default:
        return renderHome();
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />

      {renderHeader()}

      <View style={styles.content}>{renderContent()}</View>

      {/* BOUTON D'ACTION FLOTTANT */}
      {activeSection === "Tableau de bord" && (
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
                    onPress={() => navigateTo(action.section)}
                  >
                    <Text style={styles.fabActionLabel}>{action.label}</Text>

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

      <Modal
        visible={sidebarVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setSidebarVisible(false)}
      >
        <View style={styles.drawerOverlay}>
          <TouchableOpacity
            style={styles.drawerBackdrop}
            activeOpacity={1}
            onPress={() => setSidebarVisible(false)}
          />

          {renderSidebar()}
        </View>
      </Modal>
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

  topHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 12,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  menuButton: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: COLORS.background,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },

  headerBrand: {
    fontSize: 19,
    fontWeight: "900",
    color: COLORS.text,
  },

  brandPlus: {
    color: COLORS.primary,
  },

  headerSubtitle: {
    fontSize: 9,
    color: COLORS.secondary,
    fontWeight: "800",
    letterSpacing: 1.3,
  },

  profileCircle: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },

  profileInitials: {
    color: COLORS.primary,
    fontWeight: "900",
    fontSize: 14,
  },

  content: {
    flex: 1,
  },

  homeContent: {
    padding: 20,
    paddingBottom: 35,
  },

  /* ---------- HERO ---------- */
  hero: {
    padding: 20,
    backgroundColor: COLORS.primaryLight,
    borderRadius: 28,
    marginBottom: 14,
    overflow: "hidden",
  },

  heroCircleLarge: {
    position: "absolute",
    width: 190,
    height: 190,
    borderRadius: 95,
    backgroundColor: "rgba(242, 107, 29, 0.12)",
    right: -50,
    top: -60,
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
    fontSize: 25,
    fontWeight: "900",
    color: COLORS.text,
    marginTop: 5,
  },

  welcomeText: {
    color: COLORS.secondary,
    fontSize: 12,
    marginTop: 8,
    lineHeight: 18,
  },

  heroIllustration: {
    width: 116,
    height: 116,
    alignItems: "center",
    justifyContent: "center",
  },

  heroBigCircle: {
    width: 98,
    height: 98,
    borderRadius: 49,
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

  /* ---------- EN DIRECT ---------- */
  liveRow: {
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

  /* ---------- SECTIONS ---------- */
  sectionHeading: {
    marginBottom: 15,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: "900",
    color: COLORS.text,
  },

  sectionSubtitle: {
    fontSize: 12,
    color: COLORS.secondary,
    marginTop: 4,
  },

  cardLayout: {
    marginBottom: 15,
  },

  cardLayoutLarge: {
    marginBottom: 27,
  },

  cardHeaderIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },

  /* ---------- MA JOURNÉE ---------- */
  missionCard: {
    backgroundColor: COLORS.white,
    borderRadius: 24,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...softShadow,
  },

  missionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  missionEmojiBox: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },

  missionEmoji: {
    fontSize: 23,
  },

  missionTitle: {
    fontSize: 14,
    fontWeight: "900",
    color: COLORS.text,
  },

  missionSub: {
    fontSize: 11,
    color: COLORS.secondary,
    marginTop: 3,
  },

  missionPercent: {
    fontSize: 17,
    fontWeight: "900",
    color: COLORS.primary,
  },

  missionTrack: {
    height: 8,
    borderRadius: 5,
    backgroundColor: COLORS.background,
    overflow: "hidden",
    marginTop: 14,
    marginBottom: 8,
  },

  missionFill: {
    height: "100%",
    borderRadius: 5,
    backgroundColor: COLORS.green,
  },

  missionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },

  missionBand: {
    flex: 1,
    fontSize: 13,
    fontWeight: "800",
    color: COLORS.text,
  },

  missionBandDone: {
    color: COLORS.secondary,
    textDecorationLine: "line-through",
  },

  missionDoneText: {
    fontSize: 11,
    fontWeight: "800",
    color: COLORS.green,
  },

  missionChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: COLORS.primary,
    paddingVertical: 6,
    paddingHorizontal: 11,
    borderRadius: 10,
  },

  missionChipText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: "800",
  },

  /* ---------- STATS ---------- */
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 15,
  },

  statLayout: {
    width: "48%",
    marginBottom: 12,
  },

  statCard: {
    minHeight: 140,
    backgroundColor: COLORS.white,
    borderRadius: 24,
    padding: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: "hidden",
    ...softShadow,
  },

  skeletonCard: {
    width: "48%",
    height: 140,
    borderRadius: 24,
    marginBottom: 12,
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

  statIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: COLORS.primaryLight,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },

  statValue: {
    color: COLORS.text,
    fontSize: 24,
    fontWeight: "900",
  },

  statLabel: {
    color: COLORS.secondary,
    fontSize: 11,
    marginTop: 5,
    marginBottom: 6,
  },

  /* ---------- PRODUCTION (carte brun foncé) ---------- */
  productionMainCard: {
    backgroundColor: COLORS.dark,
    borderRadius: 26,
    padding: 20,
    overflow: "hidden",
    ...softShadow,
  },

  productionArt: {
    position: "absolute",
    right: 8,
    bottom: 26,
    opacity: 0.9,
  },

  productionMainHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  productionMainLabel: {
    color: "#F6D9C5",
    fontSize: 12,
    fontWeight: "700",
  },

  productionMainDate: {
    color: "#E7B99B",
    fontSize: 10,
    marginTop: 5,
  },

  eggIcon: {
    width: 45,
    height: 45,
    borderRadius: 15,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },

  productionMainValue: {
    color: COLORS.white,
    fontSize: 38,
    fontWeight: "900",
    marginTop: 15,
  },

  productionUnit: {
    color: "#F6D9C5",
    fontSize: 12,
    marginTop: 2,
  },

  productionDivider: {
    height: 1,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    marginVertical: 15,
  },

  productionFooterText: {
    color: "#F6D9C5",
    fontSize: 11,
  },

  /* ---------- COMPARAISON ---------- */
  productionComparisonCard: {
    backgroundColor: COLORS.white,
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...softShadow,
  },

  comparisonHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  comparisonTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: "900",
  },

  comparisonUnavailable: {
    color: COLORS.secondary,
    fontSize: 11,
    lineHeight: 18,
    marginTop: 15,
  },

  comparisonValues: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 20,
  },

  comparisonLabel: {
    color: COLORS.secondary,
    fontSize: 10,
  },

  comparisonValue: {
    color: COLORS.text,
    fontSize: 22,
    fontWeight: "900",
    marginTop: 5,
  },

  evolutionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 18,
  },

  evolutionText: {
    fontSize: 12,
    fontWeight: "900",
    flexShrink: 1,
  },

  comparisonFootnote: {
    color: COLORS.secondary,
    fontSize: 10,
    marginTop: 10,
  },

  /* ---------- HEBDOMADAIRE ---------- */
  weeklyProductionCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.primaryLight,
    borderRadius: 24,
    padding: 18,
    gap: 13,
    overflow: "hidden",
  },

  weeklyArt: {
    position: "absolute",
    right: 10,
    bottom: -6,
    opacity: 0.9,
  },

  weeklyIcon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: COLORS.white,
    alignItems: "center",
    justifyContent: "center",
  },

  weeklyLabel: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: "700",
  },

  weeklyValue: {
    color: COLORS.primary,
    fontSize: 28,
    fontWeight: "900",
    marginTop: 4,
  },

  weeklyDescription: {
    color: COLORS.secondary,
    fontSize: 10,
    marginTop: 4,
  },

  /* ---------- PRODUCTION PAR BANDE ---------- */
  bandProductionCard: {
    backgroundColor: COLORS.white,
    borderRadius: 24,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...softShadow,
  },

  bandProductionRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 11,
  },

  bandProductionRowLast: {
    borderBottomWidth: 0,
  },

  bandProductionIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },

  bandProductionName: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: "900",
  },

  bandProductionStatus: {
    color: COLORS.secondary,
    fontSize: 9,
    marginTop: 4,
  },

  bandTrack: {
    height: 6,
    borderRadius: 4,
    backgroundColor: COLORS.background,
    overflow: "hidden",
    marginTop: 8,
  },

  bandFill: {
    height: "100%",
    borderRadius: 4,
    backgroundColor: COLORS.primary,
  },

  bandProductionValue: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: "900",
  },

  emptyBlock: {
    alignItems: "center",
    paddingVertical: 18,
  },

  emptyIllustration: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },

  noProductionText: {
    color: COLORS.secondary,
    fontSize: 11,
    textAlign: "center",
    marginTop: 12,
  },

  /* ---------- GRAPHIQUE ---------- */
  chartCard: {
    backgroundColor: COLORS.white,
    borderRadius: 24,
    padding: 16,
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

  chartTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: COLORS.text,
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

  chartBars: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    minHeight: 160,
  },

  chartColumn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "flex-end",
  },

  chartBarContainer: {
    height: 125,
    width: "70%",
    justifyContent: "flex-end",
    alignItems: "center",
  },

  chartBar: {
    width: "100%",
    borderRadius: 8,
    minHeight: 3,
  },

  chartDay: {
    color: COLORS.secondary,
    fontSize: 10,
    marginTop: 9,
    textTransform: "capitalize",
  },

  chartDayActive: {
    color: COLORS.text,
    fontWeight: "900",
  },

  chartFootnote: {
    color: COLORS.secondary,
    fontSize: 9,
    marginTop: 15,
    textAlign: "center",
  },

  /* ---------- RACCOURCIS ---------- */
  shortcutsScroll: {
    marginHorizontal: -20,
    marginBottom: 14,
  },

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
    height: 120,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },

  shortcutArtMain: {
    marginTop: 6,
  },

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

  shortcutBody: {
    padding: 14,
  },

  shortcutTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },

  shortcutTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: "900",
    color: COLORS.text,
  },

  shortcutDescription: {
    fontSize: 11,
    color: COLORS.secondary,
    lineHeight: 16,
    marginTop: 6,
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

  /* ---------- ACTIVITÉ ---------- */
  activityCard: {
    backgroundColor: COLORS.white,
    borderRadius: 24,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...softShadow,
  },

  activityItem: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  activityRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 15,
    gap: 11,
  },

  activityRowLast: {
    borderBottomWidth: 0,
  },

  activityIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: COLORS.primaryLight,
    justifyContent: "center",
    alignItems: "center",
  },

  activityBand: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: "900",
  },

  activityDate: {
    color: COLORS.secondary,
    fontSize: 10,
    marginTop: 4,
  },

  activityDetails: {
    color: COLORS.secondary,
    fontSize: 10,
    marginTop: 5,
  },

  activityExpanded: {
    backgroundColor: COLORS.background,
    borderRadius: 16,
    padding: 12,
    marginBottom: 14,
  },

  expandedGrid: {
    flexDirection: "row",
    gap: 8,
  },

  expandedCell: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: "center",
  },

  expandedLabel: {
    fontSize: 10,
    color: COLORS.secondary,
  },

  expandedValue: {
    fontSize: 15,
    fontWeight: "900",
    color: COLORS.text,
    marginTop: 4,
  },

  expandedButton: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.dark,
    paddingVertical: 8,
    paddingHorizontal: 13,
    borderRadius: 11,
    marginTop: 12,
  },

  expandedButtonText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: "800",
  },

  emptyActivity: {
    alignItems: "center",
    paddingVertical: 22,
    gap: 12,
  },

  emptyActivityText: {
    color: COLORS.secondary,
    fontSize: 11,
    textAlign: "center",
  },

  emptyButton: {
    backgroundColor: COLORS.dark,
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 12,
  },

  emptyButtonText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: "800",
  },

  infoCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    padding: 16,
    backgroundColor: COLORS.white,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: 12,
  },

  infoIllustration: {
    width: 52,
    height: 52,
    borderRadius: 17,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },

  infoTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: COLORS.text,
  },

  infoText: {
    fontSize: 11,
    color: COLORS.secondary,
    lineHeight: 17,
    marginTop: 4,
  },

  footer: {
    textAlign: "center",
    color: COLORS.secondary,
    fontSize: 10,
    marginTop: 28,
  },

  errorCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    padding: 15,
    backgroundColor: "#FCE9E5",
    borderRadius: 16,
    marginBottom: 18,
  },

  errorText: {
    color: "#9B2F28",
    fontSize: 12,
    lineHeight: 18,
  },

  retryText: {
    color: COLORS.primary,
    fontWeight: "900",
    fontSize: 12,
    marginTop: 8,
  },

  /* ---------- BOUTON FLOTTANT ---------- */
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

  /* ---------- SIDEBAR ---------- */
  drawerOverlay: {
    flex: 1,
    flexDirection: "row",
    backgroundColor: "rgba(60, 25, 8, 0.5)",
  },

  drawerBackdrop: {
    ...StyleSheet.absoluteFill,
  },

  sidebar: {
    width: 285,
    maxWidth: "82%",
    backgroundColor: COLORS.text,
    paddingHorizontal: 19,
    paddingTop: 52,
    paddingBottom: 25,
  },

  sidebarHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 30,
  },

  sidebarBrand: {
    color: COLORS.white,
    fontSize: 22,
    fontWeight: "900",
  },

  sidebarSubtitle: {
    color: "#D9B7A0",
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1.4,
    marginTop: 4,
  },

  sidebarProfile: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: 14,
    backgroundColor: "#6E3515",
    marginBottom: 30,
  },

  sidebarAvatar: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },

  sidebarAvatarText: {
    color: COLORS.primary,
    fontWeight: "900",
  },

  sidebarName: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: "800",
  },

  sidebarRole: {
    color: "#D9B7A0",
    fontSize: 10,
    marginTop: 4,
  },

  menuLabel: {
    color: "#C9A58E",
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1.2,
    marginBottom: 13,
    marginLeft: 5,
  },

  sidebarItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginBottom: 5,
    gap: 12,
  },

  sidebarItemActive: {
    backgroundColor: COLORS.primaryLight,
  },

  sidebarItemText: {
    flex: 1,
    color: "#F1DBCB",
    fontSize: 12,
    fontWeight: "600",
  },

  sidebarItemTextActive: {
    color: COLORS.primary,
    fontWeight: "900",
  },

  activeIndicator: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.primary,
  },

  sidebarDivider: {
    height: 1,
    backgroundColor: "#7A4220",
    marginBottom: 15,
  },

  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    gap: 12,
  },

  logoutText: {
    color: "#F7B58C",
    fontSize: 12,
    fontWeight: "800",
  },

  sidebarFooter: {
    color: "#C9A58E",
    fontSize: 9,
    textAlign: "center",
    marginTop: 18,
  },

  /* ---------- PROFIL ---------- */
  pageContent: {
    padding: 20,
  },

  profileCard: {
    alignItems: "center",
    backgroundColor: COLORS.white,
    borderRadius: 24,
    padding: 25,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...softShadow,
  },

  largeAvatar: {
    width: 82,
    height: 82,
    borderRadius: 25,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },

  largeAvatarText: {
    color: COLORS.primary,
    fontSize: 27,
    fontWeight: "900",
  },

  profileName: {
    fontSize: 20,
    fontWeight: "900",
    color: COLORS.text,
    marginTop: 14,
  },

  profileRole: {
    color: COLORS.primary,
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1.5,
    marginTop: 6,
  },

  detailsCard: {
    backgroundColor: COLORS.white,
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: 18,
    ...softShadow,
  },

  detailsTitle: {
    color: COLORS.text,
    fontWeight: "900",
    fontSize: 15,
    marginBottom: 20,
  },

  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    marginBottom: 20,
  },

  detailLabel: {
    color: COLORS.secondary,
    fontSize: 10,
  },

  detailValue: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: "700",
    marginTop: 4,
  },
});
