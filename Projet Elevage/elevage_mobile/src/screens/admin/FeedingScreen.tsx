import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

import {
  FeedingData,
  DailyFeedingSummary,
  getFeedingData,
  getDailyFeedingSummary,
} from "../../services/feedingService";

const COLORS = {
  primary: "#F26B1D", // orange vif
  primaryLight: "#FCE5D4", // pêche clair
  dark: "#8B3A0F", // brun foncé
  background: "#EDE3DD", // beige rosé
  white: "#FFFFFF",
  text: "#5A2A0F", // brun très foncé
  muted: "#A08675", // brun clair
  border: "#E6D8CE",
  green: "#648B69",
  greenLight: "#E8F1E8",
  orange: "#F59A4B",
  orangeLight: "#FDEBD6",
  blue: "#3985C8",
  blueLight: "#EAF3FC",
};

const formatNumber = (value: number, suffix = "") =>
  `${Number(value || 0).toLocaleString("fr-FR", {
    maximumFractionDigits: 2,
  })}${suffix}`;

const formatDate = (date: string) => {
  if (!date) return "Date inconnue";

  const parsed = new Date(`${date.slice(0, 10)}T00:00:00`);

  return Number.isNaN(parsed.getTime())
    ? date
    : parsed.toLocaleDateString("fr-FR", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      });
};

interface FeedingScreenProps {
  farmId: number;
}

export default function FeedingScreen({ farmId }: FeedingScreenProps) {
  const [data, setData] = useState<FeedingData | null>(null);
  const [dailySummary, setDailySummary] = useState<DailyFeedingSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const result = await getFeedingData(farmId);

      setData(result);
      setDailySummary(getDailyFeedingSummary(result.records));

      if (
        result.errors.records ||
        result.errors.stock ||
        result.errors.deliveries
      ) {
        console.warn(
          "Certaines données d'alimentation n'ont pas été chargées :",
          {
            releves: result.errors.records,
            stock: result.errors.stock,
            livraisons: result.errors.deliveries,
          },
        );
      }
    } catch (error) {
      console.error("Erreur chargement alimentation :", error);
      Alert.alert(
        "Erreur",
        "Impossible de récupérer les données d'alimentation.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [farmId]);

  useEffect(() => {
    setLoading(true);
    loadData();
  }, [loadData]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const totalSacsConsommes = dailySummary.reduce(
    (total, item) => total + item.nombre_sacs,
    0,
  );

  const totalKgConsommes = dailySummary.reduce(
    (total, item) => total + item.quantite_aliment_kg,
    0,
  );

  const totalEau = dailySummary.reduce(
    (total, item) => total + item.eau_litres,
    0,
  );

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Chargement de l'alimentation...</Text>
      </View>
    );
  }

  if (!data) {
    return (
      <View style={styles.centered}>
        <View style={styles.emptyIllustration}>
          <Text style={styles.emptyEmoji}>🌾</Text>
        </View>
        <Text style={styles.emptyText}>Données indisponibles.</Text>
        <Text style={styles.retryText} onPress={loadData}>
          Réessayer
        </Text>
      </View>
    );
  }

  const renderEmpty = (message: string, emoji: string) => (
    <View style={styles.emptyCard}>
      <View style={styles.emptyIllustrationSmall}>
        <Text style={styles.emptyEmojiSmall}>{emoji}</Text>
      </View>
      <Text style={styles.emptyText}>{message}</Text>
    </View>
  );

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={COLORS.primary}
          colors={[COLORS.primary]}
        />
      }
      showsVerticalScrollIndicator={false}
    >
      {/* Bandeau illustré */}
      <View style={styles.hero}>
        <View style={styles.heroCircleLarge} />
        <View style={styles.heroCircleSmall} />

        <View style={styles.heroTextBlock}>
          <Text style={styles.title}>Alimentation</Text>
          <Text style={styles.subtitle}>
            Suivi des stocks et des consommations
          </Text>
        </View>

        <View style={styles.heroIllustration}>
          <View style={styles.heroBigCircle}>
            <Text style={styles.heroBigEmoji}>🌾</Text>
          </View>
          <Text style={styles.heroFloatChicken}>🐔</Text>
          <Text style={styles.heroFloatEgg}>🥚</Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Vue générale</Text>

      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <Text style={styles.statWatermark}>🌽</Text>
          <View
            style={[styles.statIcon, { backgroundColor: COLORS.primaryLight }]}
          >
            <Ionicons name="cube-outline" size={21} color={COLORS.primary} />
          </View>
          <Text style={styles.statLabel}>Types d'aliments</Text>
          <Text style={styles.statValue}>
            {data.stock.nombre_types_aliments}
          </Text>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statWatermark}>📦</Text>
          <View
            style={[styles.statIcon, { backgroundColor: COLORS.orangeLight }]}
          >
            <Ionicons name="archive-outline" size={21} color={COLORS.orange} />
          </View>
          <Text style={styles.statLabel}>Sacs consommés</Text>
          <Text style={styles.statValue}>
            {formatNumber(totalSacsConsommes)}
          </Text>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statWatermark}>💧</Text>
          <View
            style={[styles.statIcon, { backgroundColor: COLORS.blueLight }]}
          >
            <Ionicons name="water-outline" size={21} color={COLORS.blue} />
          </View>
          <Text style={styles.statLabel}>Eau consommée</Text>
          <Text style={styles.statValue}>{formatNumber(totalEau, " L")}</Text>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statWatermark}>⚖️</Text>
          <View
            style={[styles.statIcon, { backgroundColor: COLORS.greenLight }]}
          >
            <Ionicons name="scale-outline" size={21} color={COLORS.green} />
          </View>
          <Text style={styles.statLabel}>Aliment consommé</Text>
          <Text style={styles.statValue}>
            {formatNumber(totalKgConsommes, " kg")}
          </Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Stock disponible</Text>

      {(data.stock?.stocks ?? []).length === 0
        ? renderEmpty("Aucun stock alimentaire enregistré.", "🌾")
        : (data.stock?.stocks ?? []).map((item) => (
            <View key={item.code_aliment} style={styles.stockCard}>
              <View style={styles.stockHeader}>
                <View style={styles.stockIcon}>
                  <Text style={styles.stockEmoji}>🌾</Text>
                </View>

                <Text style={styles.stockName}>{item.code_aliment}</Text>

                <View style={styles.stockBadge}>
                  <Text style={styles.stockBadgeText}>
                    {formatNumber(item.stock_disponible)} sacs
                  </Text>
                </View>
              </View>

              <View style={styles.stockDetails}>
                <Text style={styles.detailText}>
                  Reçu : {formatNumber(item.total_recu)} sacs
                </Text>
                <Text style={styles.detailText}>
                  Consommé : {formatNumber(item.total_consomme)} sacs
                </Text>
              </View>

              <View style={styles.progressBackground}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${
                        item.total_recu > 0
                          ? Math.min(
                              100,
                              Math.max(
                                0,
                                (item.stock_disponible / item.total_recu) * 100,
                              ),
                            )
                          : 0
                      }%`,
                    },
                  ]}
                />
              </View>
            </View>
          ))}

      <Text style={styles.sectionTitle}>Consommations quotidiennes</Text>

      {dailySummary.length === 0
        ? renderEmpty("Aucun relevé d'alimentation disponible.", "📋")
        : dailySummary.map((item) => (
            <View key={item.date} style={styles.historyCard}>
              <View style={styles.historyHeader}>
                <View style={styles.historyDateRow}>
                  <View style={styles.historyIcon}>
                    <Ionicons
                      name="calendar-outline"
                      size={16}
                      color={COLORS.primary}
                    />
                  </View>
                  <Text style={styles.historyDate}>
                    {formatDate(item.date)}
                  </Text>
                </View>

                <View style={styles.historyPill}>
                  <Text style={styles.historyBands}>
                    {item.nombre_bandes} relevé(s)
                  </Text>
                </View>
              </View>

              <View style={styles.historyRow}>
                <Text style={styles.detailText}>🌾 Aliment</Text>
                <Text style={styles.historyValue}>
                  {formatNumber(item.nombre_sacs)} sacs
                </Text>
              </View>

              <View style={styles.historyRow}>
                <Text style={styles.detailText}>⚖️ Quantité</Text>
                <Text style={styles.historyValue}>
                  {formatNumber(item.quantite_aliment_kg)} kg
                </Text>
              </View>

              <View style={styles.historyRow}>
                <Text style={styles.detailText}>💧 Eau</Text>
                <Text style={styles.historyValue}>
                  {formatNumber(item.eau_litres)} L
                </Text>
              </View>
            </View>
          ))}

      <Text style={styles.sectionTitle}>Derniers approvisionnements</Text>

      {data.deliveries.length === 0
        ? renderEmpty("Aucun approvisionnement enregistré.", "🚚")
        : data.deliveries.slice(0, 10).map((delivery) => (
            <View key={delivery.id} style={styles.deliveryCard}>
              <View style={styles.deliveryIcon}>
                <Text style={styles.deliveryEmoji}>🚚</Text>
              </View>

              <View style={styles.deliveryInfo}>
                <Text style={styles.deliveryName}>{delivery.code_aliment}</Text>
                <Text style={styles.detailText}>
                  {formatDate(delivery.date_reception)}
                </Text>
                <Text style={styles.detailText}>
                  Fournisseur : {delivery.fournisseur || "Non précisé"}
                </Text>
              </View>

              <View style={styles.deliveryQuantity}>
                <Text style={styles.deliverySacks}>
                  {formatNumber(delivery.nombre_sacs)}
                </Text>
                <Text style={styles.detailText}>sacs</Text>
              </View>
            </View>
          ))}
    </ScrollView>
  );
}

// Ombre douce commune aux cartes.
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
  content: {
    padding: 20,
    paddingBottom: 35,
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.background,
    padding: 25,
  },
  loadingText: {
    marginTop: 12,
    color: COLORS.muted,
    fontSize: 14,
  },

  /* Bandeau */
  hero: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.primaryLight,
    borderRadius: 26,
    padding: 20,
    marginBottom: 14,
    overflow: "hidden",
  },
  heroCircleLarge: {
    position: "absolute",
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: "rgba(242, 107, 29, 0.12)",
    right: -45,
    top: -55,
  },
  heroCircleSmall: {
    position: "absolute",
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "rgba(255, 255, 255, 0.55)",
    left: -22,
    bottom: -26,
  },
  heroTextBlock: { flex: 1, paddingRight: 8 },
  title: {
    fontSize: 25,
    fontWeight: "900",
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 6,
    lineHeight: 18,
  },
  heroIllustration: {
    width: 92,
    height: 92,
    alignItems: "center",
    justifyContent: "center",
  },
  heroBigCircle: {
    width: 74,
    height: 74,
    borderRadius: 37,
    backgroundColor: COLORS.white,
    alignItems: "center",
    justifyContent: "center",
    ...softShadow,
  },
  heroBigEmoji: { fontSize: 40 },
  heroFloatChicken: {
    position: "absolute",
    fontSize: 22,
    left: -6,
    bottom: 4,
  },
  heroFloatEgg: {
    position: "absolute",
    fontSize: 20,
    right: -2,
    top: 0,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: "900",
    color: COLORS.text,
    marginBottom: 13,
    marginTop: 14,
  },

  /* Stats */
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 15,
  },
  statCard: {
    width: "47.5%",
    backgroundColor: COLORS.white,
    padding: 15,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: "hidden",
    ...softShadow,
  },
  statWatermark: {
    position: "absolute",
    right: -4,
    bottom: -6,
    fontSize: 52,
    opacity: 0.14,
  },
  statIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  statLabel: {
    fontSize: 12,
    color: COLORS.muted,
  },
  statValue: {
    fontSize: 20,
    fontWeight: "900",
    color: COLORS.text,
    marginTop: 5,
  },

  /* Stock */
  stockCard: {
    backgroundColor: COLORS.white,
    borderRadius: 22,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...softShadow,
  },
  stockHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  stockIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  stockEmoji: { fontSize: 21 },
  stockName: {
    fontSize: 15,
    fontWeight: "900",
    color: COLORS.text,
    flex: 1,
  },
  stockBadge: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  stockBadgeText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: "800",
  },
  stockDetails: {
    flexDirection: "row",
    justifyContent: "space-between",
    flexWrap: "wrap",
    marginTop: 14,
    gap: 8,
  },
  detailText: {
    fontSize: 12,
    color: COLORS.muted,
  },
  progressBackground: {
    height: 8,
    backgroundColor: COLORS.background,
    borderRadius: 10,
    marginTop: 13,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: COLORS.primary,
    borderRadius: 10,
  },

  /* Historique */
  historyCard: {
    backgroundColor: COLORS.white,
    borderRadius: 22,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...softShadow,
  },
  historyHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  historyDateRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    flex: 1,
  },
  historyIcon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  historyDate: {
    fontSize: 14,
    fontWeight: "900",
    color: COLORS.text,
    flexShrink: 1,
  },
  historyPill: {
    backgroundColor: COLORS.primaryLight,
    paddingVertical: 4,
    paddingHorizontal: 9,
    borderRadius: 20,
  },
  historyBands: {
    fontSize: 10,
    fontWeight: "800",
    color: COLORS.primary,
  },
  historyRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 6,
  },
  historyValue: {
    fontSize: 13,
    fontWeight: "800",
    color: COLORS.text,
  },

  /* Approvisionnements */
  deliveryCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.white,
    borderRadius: 22,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...softShadow,
  },
  deliveryIcon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  deliveryEmoji: { fontSize: 23 },
  deliveryInfo: {
    flex: 1,
    gap: 4,
  },
  deliveryName: {
    fontSize: 14,
    fontWeight: "900",
    color: COLORS.text,
  },
  deliveryQuantity: {
    alignItems: "flex-end",
    marginLeft: 8,
  },
  deliverySacks: {
    fontSize: 18,
    fontWeight: "900",
    color: COLORS.primary,
  },

  /* États vides */
  emptyCard: {
    backgroundColor: COLORS.white,
    padding: 20,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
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
  emptyEmoji: { fontSize: 38 },
  emptyIllustrationSmall: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  emptyEmojiSmall: { fontSize: 28 },
  emptyText: {
    fontSize: 13,
    color: COLORS.muted,
    textAlign: "center",
    marginTop: 4,
  },
  retryText: {
    color: COLORS.primary,
    fontWeight: "800",
    marginTop: 12,
  },
});
