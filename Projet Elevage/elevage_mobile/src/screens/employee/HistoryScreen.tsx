import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Modal,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { BandRecord, getBandRecords } from "../../services/bandRecordService";

const COLORS = {
  primary: "#F26B1D",
  primaryLight: "#FCE5D4",
  dark: "#8B3A0F",
  background: "#EDE3DD",
  white: "#FFFFFF",
  text: "#5A2A0F",
  muted: "#A08675",
  border: "#E6D8CE",
  green: "#648B69",
  greenLight: "#E8F1E8",
  red: "#E03A2F",
  redLight: "#FCE9E5",
};

const softShadow = {
  shadowColor: "#8B3A0F",
  shadowOffset: { width: 0, height: 6 },
  shadowOpacity: 0.1,
  shadowRadius: 14,
  elevation: 3,
} as const;

export default function HistoryScreen() {
  const [records, setRecords] = useState<BandRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<BandRecord | null>(null);

  const loadHistory = useCallback(async (refresh = false) => {
    try {
      if (refresh) setRefreshing(true);
      else setLoading(true);

      const result = await getBandRecords();
      const sorted = [...result].sort(
        (a, b) =>
          new Date(b.date_releve).getTime() - new Date(a.date_releve).getTime(),
      );
      setRecords(sorted);
    } catch (error: any) {
      Alert.alert(
        "Erreur",
        error?.response?.data?.message ||
          "Impossible de récupérer l'historique.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const formatDate = (value: string) => {
    if (!value) return "Date inconnue";
    const date = new Date(`${value.slice(0, 10)}T00:00:00`);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  };

  const formatNumber = (value: number | undefined, unit = "") => {
    if (value === undefined || value === null) return "Non renseigné";
    return `${Number(value).toLocaleString("fr-FR")}${unit}`;
  };

  const DetailRow = ({ label, value }: { label: string; value: string }) => (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );

  const renderRecord = (record: BandRecord) => (
    <TouchableOpacity
      key={record.id}
      style={styles.recordCard}
      onPress={() => setSelectedRecord(record)}
      activeOpacity={0.85}
    >
      <View style={styles.recordHeader}>
        <View style={styles.recordIcon}>
          <Ionicons name="clipboard-outline" size={21} color={COLORS.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.bandName}>
            {record.band?.nom ||
              `Bande #${record.band?.id ?? record.bandId ?? "?"}`}
          </Text>
          <Text style={styles.recordDate}>
            {formatDate(record.date_releve)}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={COLORS.muted} />
      </View>

      <View style={styles.metricsRow}>
        <View style={styles.metric}>
          <Text style={styles.metricLabel}>Mortalité</Text>
          <Text style={[styles.metricValue, { color: COLORS.red }]}>
            {record.mortalite_jour ?? 0}
          </Text>
        </View>
        <View style={styles.metric}>
          <Text style={styles.metricLabel}>Autres sorties</Text>
          <Text style={styles.metricValue}>{record.autres_sorties ?? 0}</Text>
        </View>
        <View style={styles.metric}>
          <Text style={styles.metricLabel}>Effectif restant</Text>
          <Text style={[styles.metricValue, { color: COLORS.green }]}>
            {Number(record.effectif_restant).toLocaleString("fr-FR")}
          </Text>
        </View>
      </View>

      <View style={styles.recordFooter}>
        <Text style={styles.footerInfo}>
          {record.semaine
            ? `Semaine ${record.semaine}`
            : "Semaine non renseignée"}
        </Text>
        <Text style={styles.footerInfo}>
          {record.age_jours !== undefined
            ? `${record.age_jours} jours`
            : "Âge non renseigné"}
        </Text>
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Chargement de l'historique...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadHistory(true)}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }
        contentContainerStyle={styles.content}
      >
        {/* Hero */}
        <View style={styles.hero}>
          <View style={styles.heroCircleLarge} />
          <View style={styles.heroCircleSmall} />
          <View style={styles.heroTextBlock}>
            <Text style={styles.title}>Historique des relevés</Text>
            <Text style={styles.subtitle}>
              Retrouvez les suivis enregistrés pour vos bandes.
            </Text>
          </View>
          <View style={styles.heroIllustration}>
            <View style={styles.heroBigCircle}>
              <Text style={styles.heroBigEmoji}>📋</Text>
            </View>
            <Text style={styles.heroFloatTool}>🐔</Text>
            <Text style={styles.heroFloatEgg}>📝</Text>
          </View>
        </View>

        <View style={styles.summaryCard}>
          <View style={styles.summaryIcon}>
            <Ionicons
              name="documents-outline"
              size={26}
              color={COLORS.primary}
            />
          </View>
          <View>
            <Text style={styles.summaryNumber}>{records.length}</Text>
            <Text style={styles.summaryLabel}>Relevés enregistrés</Text>
          </View>
        </View>

        {records.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIllustration}>
              <Text style={styles.emptyEmoji}>📋</Text>
            </View>
            <Text style={styles.emptyTitle}>Aucun relevé pour le moment</Text>
            <Text style={styles.emptyText}>
              Les relevés enregistrés apparaîtront ici.
            </Text>
          </View>
        ) : (
          <>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionIcon}>
                <Text style={styles.sectionEmoji}>📄</Text>
              </View>
              <Text style={styles.sectionTitleInline}>Tous les relevés</Text>
            </View>
            {records.map(renderRecord)}
          </>
        )}

        <Text style={styles.bottomText}>Élevage+ · Historique des suivis</Text>
      </ScrollView>

      <Modal
        visible={selectedRecord !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedRecord(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>Détail du relevé</Text>
                <Text style={styles.modalSubtitle}>
                  {selectedRecord ? formatDate(selectedRecord.date_releve) : ""}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setSelectedRecord(null)}>
                <Ionicons name="close" size={25} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            {selectedRecord && (
              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 20 }}
              >
                <Text style={styles.detailSectionTitle}>
                  Informations générales
                </Text>
                <DetailRow
                  label="Bande"
                  value={
                    selectedRecord.band?.nom ||
                    `Bande #${selectedRecord.band?.id ?? selectedRecord.bandId ?? "?"}`
                  }
                />
                <DetailRow
                  label="Âge"
                  value={
                    selectedRecord.age_jours !== undefined
                      ? `${selectedRecord.age_jours} jours`
                      : "Non renseigné"
                  }
                />
                <DetailRow
                  label="Semaine"
                  value={
                    selectedRecord.semaine !== undefined
                      ? String(selectedRecord.semaine)
                      : "Non renseignée"
                  }
                />

                <Text style={styles.detailSectionTitle}>
                  Effectif et mortalité
                </Text>
                <DetailRow
                  label="Mortalité du jour"
                  value={formatNumber(selectedRecord.mortalite_jour)}
                />
                <DetailRow
                  label="Autres sorties"
                  value={formatNumber(selectedRecord.autres_sorties)}
                />
                <DetailRow
                  label="Effectif restant"
                  value={formatNumber(selectedRecord.effectif_restant)}
                />

                <Text style={styles.detailSectionTitle}>
                  Alimentation et eau
                </Text>
                <DetailRow
                  label="Type d'aliment"
                  value={selectedRecord.code_aliment || "Non renseigné"}
                />
                <DetailRow
                  label="Poids d'aliment"
                  value={formatNumber(
                    selectedRecord.quantite_aliment_kg,
                    " kg",
                  )}
                />
                <DetailRow
                  label="Nombre de sacs consommés"
                  value={formatNumber(selectedRecord.nombre_sacs)}
                />
                <DetailRow
                  label="Nombre de services/jour"
                  value={formatNumber(selectedRecord.nombre_repas)}
                />
                <DetailRow
                  label="Consommation d'eau"
                  value={formatNumber(selectedRecord.eau_litres, " L")}
                />

                <Text style={styles.detailSectionTitle}>
                  Santé et observations
                </Text>
                <DetailRow
                  label="Vaccination"
                  value={selectedRecord.vaccination || "Non renseignée"}
                />
                <DetailRow
                  label="Traitement"
                  value={selectedRecord.traitement || "Non renseigné"}
                />
                <DetailRow
                  label="Santé"
                  value={selectedRecord.observations_sante || "Aucune"}
                />
                <DetailRow
                  label="Observations"
                  value={selectedRecord.observations || "Aucune"}
                />
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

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
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: COLORS.background,
  },
  loadingText: {
    color: COLORS.muted,
    fontSize: 14,
    marginTop: 12,
  },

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
    fontSize: 22,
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
  heroBigEmoji: { fontSize: 36 },
  heroFloatTool: {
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

  summaryCard: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 22,
    padding: 18,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginBottom: 18,
    ...softShadow,
  },
  summaryIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: COLORS.primaryLight,
    justifyContent: "center",
    alignItems: "center",
  },
  summaryNumber: {
    fontSize: 24,
    fontWeight: "900",
    color: COLORS.text,
  },
  summaryLabel: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 3,
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 14,
  },
  sectionIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  sectionEmoji: { fontSize: 20 },
  sectionTitleInline: {
    fontSize: 16,
    fontWeight: "900",
    color: COLORS.text,
  },

  recordCard: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 22,
    padding: 16,
    marginBottom: 12,
    ...softShadow,
  },
  recordHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  recordIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  bandName: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: "900",
  },
  recordDate: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 4,
  },
  metricsRow: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: COLORS.border,
    marginTop: 14,
    paddingVertical: 13,
    gap: 6,
  },
  metric: {
    flex: 1,
    alignItems: "center",
  },
  metricLabel: {
    color: COLORS.muted,
    fontSize: 10,
    textAlign: "center",
  },
  metricValue: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: "900",
    marginTop: 5,
  },
  recordFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 12,
  },
  footerInfo: {
    color: COLORS.muted,
    fontSize: 11,
  },

  emptyCard: {
    backgroundColor: COLORS.white,
    borderRadius: 22,
    padding: 28,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
    ...softShadow,
  },
  emptyIllustration: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyEmoji: { fontSize: 34 },
  emptyTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: "900",
    marginTop: 14,
  },
  emptyText: {
    color: COLORS.muted,
    fontSize: 13,
    marginTop: 8,
    textAlign: "center",
  },
  bottomText: {
    textAlign: "center",
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 24,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  modalCard: {
    maxHeight: "88%",
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 18,
  },
  modalTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: "900",
  },
  modalSubtitle: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 4,
  },
  detailSectionTitle: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: "900",
    marginTop: 18,
    marginBottom: 8,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 15,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  detailLabel: {
    color: COLORS.muted,
    fontSize: 12,
    flex: 1,
  },
  detailValue: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: "700",
    flex: 1,
    textAlign: "right",
  },
});
