import React, { useMemo, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { BandRecord } from "../../services/bandRecordService";

const COLORS = {
  background: "#EDE3DD", // beige rosé
  white: "#FFFFFF",
  primary: "#F26B1D", // orange vif
  primaryLight: "#FCE5D4", // pêche clair
  dark: "#8B3A0F", // brun foncé
  text: "#5A2A0F", // brun très foncé
  secondary: "#A08675", // brun clair
  border: "#E6D8CE",
  green: "#648B69",
  greenLight: "#E8F1E8",
  orange: "#F59A4B",
};

interface Props {
  records: BandRecord[];
  loading?: boolean;
}

type Period = "7 jours" | "30 jours" | "Tout";

const getLocalDateKey = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const formatNumber = (value: number): string =>
  value.toLocaleString("fr-FR", {
    maximumFractionDigits: 2,
  });

const getProduction = (record: BandRecord): number | null => {
  const value = record.alveoles_collectees;

  if (value === null || value === undefined) return null;

  const numberValue = Number(value);

  return Number.isFinite(numberValue) && numberValue >= 0 ? numberValue : null;
};

export default function ProductionScreen({ records, loading = false }: Props) {
  const [period, setPeriod] = useState<Period>("7 jours");

  const today = new Date();
  const todayKey = getLocalDateKey(today);

  const periodStart = useMemo(() => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);

    if (period === "7 jours") {
      date.setDate(date.getDate() - 6);
    } else if (period === "30 jours") {
      date.setDate(date.getDate() - 29);
    } else {
      return null;
    }

    return getLocalDateKey(date);
  }, [period]);

  const filteredRecords = useMemo(() => {
    return records.filter((record) => {
      const date = record.date_releve?.slice(0, 10);

      if (!date) return false;
      if (periodStart && date < periodStart) return false;
      if (date > todayKey) return false;

      return getProduction(record) !== null;
    });
  }, [records, periodStart, todayKey]);

  const totalProduction = useMemo(
    () =>
      filteredRecords.reduce(
        (total, record) => total + (getProduction(record) ?? 0),
        0,
      ),
    [filteredRecords],
  );

  // ============================================
  // CONVERSION DE LA PRODUCTION EN CARTONS
  // 1 carton = 12 alvéoles
  // ============================================

  const productionInHundredths = Math.round(totalProduction * 100);

  const totalCartons = Math.floor(productionInHundredths / 1200);

  const remainingAlveoles = (productionInHundredths % 1200) / 100;

  const todayProduction = useMemo(
    () =>
      records
        .filter((record) => record.date_releve?.slice(0, 10) === todayKey)
        .reduce((total, record) => total + (getProduction(record) ?? 0), 0),
    [records, todayKey],
  );

  const productionByBand = useMemo(() => {
    const grouped = new Map<string, number>();

    filteredRecords.forEach((record) => {
      const bandId = record.bandId ?? record.band?.id;
      const bandName =
        record.band?.nom ||
        (bandId !== undefined ? `Bande ${bandId}` : "Bande inconnue");

      grouped.set(
        bandName,
        (grouped.get(bandName) ?? 0) + (getProduction(record) ?? 0),
      );
    });

    return Array.from(grouped.entries())
      .map(([nom, production]) => ({ nom, production }))
      .sort((a, b) => b.production - a.production);
  }, [filteredRecords]);

  const dailyChart = useMemo(() => {
    const days = period === "30 jours" ? 7 : 7;

    return Array.from({ length: days }, (_, index) => {
      const date = new Date();
      date.setDate(date.getDate() - (days - 1 - index));

      const dateKey = getLocalDateKey(date);

      const total = records
        .filter((record) => record.date_releve?.slice(0, 10) === dateKey)
        .reduce((sum, record) => sum + (getProduction(record) ?? 0), 0);

      return {
        date: dateKey,
        label: date.toLocaleDateString("fr-FR", {
          weekday: "short",
        }),
        total,
      };
    });
  }, [records, todayKey]);

  const maxChartValue = Math.max(...dailyChart.map((item) => item.total), 1);

  const averageProduction =
    filteredRecords.length > 0 ? totalProduction / filteredRecords.length : 0;

  return (
    <View style={styles.container}>
      {/* Bandeau illustré */}
      <View style={styles.hero}>
        <View style={styles.heroCircleLarge} />
        <View style={styles.heroCircleSmall} />

        <View style={styles.heroTextBlock}>
          <Text style={styles.title}>Production</Text>
          <Text style={styles.subtitle}>
            Suivi des œufs collectés dans votre exploitation
          </Text>
        </View>

        <View style={styles.heroIllustration}>
          <View style={styles.heroBigCircle}>
            <Text style={styles.heroBigEmoji}>🥚</Text>
          </View>
          <Text style={styles.heroFloatChicken}>🐔</Text>
          <Text style={styles.heroFloatBasket}>🧺</Text>
        </View>
      </View>

      <View style={styles.periodContainer}>
        {(["7 jours", "30 jours", "Tout"] as Period[]).map((item) => (
          <TouchableOpacity
            key={item}
            onPress={() => setPeriod(item)}
            style={[
              styles.periodButton,
              period === item && styles.periodButtonActive,
            ]}
          >
            <Text
              style={[
                styles.periodText,
                period === item && styles.periodTextActive,
              ]}
            >
              {item}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>Chargement des données...</Text>
        </View>
      ) : (
        <>
          {/* Carte principale (brun foncé) */}
          <View style={styles.mainCard}>
            <Text style={styles.mainWatermark}>🥚</Text>

            <Text style={styles.mainLabel}>Production de la période</Text>
            <Text style={styles.mainValue}>
              {formatNumber(totalProduction)}
            </Text>
            <Text style={styles.mainUnit}>Alvéoles collectées</Text>

            <View style={styles.mainIcon}>
              <Ionicons
                name="trending-up-outline"
                size={23}
                color={COLORS.white}
              />
            </View>
          </View>

          {/* PRODUCTION EN CARTONS */}
          <View style={styles.cartonCard}>
            <View style={styles.cartonHeader}>
              <View>
                <Text style={styles.cartonTitle}>Production en cartons</Text>

                <Text style={styles.cartonSubtitle}>
                  Conversion de la période sélectionnée
                </Text>
              </View>

              <View style={styles.cartonIcon}>
                <Text style={styles.cartonEmoji}>📦</Text>
              </View>
            </View>

            <View style={styles.cartonContent}>
              <View style={styles.cartonMainResult}>
                <Text style={styles.cartonNumber}>
                  {formatNumber(totalCartons)}
                </Text>

                <Text style={styles.cartonLabel}>Cartons complets</Text>
              </View>

              <View style={styles.cartonDivider} />

              <View style={styles.cartonRemaining}>
                <Text style={styles.remainingNumber}>
                  {formatNumber(remainingAlveoles)}
                </Text>

                <Text style={styles.cartonLabel}>Alvéoles restantes</Text>
              </View>
            </View>

            <View style={styles.cartonFooter}>
              <Ionicons
                name="information-circle-outline"
                size={16}
                color={COLORS.green}
              />

              <Text style={styles.cartonFooterText}>
                1 carton = 12 alvéoles
              </Text>
            </View>
          </View>

          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statWatermark}>📅</Text>
              <View style={styles.statIcon}>
                <Ionicons name="today-outline" size={20} color={COLORS.primary} />
              </View>
              <Text style={styles.statValue}>
                {formatNumber(todayProduction)}
              </Text>
              <Text style={styles.statLabel}>Aujourd'hui</Text>
            </View>

            <View style={styles.statCard}>
              <Text style={styles.statWatermark}>📋</Text>
              <View style={[styles.statIcon, { backgroundColor: COLORS.greenLight }]}>
                <Ionicons
                  name="document-text-outline"
                  size={20}
                  color={COLORS.green}
                />
              </View>
              <Text style={styles.statValue}>{filteredRecords.length}</Text>
              <Text style={styles.statLabel}>Relevés avec production</Text>
            </View>
          </View>

          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statWatermark}>📊</Text>
              <View style={styles.statIcon}>
                <Ionicons
                  name="analytics-outline"
                  size={20}
                  color={COLORS.primary}
                />
              </View>
              <Text style={styles.statValue}>
                {formatNumber(averageProduction)}
              </Text>
              <Text style={styles.statLabel}>Moyenne par relevé</Text>
            </View>

            <View style={styles.statCard}>
              <Text style={styles.statWatermark}>🐥</Text>
              <View style={[styles.statIcon, { backgroundColor: COLORS.greenLight }]}>
                <Ionicons name="layers-outline" size={20} color={COLORS.green} />
              </View>
              <Text style={styles.statValue}>{productionByBand.length}</Text>
              <Text style={styles.statLabel}>Bandes concernées</Text>
            </View>
          </View>

          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>
                Évolution sur les 7 derniers jours
              </Text>
              <View style={styles.cardHeaderIcon}>
                <Ionicons
                  name="bar-chart-outline"
                  size={19}
                  color={COLORS.primary}
                />
              </View>
            </View>

            <View style={styles.chart}>
              {dailyChart.map((item) => {
                const height =
                  item.total > 0
                    ? Math.max((item.total / maxChartValue) * 115, 5)
                    : 3;

                return (
                  <View key={item.date} style={styles.chartColumn}>
                    <Text style={styles.chartValue} numberOfLines={1}>
                      {formatNumber(item.total)}
                    </Text>

                    <View style={styles.barContainer}>
                      <View
                        style={[
                          styles.bar,
                          {
                            height,
                            backgroundColor:
                              item.date === todayKey
                                ? COLORS.primary
                                : COLORS.orange,
                          },
                        ]}
                      />
                    </View>

                    <Text style={styles.chartLabel}>{item.label}</Text>
                  </View>
                );
              })}
            </View>
          </View>

          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>Production par bande</Text>
              <View style={styles.cardHeaderIcon}>
                <Ionicons
                  name="layers-outline"
                  size={19}
                  color={COLORS.primary}
                />
              </View>
            </View>

            {productionByBand.length === 0 ? (
              <Text style={styles.emptyText}>
                Aucune production enregistrée pour cette période.
              </Text>
            ) : (
              productionByBand.map((band, index) => {
                const percentage =
                  totalProduction > 0
                    ? (band.production / totalProduction) * 100
                    : 0;

                return (
                  <View key={band.nom}>
                    {index > 0 && <View style={styles.divider} />}

                    <View style={styles.bandRow}>
                      <View style={styles.bandEggIcon}>
                        <Text style={styles.bandEmoji}>🥚</Text>
                      </View>

                      <View style={styles.bandInfo}>
                        <Text style={styles.bandName}>{band.nom}</Text>
                        <View style={styles.progressBackground}>
                          <View
                            style={[
                              styles.progressBar,
                              { width: `${percentage}%` },
                            ]}
                          />
                        </View>
                      </View>

                      <Text style={styles.bandValue}>
                        {formatNumber(band.production)}
                      </Text>
                    </View>
                  </View>
                );
              })
            )}
          </View>

          {filteredRecords.length === 0 && (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIllustration}>
                <Text style={styles.emptyEmoji}>🐔</Text>
              </View>
              <Text style={styles.emptyText}>
                Aucune donnée de production disponible pour cette période.
              </Text>
            </View>
          )}
        </>
      )}
    </View>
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
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 15,
  },

  /* Bandeau */
  hero: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.primaryLight,
    borderRadius: 26,
    padding: 20,
    marginBottom: 16,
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
    fontSize: 24,
    fontWeight: "900",
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.secondary,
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
  heroFloatBasket: {
    position: "absolute",
    fontSize: 20,
    right: -2,
    top: 0,
  },

  /* Période */
  periodContainer: {
    flexDirection: "row",
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 4,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...softShadow,
  },
  periodButton: {
    flex: 1,
    paddingVertical: 11,
    alignItems: "center",
    borderRadius: 12,
  },
  periodButtonActive: {
    backgroundColor: COLORS.dark,
  },
  periodText: {
    color: COLORS.secondary,
    fontSize: 11,
    fontWeight: "700",
  },
  periodTextActive: {
    color: COLORS.white,
  },

  /* Carte principale */
  mainCard: {
    backgroundColor: COLORS.dark,
    padding: 22,
    borderRadius: 24,
    marginBottom: 14,
    position: "relative",
    overflow: "hidden",
    ...softShadow,
  },
  mainWatermark: {
    position: "absolute",
    right: 14,
    bottom: -4,
    fontSize: 96,
    opacity: 0.15,
  },
  mainLabel: {
    color: "#F6D9C5",
    fontSize: 12,
    fontWeight: "600",
  },
  mainValue: {
    color: COLORS.white,
    fontSize: 38,
    fontWeight: "900",
    marginTop: 12,
  },
  mainUnit: {
    color: "#F6D9C5",
    fontSize: 11,
    marginTop: 4,
  },
  mainIcon: {
    position: "absolute",
    right: 20,
    top: 22,
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },

  /* Stats */
  statsRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 10,
  },
  statCard: {
    flex: 1,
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
    fontSize: 50,
    opacity: 0.12,
  },
  statIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  statValue: {
    fontSize: 20,
    fontWeight: "900",
    color: COLORS.text,
    marginTop: 10,
  },
  statLabel: {
    fontSize: 10,
    color: COLORS.secondary,
    marginTop: 4,
  },

  /* Cartes */
  card: {
    backgroundColor: COLORS.white,
    padding: 18,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: 12,
    ...softShadow,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: "900",
    color: COLORS.text,
    flex: 1,
    paddingRight: 8,
  },
  cardHeaderIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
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
  chartValue: {
    fontSize: 8,
    color: COLORS.secondary,
    marginBottom: 6,
  },
  barContainer: {
    height: 120,
    width: "65%",
    justifyContent: "flex-end",
  },
  bar: {
    width: "100%",
    borderRadius: 8,
    minHeight: 3,
  },
  chartLabel: {
    fontSize: 9,
    color: COLORS.secondary,
    marginTop: 8,
    textTransform: "capitalize",
  },
  bandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 9,
  },
  bandEggIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  bandEmoji: { fontSize: 20 },
  bandInfo: {
    flex: 1,
  },
  bandName: {
    fontSize: 12,
    fontWeight: "800",
    color: COLORS.text,
    marginBottom: 8,
  },
  progressBackground: {
    height: 6,
    backgroundColor: COLORS.background,
    borderRadius: 5,
    overflow: "hidden",
  },
  progressBar: {
    height: "100%",
    backgroundColor: COLORS.primary,
    borderRadius: 5,
  },
  bandValue: {
    fontSize: 12,
    fontWeight: "900",
    color: COLORS.text,
    minWidth: 55,
    textAlign: "right",
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
  },
  emptyCard: {
    backgroundColor: COLORS.white,
    padding: 25,
    borderRadius: 22,
    alignItems: "center",
    marginTop: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyIllustration: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyEmoji: { fontSize: 32 },
  emptyText: {
    color: COLORS.secondary,
    fontSize: 11,
    textAlign: "center",
    lineHeight: 18,
    marginTop: 10,
  },

  /* Cartons */
  cartonCard: {
    backgroundColor: COLORS.white,
    padding: 18,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
    ...softShadow,
  },
  cartonHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cartonTitle: {
    fontSize: 14,
    fontWeight: "900",
    color: COLORS.text,
  },
  cartonSubtitle: {
    fontSize: 10,
    color: COLORS.secondary,
    marginTop: 5,
  },
  cartonIcon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  cartonEmoji: { fontSize: 23 },
  cartonContent: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 20,
    marginBottom: 17,
  },
  cartonMainResult: {
    flex: 1,
    alignItems: "center",
  },
  cartonRemaining: {
    flex: 1,
    alignItems: "center",
  },
  cartonNumber: {
    fontSize: 34,
    fontWeight: "900",
    color: COLORS.green,
  },
  remainingNumber: {
    fontSize: 28,
    fontWeight: "900",
    color: COLORS.primary,
  },
  cartonLabel: {
    fontSize: 10,
    color: COLORS.secondary,
    fontWeight: "700",
    marginTop: 5,
    textAlign: "center",
  },
  cartonDivider: {
    width: 1,
    height: 48,
    backgroundColor: COLORS.border,
  },
  cartonFooter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 12,
  },
  cartonFooterText: {
    fontSize: 11,
    color: COLORS.green,
    fontWeight: "700",
  },
});