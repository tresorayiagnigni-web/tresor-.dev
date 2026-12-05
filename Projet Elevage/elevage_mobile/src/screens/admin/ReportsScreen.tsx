import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Modal,
  Image,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import {
  getBandRecords,
  getBandRecord,
  BandRecord,
} from "../../services/bandRecordService";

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
  orange: "#F59A4B",
  red: "#E03A2F",
  blue: "#6488A8",
};

type ReportCardProps = {
  title: string;
  value: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  emoji: string;
};

const ReportCard = ({
  title,
  value,
  subtitle,
  icon,
  color,
  emoji,
}: ReportCardProps) => (
  <View style={styles.reportCard}>
    <Text style={styles.reportWatermark}>{emoji}</Text>

    <View style={styles.reportCardHeader}>
      <View style={[styles.iconBox, { backgroundColor: `${color}18` }]}>
        <Ionicons name={icon} size={22} color={color} />
      </View>
      <Text style={styles.cardTitle}>{title}</Text>
    </View>

    <Text style={styles.cardValue}>{value}</Text>
    <Text style={styles.cardSubtitle}>{subtitle}</Text>

    <View style={[styles.reportAccent, { backgroundColor: color }]} />
  </View>
);

const DetailRow = ({ label, value }: { label: string; value: string }) => (
  <View style={styles.detailRow}>
    <Text style={styles.detailLabel}>{label}</Text>
    <Text style={styles.detailValue}>{value}</Text>
  </View>
);

// Titre de section illustré
const SectionTitle = ({ emoji, title }: { emoji: string; title: string }) => (
  <View style={styles.sectionRow}>
    <View style={styles.sectionIcon}>
      <Text style={styles.sectionEmoji}>{emoji}</Text>
    </View>
    <Text style={styles.sectionTitle}>{title}</Text>
  </View>
);

const formatNumber = (value: number): string => value.toLocaleString("fr-FR");

const formatDate = (value?: string): string => {
  if (!value) return "Date inconnue";

  const date = value.slice(0, 10);
  const [year, month, day] = date.split("-");

  if (!year || !month || !day) return value;

  return `${day}/${month}/${year}`;
};

const formatDetailNumber = (
  value: number | string | null | undefined,
  unit = "",
): string => {
  if (value === null || value === undefined || value === "") {
    return "Non renseigné";
  }

  const number = Number(value);

  if (Number.isNaN(number)) {
    return `${value}${unit}`;
  }

  return `${number.toLocaleString("fr-FR")}${unit}`;
};

const formatDetailText = (value: string | null | undefined): string =>
  value?.trim() || "Non renseigné";

interface ReportsScreenProps {
  farmId: number;
}

export default function ReportsScreen({ farmId }: ReportsScreenProps) {
  const [records, setRecords] = useState<BandRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [selectedRecord, setSelectedRecord] = useState<BandRecord | null>(null);

  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  const loadReports = useCallback(async () => {
    try {
      setError("");

      const data = await getBandRecords(farmId);

      setRecords(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Erreur chargement rapports :", err);
      setError("Impossible de charger les rapports. Vérifiez votre connexion.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [farmId]);

  useEffect(() => {
    setLoading(true);
    setRecords([]);
    setSelectedRecord(null);
    loadReports();
  }, [loadReports]);

  // Ouvrir le détail complet d'un relevé
  const openRecordDetails = async (record: BandRecord) => {
    setSelectedRecord(record);
    setDetailError("");
    setDetailLoading(true);

    try {
      const completeRecord = await getBandRecord(record.id);

      setSelectedRecord(completeRecord);
    } catch (err: any) {
      console.error(
        "Erreur chargement détail relevé :",
        err?.response?.data || err,
      );

      setDetailError(
        "Impossible de récupérer les détails complets. Les informations disponibles dans la liste restent affichées.",
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const closeRecordDetails = () => {
    setSelectedRecord(null);
    setDetailError("");
    setDetailLoading(false);
  };

  const summary = useMemo(() => {
    const totalMortalite = records.reduce(
      (sum, record) => sum + (Number(record.mortalite_jour) || 0),
      0,
    );

    const totalSorties = records.reduce(
      (sum, record) => sum + (Number(record.autres_sorties) || 0),
      0,
    );

    const totalAlveoles = records.reduce(
      (sum, record) => sum + (Number(record.alveoles_collectees) || 0),
      0,
    );

    const totalSacs = records.reduce(
      (sum, record) => sum + (Number(record.nombre_sacs) || 0),
      0,
    );

    const totalAliment = records.reduce(
      (sum, record) => sum + (Number(record.quantite_aliment_kg) || 0),
      0,
    );

    const totalEau = records.reduce(
      (sum, record) => sum + (Number(record.eau_litres) || 0),
      0,
    );

    const vaccinations = records.filter((record) =>
      Boolean(record.vaccination?.trim()),
    ).length;

    const traitements = records.filter((record) =>
      Boolean(record.traitement?.trim()),
    ).length;

    const observations = records.filter(
      (record) =>
        Boolean(record.observations_sante?.trim()) ||
        Boolean(record.observations?.trim()),
    ).length;

    const latestRecords = [...records].sort((a, b) =>
      (b.date_releve || "").localeCompare(a.date_releve || ""),
    );

    const effectifs = new Map<number, number>();

    latestRecords.forEach((record) => {
      const bandId = Number(record.bandId ?? record.band?.id);

      if (bandId && !effectifs.has(bandId)) {
        effectifs.set(bandId, Number(record.effectif_restant) || 0);
      }
    });

    const totalEffectif = Array.from(effectifs.values()).reduce(
      (sum, value) => sum + value,
      0,
    );

    return {
      totalMortalite,
      totalSorties,
      totalAlveoles,
      totalSacs,
      totalAliment,
      totalEau,
      vaccinations,
      traitements,
      observations,
      totalEffectif,
      nombreBandes: effectifs.size,
      latestRecords: latestRecords.slice(0, 10),
    };
  }, [records]);

  const onRefresh = () => {
    setRefreshing(true);
    loadReports();
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Chargement des rapports...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.centered}>
        <View style={styles.emptyIllustration}>
          <Text style={styles.emptyEmoji}>📊</Text>
        </View>

        <Text style={styles.errorText}>{error}</Text>

        <TouchableOpacity style={styles.retryButton} onPress={loadReports}>
          <Text style={styles.retryText}>Réessayer</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }
      >
        {/* Bandeau illustré */}
        <View style={styles.hero}>
          <View style={styles.heroCircleLarge} />
          <View style={styles.heroCircleSmall} />

          <View style={styles.heroTextBlock}>
            <Text style={styles.title}>Rapports</Text>
            <Text style={styles.subtitle}>
              Synthèse des activités de votre élevage
            </Text>
          </View>

          <View style={styles.heroIllustration}>
            <View style={styles.heroBigCircle}>
              <Text style={styles.heroBigEmoji}>📊</Text>
            </View>
            <Text style={styles.heroFloatChicken}>🐔</Text>
            <Text style={styles.heroFloatEgg}>🥚</Text>
          </View>
        </View>

        <View style={styles.infoBanner}>
          <View style={styles.infoIcon}>
            <Ionicons
              name="information-circle-outline"
              size={21}
              color={COLORS.primary}
            />
          </View>
          <Text style={styles.infoText}>
            Les statistiques sont calculées à partir des relevés enregistrés.
            Appuyez sur un relevé pour consulter son contenu complet.
          </Text>
        </View>

        <SectionTitle emoji="📈" title="Vue générale" />

        <View style={styles.cardsGrid}>
          <ReportCard
            title="Effectif actuel"
            value={formatNumber(summary.totalEffectif)}
            subtitle={`${summary.nombreBandes} bande(s) avec relevés`}
            icon="people-outline"
            color={COLORS.blue}
            emoji="🐔"
          />

          <ReportCard
            title="Mortalité"
            value={formatNumber(summary.totalMortalite)}
            subtitle="Total des mortalités relevées"
            icon="alert-circle-outline"
            color={COLORS.red}
            emoji="📉"
          />

          <ReportCard
            title="Production"
            value={formatNumber(summary.totalAlveoles)}
            subtitle="Alvéoles collectées"
            icon="egg-outline"
            color={COLORS.green}
            emoji="🥚"
          />

          <ReportCard
            title="Alimentation"
            value={`${formatNumber(summary.totalSacs)} sacs`}
            subtitle={`${formatNumber(summary.totalAliment)} kg consommés`}
            icon="leaf-outline"
            color={COLORS.orange}
            emoji="🌾"
          />
        </View>

        <SectionTitle emoji="🥚" title="Rapport de production" />

        <View style={styles.detailCard}>
          <DetailRow
            label="Total des alvéoles"
            value={formatNumber(summary.totalAlveoles)}
          />

          <View style={styles.separator} />

          <DetailRow
            label="Nombre de relevés"
            value={formatNumber(records.length)}
          />
        </View>

        <SectionTitle emoji="🌾" title="Rapport d'alimentation" />

        <View style={styles.detailCard}>
          <DetailRow
            label="Sacs consommés"
            value={formatNumber(summary.totalSacs)}
          />

          <View style={styles.separator} />

          <DetailRow
            label="Aliments consommés"
            value={`${formatNumber(summary.totalAliment)} kg`}
          />

          <View style={styles.separator} />

          <DetailRow
            label="Eau consommée"
            value={`${formatNumber(summary.totalEau)} L`}
          />
        </View>

        <SectionTitle emoji="💉" title="Rapport sanitaire" />

        <View style={styles.detailCard}>
          <DetailRow
            label="Vaccinations renseignées"
            value={formatNumber(summary.vaccinations)}
          />

          <View style={styles.separator} />

          <DetailRow
            label="Traitements renseignés"
            value={formatNumber(summary.traitements)}
          />

          <View style={styles.separator} />

          <DetailRow
            label="Observations sanitaires"
            value={formatNumber(summary.observations)}
          />

          <View style={styles.separator} />

          <DetailRow
            label="Mortalité enregistrée"
            value={formatNumber(summary.totalMortalite)}
          />
        </View>

        <SectionTitle emoji="📋" title="Derniers relevés" />

        {summary.latestRecords.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIllustration}>
              <Text style={styles.emptyEmoji}>📋</Text>
            </View>
            <Text style={styles.emptyText}>
              Aucun relevé disponible pour le moment.
            </Text>
          </View>
        ) : (
          summary.latestRecords.map((record) => (
            <TouchableOpacity
              key={record.id}
              style={styles.recordCard}
              activeOpacity={0.8}
              onPress={() => openRecordDetails(record)}
            >
              <View style={styles.recordHeader}>
                <View style={styles.recordIcon}>
                  <Text style={styles.recordEmoji}>🐥</Text>
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={styles.recordTitle}>
                    {record.band?.nom ||
                      `Bande ${record.bandId ?? record.band?.id ?? ""}`}
                  </Text>

                  <Text style={styles.recordDate}>
                    {formatDate(record.date_releve)}
                  </Text>
                </View>

                <Ionicons
                  name="chevron-forward-circle"
                  size={27}
                  color={COLORS.primary}
                />
              </View>

              <View style={styles.recordStats}>
                <Text style={styles.recordStat}>
                  Effectif :{" "}
                  {formatNumber(Number(record.effectif_restant) || 0)}
                </Text>

                <Text style={styles.recordStat}>
                  Mortalité : {formatNumber(Number(record.mortalite_jour) || 0)}
                </Text>

                <Text style={styles.recordStat}>
                  Alvéoles :{" "}
                  {formatNumber(Number(record.alveoles_collectees) || 0)}
                </Text>
              </View>

              <Text style={styles.detailHint}>
                Appuyer pour voir le relevé complet
              </Text>
            </TouchableOpacity>
          ))
        )}

        <View style={styles.footer}>
          <Text style={styles.footerText}>Elevage+ · Rapports de gestion</Text>
        </View>
      </ScrollView>

      {/* FENÊTRE DE DÉTAIL DU RELEVÉ */}
      <Modal
        visible={selectedRecord !== null}
        animationType="slide"
        transparent
        onRequestClose={closeRecordDetails}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View style={styles.modalIcon}>
                <Text style={styles.modalEmoji}>📋</Text>
              </View>

              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>Détails du relevé</Text>

                <Text style={styles.modalSubtitle}>
                  {selectedRecord?.band?.nom ||
                    `Bande ${selectedRecord?.bandId ?? selectedRecord?.band?.id ?? ""}`}
                  {" · "}
                  {formatDate(selectedRecord?.date_releve)}
                </Text>
              </View>

              <TouchableOpacity
                onPress={closeRecordDetails}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={25} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            {detailLoading && (
              <View style={styles.detailLoading}>
                <ActivityIndicator size="large" color={COLORS.primary} />
                <Text style={styles.loadingText}>
                  Chargement du contenu complet...
                </Text>
              </View>
            )}

            {detailError !== "" && (
              <View style={styles.detailWarning}>
                <Ionicons
                  name="alert-circle-outline"
                  size={19}
                  color={COLORS.orange}
                />
                <Text style={styles.detailWarningText}>{detailError}</Text>
              </View>
            )}

            {selectedRecord && (
              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.modalContent}
              >
                <Text style={styles.detailSectionTitle}>
                  INFORMATIONS GÉNÉRALES
                </Text>

                <DetailRow
                  label="Bande"
                  value={
                    selectedRecord.band?.nom ||
                    `Bande ${selectedRecord.bandId ?? selectedRecord.band?.id ?? ""}`
                  }
                />

                <DetailRow
                  label="Date du relevé"
                  value={formatDate(selectedRecord.date_releve)}
                />

                <DetailRow
                  label="Âge de la bande"
                  value={formatDetailNumber(selectedRecord.age_jours, " jours")}
                />

                <DetailRow
                  label="Semaine"
                  value={formatDetailNumber(selectedRecord.semaine)}
                />

                <View style={styles.detailSeparator} />

                <Text style={styles.detailSectionTitle}>
                  EFFECTIFS ET MORTALITÉ
                </Text>

                <DetailRow
                  label="Effectif restant"
                  value={formatDetailNumber(selectedRecord.effectif_restant)}
                />

                <DetailRow
                  label="Mortalité du jour"
                  value={formatDetailNumber(selectedRecord.mortalite_jour)}
                />

                <DetailRow
                  label="Autres sorties"
                  value={formatDetailNumber(selectedRecord.autres_sorties)}
                />

                <View style={styles.detailSeparator} />

                <Text style={styles.detailSectionTitle}>PRODUCTION</Text>

                <DetailRow
                  label="Alvéoles collectées"
                  value={formatDetailNumber(selectedRecord.alveoles_collectees)}
                />

                <View style={styles.detailSeparator} />

                <Text style={styles.detailSectionTitle}>
                  ALIMENTATION ET EAU
                </Text>

                <DetailRow
                  label="Nombre de sacs consommés"
                  value={formatDetailNumber(selectedRecord.nombre_sacs)}
                />

                <DetailRow
                  label="Poids de l'aliment"
                  value={formatDetailNumber(
                    selectedRecord.quantite_aliment_kg,
                    " kg",
                  )}
                />

                <DetailRow
                  label="Eau consommée"
                  value={formatDetailNumber(selectedRecord.eau_litres, " L")}
                />

                <View style={styles.detailSeparator} />

                <Text style={styles.detailSectionTitle}>SUIVI SANITAIRE</Text>

                <DetailRow
                  label="Vaccination"
                  value={formatDetailText(selectedRecord.vaccination)}
                />

                <DetailRow
                  label="Traitement"
                  value={formatDetailText(selectedRecord.traitement)}
                />

                <DetailRow
                  label="Observations sanitaires"
                  value={formatDetailText(selectedRecord.observations_sante)}
                />

                <View style={styles.detailSeparator} />

                <Text style={styles.detailSectionTitle}>
                  OBSERVATIONS GÉNÉRALES
                </Text>

                <View style={styles.observationBox}>
                  <Text style={styles.observationText}>
                    {formatDetailText(selectedRecord.observations)}
                  </Text>
                </View>

                {!!selectedRecord.photoUrl && (
                  <>
                    <Text style={styles.detailSectionTitle}>
                      PHOTO DU RELEVÉ
                    </Text>

                    <Image
                      source={{ uri: selectedRecord.photoUrl }}
                      style={styles.recordPhoto}
                      resizeMode="cover"
                    />
                  </>
                )}
              </ScrollView>
            )}

            <TouchableOpacity
              style={styles.closeModalButton}
              onPress={closeRecordDetails}
            >
              <Text style={styles.closeModalButtonText}>Fermer</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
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
    minHeight: 300,
    alignItems: "center",
    justifyContent: "center",
    padding: 25,
  },
  loadingText: {
    color: COLORS.secondary,
    marginTop: 12,
  },
  errorText: {
    color: COLORS.text,
    textAlign: "center",
    marginTop: 15,
  },
  retryButton: {
    backgroundColor: COLORS.dark,
    paddingHorizontal: 25,
    paddingVertical: 12,
    borderRadius: 14,
    marginTop: 18,
  },
  retryText: {
    color: COLORS.white,
    fontWeight: "800",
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
  heroBigEmoji: { fontSize: 38 },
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

  infoBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.white,
    padding: 14,
    borderRadius: 20,
    marginBottom: 20,
    gap: 11,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  infoIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  infoText: {
    flex: 1,
    color: COLORS.secondary,
    fontSize: 11,
    lineHeight: 17,
  },

  /* Sections */
  sectionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 12,
    marginTop: 8,
  },
  sectionIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  sectionEmoji: { fontSize: 19 },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "900",
    color: COLORS.text,
  },

  /* Cartes de synthèse */
  cardsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 22,
  },
  reportCard: {
    width: "47.5%",
    flexGrow: 1,
    backgroundColor: COLORS.white,
    padding: 15,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: "hidden",
    ...softShadow,
  },
  reportWatermark: {
    position: "absolute",
    right: -4,
    bottom: -6,
    fontSize: 54,
    opacity: 0.12,
  },
  reportAccent: {
    position: "absolute",
    left: 0,
    bottom: 0,
    height: 4,
    width: "38%",
    borderTopRightRadius: 4,
  },
  reportCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 15,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  cardTitle: {
    flex: 1,
    color: COLORS.secondary,
    fontSize: 12,
    fontWeight: "600",
  },
  cardValue: {
    color: COLORS.text,
    fontSize: 22,
    fontWeight: "900",
  },
  cardSubtitle: {
    color: COLORS.secondary,
    fontSize: 11,
    marginTop: 5,
    marginBottom: 6,
  },

  /* Détails */
  detailCard: {
    backgroundColor: COLORS.white,
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 20,
    ...softShadow,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingVertical: 10,
    gap: 12,
  },
  detailLabel: {
    flex: 1,
    color: COLORS.secondary,
    fontSize: 13,
  },
  detailValue: {
    flex: 1,
    color: COLORS.text,
    fontWeight: "800",
    fontSize: 13,
    textAlign: "right",
  },
  separator: {
    height: 1,
    backgroundColor: COLORS.border,
  },

  /* Relevés */
  recordCard: {
    backgroundColor: COLORS.white,
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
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
    borderRadius: 15,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  recordEmoji: { fontSize: 22 },
  recordTitle: {
    fontSize: 15,
    fontWeight: "900",
    color: COLORS.text,
  },
  recordDate: {
    fontSize: 12,
    color: COLORS.secondary,
    marginTop: 4,
  },
  recordStats: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 14,
  },
  recordStat: {
    color: COLORS.secondary,
    fontSize: 11,
    backgroundColor: COLORS.background,
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 10,
    overflow: "hidden",
  },
  detailHint: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: "800",
    marginTop: 12,
  },

  /* États vides */
  emptyCard: {
    backgroundColor: COLORS.white,
    padding: 25,
    borderRadius: 22,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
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
  emptyText: {
    color: COLORS.secondary,
    textAlign: "center",
    marginTop: 10,
  },
  footer: {
    alignItems: "center",
    marginTop: 25,
  },
  footerText: {
    color: COLORS.secondary,
    fontSize: 11,
  },

  /* Fenêtre des détails */
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(60, 25, 8, 0.5)",
    justifyContent: "center",
    padding: 12,
  },
  modalCard: {
    backgroundColor: COLORS.white,
    borderRadius: 26,
    maxHeight: "94%",
    padding: 18,
    overflow: "hidden",
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 11,
  },
  modalIcon: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  modalEmoji: { fontSize: 22 },
  modalTitle: {
    fontSize: 19,
    fontWeight: "900",
    color: COLORS.text,
  },
  modalSubtitle: {
    fontSize: 12,
    color: COLORS.secondary,
    marginTop: 5,
  },
  closeButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.background,
    alignItems: "center",
    justifyContent: "center",
  },
  detailLoading: {
    alignItems: "center",
    paddingVertical: 18,
  },
  modalContent: {
    paddingTop: 12,
    paddingBottom: 15,
  },
  detailSectionTitle: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 0.7,
    marginTop: 17,
    marginBottom: 5,
  },
  detailSeparator: {
    height: 1,
    backgroundColor: COLORS.border,
    marginTop: 8,
    marginBottom: 5,
  },
  observationBox: {
    backgroundColor: COLORS.background,
    borderRadius: 14,
    padding: 13,
    marginTop: 5,
  },
  observationText: {
    color: COLORS.text,
    fontSize: 13,
    lineHeight: 21,
  },
  recordPhoto: {
    width: "100%",
    height: 210,
    borderRadius: 16,
    marginTop: 8,
    backgroundColor: COLORS.background,
  },
  detailWarning: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FDEBD6",
    padding: 10,
    borderRadius: 12,
    marginTop: 12,
    gap: 8,
  },
  detailWarningText: {
    flex: 1,
    color: COLORS.text,
    fontSize: 11,
    lineHeight: 17,
  },
  closeModalButton: {
    backgroundColor: COLORS.dark,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 10,
  },
  closeModalButtonText: {
    color: COLORS.white,
    fontWeight: "800",
    fontSize: 14,
  },
});
