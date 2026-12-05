import React, { useCallback, useEffect, useState } from "react";
import { preferencesService } from "../../services/preferencesService";
import {
  ActivityIndicator,
  Alert,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

import {
  Bande,
  createBande,
  getBandes,
  demarrerSuiviPonte,
} from "../../services/bandeService";
import { getFarms, Farm } from "../../services/farmService";
import { BandRecord, getBandRecords } from "../../services/bandRecordService";
import { Employee, getEmployees } from "../../services/employeeService";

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
  orange: "#F59A4B",
  red: "#E03A2F",
  redLight: "#FCE9E5",
};

type Props = {
  role: "ADMIN" | "EMPLOYEE";
  farmId?: number;
};

type FormData = {
  nom: string;
  numero_batiment: string;
  race: string;
  date_demarrage: string;
  effectif_initial: string;
  aliment_demarrage: string;
};

const getToday = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const EMPTY_FORM: FormData = {
  nom: "",
  numero_batiment: "",
  race: "",
  date_demarrage: getToday(),
  effectif_initial: "",
  aliment_demarrage: "",
};

const softShadow = {
  shadowColor: "#8B3A0F",
  shadowOffset: { width: 0, height: 6 },
  shadowOpacity: 0.1,
  shadowRadius: 14,
  elevation: 3,
} as const;

export default function BandesScreen({ role, farmId }: Props) {
  const isAdmin = role === "ADMIN";

  const [bandes, setBandes] = useState<Bande[]>([]);
  const [records, setRecords] = useState<BandRecord[]>([]);
  const [farms, setFarms] = useState<Farm[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);

  const [selectedFarm, setSelectedFarm] = useState<Farm | null>(null);
  const [selectedEmployees, setSelectedEmployees] = useState<number[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [demarragePonteId, setDemarragePonteId] = useState<number | null>(null);

  const [form, setForm] = useState<FormData>(EMPTY_FORM);

  const loadData = useCallback(
    async (isRefresh = false) => {
      try {
        if (isRefresh) setRefreshing(true);
        else setLoading(true);

        const [bandsData, recordsData] = await Promise.all([
          getBandes(isAdmin ? farmId : undefined),
          getBandRecords(isAdmin ? farmId : undefined),
        ]);

        setBandes(bandsData);
        setRecords(recordsData);

        if (isAdmin) {
          const [farmsResult, employeesResult] = await Promise.allSettled([
            getFarms(),
            getEmployees(),
          ]);

          if (farmsResult.status === "fulfilled") {
            setFarms(farmsResult.value);
            try {
              const savedFarmId =
                await preferencesService.getLastSelectedFarm();
              if (savedFarmId) {
                const savedFarm = farmsResult.value.find(
                  (farm) => String(farm.id) === savedFarmId,
                );
                if (savedFarm) {
                  setSelectedFarm((current) => current ?? savedFarm);
                }
              }
            } catch (error) {
              console.log("Erreur restauration exploitation :", error);
            }
          } else {
            Alert.alert(
              "Exploitations",
              "Impossible de récupérer les exploitations.",
            );
          }

          if (employeesResult.status === "fulfilled") {
            setEmployees(
              employeesResult.value.filter(
                (employee) =>
                  employee.role === "EMPLOYEE" && employee.status === true,
              ),
            );
          } else {
            Alert.alert(
              "Employés",
              "Impossible de récupérer la liste des employés.",
            );
          }
        }
      } catch (error: any) {
        Alert.alert(
          "Erreur",
          error?.response?.data?.message ||
            "Impossible de charger les données des bandes.",
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [isAdmin, farmId],
  );

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreateModal = () => {
    setForm({ ...EMPTY_FORM, date_demarrage: getToday() });
    setSelectedEmployees([]);
    setModalVisible(true);
  };

  const toggleEmployee = (id: number) => {
    setSelectedEmployees((current) =>
      current.includes(id)
        ? current.filter((employeeId) => employeeId !== id)
        : [...current, id],
    );
  };

  const saveBande = async () => {
    if (!form.nom.trim()) {
      Alert.alert("Champ obligatoire", "Saisis le nom de la bande.");
      return;
    }
    if (!form.numero_batiment.trim() || !form.race.trim()) {
      Alert.alert(
        "Champs obligatoires",
        "Le numéro du bâtiment et la race sont requis.",
      );
      return;
    }
    if (!selectedFarm) {
      Alert.alert(
        "Exploitation obligatoire",
        "Sélectionne une exploitation active.",
      );
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.date_demarrage)) {
      Alert.alert(
        "Date invalide",
        "Utilise le format AAAA-MM-JJ pour la date.",
      );
      return;
    }
    const date = new Date(`${form.date_demarrage}T00:00:00`);
    if (Number.isNaN(date.getTime())) {
      Alert.alert("Date invalide", "Vérifie la date de démarrage.");
      return;
    }
    const effectif = Number(form.effectif_initial);
    if (!Number.isInteger(effectif) || effectif < 1) {
      Alert.alert(
        "Effectif invalide",
        "L'effectif initial doit être un entier supérieur à zéro.",
      );
      return;
    }

    try {
      setSaving(true);
      await createBande({
        nom: form.nom.trim(),
        numero_batiment: form.numero_batiment.trim(),
        race: form.race.trim(),
        date_demarrage: form.date_demarrage,
        effectif_initial: effectif,
        farmId: selectedFarm.id,
        aliment_demarrage: form.aliment_demarrage.trim() || undefined,
        employeeIds: selectedEmployees,
      });
      Alert.alert("Succès", "La bande a été créée avec succès.");
      setModalVisible(false);
      setForm(EMPTY_FORM);
      setSelectedEmployees([]);
      await loadData();
    } catch (error: any) {
      Alert.alert(
        "Erreur",
        error?.response?.data?.message || "Impossible de créer la bande.",
      );
    } finally {
      setSaving(false);
    }
  };

  const confirmerDemarragePonte = (bande: Bande) => {
    if (!isAdmin) {
      Alert.alert(
        "Accès refusé",
        "Seul l'administrateur peut démarrer le suivi de ponte.",
      );
      return;
    }

    if (bande.status !== "CROISSANCE") {
      Alert.alert(
        "Action impossible",
        "Le suivi de ponte ne peut être démarré que pour une bande en croissance.",
      );
      return;
    }

    if (bande.suivi_ponte_actif || bande.date_debut_ponte) {
      Alert.alert(
        "Suivi déjà démarré",
        "Le suivi de ponte de cette bande a déjà été démarré.",
      );
      return;
    }

    Alert.alert(
      "Démarrer le suivi de ponte",
      `Confirmer le démarrage du suivi de ponte pour ${bande.nom} ?\n\nLa date du jour sera automatiquement enregistrée comme date de début.`,
      [
        {
          text: "Annuler",
          style: "cancel",
        },
        {
          text: "Confirmer",
          onPress: async () => {
            try {
              setDemarragePonteId(bande.id);

              const bandeMiseAJour = await demarrerSuiviPonte(bande.id);

              setBandes((current) =>
                current.map((item) =>
                  item.id === bande.id ? bandeMiseAJour : item,
                ),
              );

              Alert.alert(
                "Succès",
                `Le suivi de ponte de ${bande.nom} a été démarré.`,
              );
            } catch (error: any) {
              Alert.alert(
                "Erreur",
                error?.response?.data?.message ||
                  "Impossible de démarrer le suivi de ponte.",
              );
            } finally {
              setDemarragePonteId(null);
            }
          },
        },
      ],
    );
  };

  const formatDate = (value: string) => {
    if (!value) return "Non renseignée";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleDateString("fr-FR");
  };

  const getRecordsForBand = (bandId: number) => {
    return records
      .filter((record) => {
        const recordBandId = record.bandId ?? record.band?.id;
        return recordBandId === bandId;
      })
      .sort(
        (a, b) =>
          new Date(b.date_releve).getTime() - new Date(a.date_releve).getTime(),
      );
  };

  const getBandStats = (bande: Bande) => {
    const bandRecords = getRecordsForBand(bande.id);
    const latestRecord = bandRecords[0];
    const effectifActuel = latestRecord
      ? latestRecord.effectif_restant
      : bande.effectif_initial;
    const mortaliteCumulee = bandRecords.reduce(
      (total, record) => total + (Number(record.mortalite_jour) || 0),
      0,
    );
    const mortalitePct =
      bande.effectif_initial > 0
        ? (mortaliteCumulee / bande.effectif_initial) * 100
        : 0;
    return { effectifActuel, mortaliteCumulee, mortalitePct, latestRecord };
  };

  const getStatusLabel = (status: Bande["status"]) => {
    switch (status) {
      case "CROISSANCE":
        return "En cours";
      case "TRANSFERRED":
        return "Transférée";
      case "ARCHIVED":
        return "Archivée";
      default:
        return status;
    }
  };

  const getStatusColor = (status: Bande["status"]) => {
    switch (status) {
      case "CROISSANCE":
        return COLORS.green;
      case "TRANSFERRED":
        return COLORS.orange;
      case "ARCHIVED":
        return COLORS.muted;
      default:
        return COLORS.muted;
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadData(true)}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }
      >
        {/* Hero */}
        <View style={styles.hero}>
          <View style={styles.heroCircleLarge} />
          <View style={styles.heroCircleSmall} />
          <View style={styles.heroTextBlock}>
            <Text style={styles.title}>Bandes de poulettes</Text>
            <Text style={styles.subtitle}>Suivi 0 → 2 ans</Text>
            {isAdmin && (
              <TouchableOpacity
                style={styles.heroAddButton}
                onPress={openCreateModal}
                activeOpacity={0.85}
              >
                <Ionicons name="add" size={18} color={COLORS.primary} />
                <Text style={styles.heroAddText}>Nouvelle bande</Text>
              </TouchableOpacity>
            )}
          </View>
          <View style={styles.heroIllustration}>
            <View style={styles.heroBigCircle}>
              <Text style={styles.heroBigEmoji}>🐔</Text>
            </View>
            <Text style={styles.heroFloatTool}>🏠</Text>
            <Text style={styles.heroFloatEgg}>🥚</Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{bandes.length}</Text>
            <Text style={styles.statLabel}>Total bandes</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statNumber, { color: COLORS.green }]}>
              {bandes.filter((b) => b.status === "CROISSANCE").length}
            </Text>
            <Text style={styles.statLabel}>En cours</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statNumber, { color: COLORS.orange }]}>
              {bandes.filter((b) => b.status === "TRANSFERRED").length}
            </Text>
            <Text style={styles.statLabel}>Transférées</Text>
          </View>
        </View>

        {loading ? (
          <ActivityIndicator
            size="large"
            color={COLORS.primary}
            style={{ marginTop: 40 }}
          />
        ) : bandes.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIllustration}>
              <Text style={styles.emptyEmoji}>🐔</Text>
            </View>
            <Text style={styles.emptyTitle}>Aucune bande disponible</Text>
            <Text style={styles.emptyText}>
              {isAdmin
                ? "Crée une bande pour commencer le suivi de ton élevage."
                : "Aucune bande ne t'est actuellement affectée."}
            </Text>
          </View>
        ) : (
          bandes.map((bande) => {
            const stats = getBandStats(bande);
            const statusColor = getStatusColor(bande.status);
            const suiviPonteActif =
              bande.suivi_ponte_actif || Boolean(bande.date_debut_ponte);

            const demarrageEnCours = demarragePonteId === bande.id;

            return (
              <View key={bande.id} style={styles.bandeCard}>
                <View style={styles.bandeHeader}>
                  <View style={styles.bandeIcon}>
                    <Ionicons
                      name="home-outline"
                      size={22}
                      color={COLORS.primary}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.bandeTitle}>{bande.nom}</Text>
                    <Text style={styles.bandeSubtitle}>
                      Bâtiment {bande.numero_batiment}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.badge,
                      { backgroundColor: `${statusColor}22` },
                    ]}
                  >
                    <Text style={[styles.badgeText, { color: statusColor }]}>
                      {getStatusLabel(bande.status)}
                    </Text>
                  </View>
                </View>

                <Text style={styles.farmName}>
                  <Ionicons
                    name="business-outline"
                    size={13}
                    color={COLORS.muted}
                  />{" "}
                  {bande.farm?.nom || "Exploitation non renseignée"}
                </Text>

                <View style={styles.bandeInfo}>
                  <View style={styles.infoItem}>
                    <Text style={styles.infoLabel}>Race</Text>
                    <Text style={styles.infoValue}>{bande.race}</Text>
                  </View>
                  <View style={styles.infoItem}>
                    <Text style={styles.infoLabel}>Démarrage</Text>
                    <Text style={styles.infoValue}>
                      {formatDate(bande.date_demarrage)}
                    </Text>
                  </View>
                </View>

                {/* Suivi de ponte */}
                <View style={styles.ponteContainer}>
                  <View style={styles.ponteHeader}>
                    <Ionicons
                      name="egg-outline"
                      size={19}
                      color={suiviPonteActif ? COLORS.green : COLORS.orange}
                    />

                    <Text style={styles.ponteTitle}>Suivi de ponte</Text>

                    <View
                      style={[
                        styles.ponteBadge,
                        {
                          backgroundColor: suiviPonteActif
                            ? COLORS.greenLight
                            : COLORS.primaryLight,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.ponteBadgeText,
                          {
                            color: suiviPonteActif ? COLORS.green : COLORS.dark,
                          },
                        ]}
                      >
                        {suiviPonteActif ? "Actif" : "Non démarré"}
                      </Text>
                    </View>
                  </View>

                  {suiviPonteActif ? (
                    <Text style={styles.ponteDate}>
                      Début du suivi :{" "}
                      {formatDate(bande.date_debut_ponte || "")}
                    </Text>
                  ) : (
                    <>
                      <Text style={styles.ponteDescription}>
                        Le suivi de production d'œufs n'a pas encore été démarré
                        pour cette bande.
                      </Text>

                      {isAdmin && bande.status === "CROISSANCE" && (
                        <TouchableOpacity
                          style={[
                            styles.ponteButton,
                            demarrageEnCours && { opacity: 0.6 },
                          ]}
                          onPress={() => confirmerDemarragePonte(bande)}
                          disabled={demarrageEnCours}
                          activeOpacity={0.85}
                        >
                          {demarrageEnCours ? (
                            <ActivityIndicator
                              color={COLORS.white}
                              size="small"
                            />
                          ) : (
                            <>
                              <Ionicons
                                name="play-circle-outline"
                                size={19}
                                color={COLORS.white}
                              />
                              <Text style={styles.ponteButtonText}>
                                Démarrer le suivi de ponte
                              </Text>
                            </>
                          )}
                        </TouchableOpacity>
                      )}
                    </>
                  )}
                </View>

                <View style={styles.totalsRow}>
                  <View style={styles.totalBox}>
                    <Text style={styles.totalLabel}>Effectif initial</Text>
                    <Text style={styles.totalValue}>
                      {bande.effectif_initial.toLocaleString("fr-FR")}
                    </Text>
                  </View>
                  <View style={styles.totalBox}>
                    <Text style={styles.totalLabel}>Effectif actuel</Text>
                    <Text
                      style={[styles.totalValue, { color: COLORS.primary }]}
                    >
                      {Number(stats.effectifActuel).toLocaleString("fr-FR")}
                    </Text>
                  </View>
                  <View style={styles.totalBox}>
                    <Text style={styles.totalLabel}>Mortalité cumulée</Text>
                    <Text style={[styles.totalValue, { color: COLORS.red }]}>
                      {stats.mortalitePct.toFixed(1)}%
                    </Text>
                  </View>
                </View>

                {stats.latestRecord ? (
                  <Text style={styles.recordDate}>
                    Dernier relevé :{" "}
                    {formatDate(stats.latestRecord.date_releve)}
                  </Text>
                ) : (
                  <Text style={styles.recordDate}>Aucun relevé enregistré</Text>
                )}

                {bande.employees && bande.employees.length > 0 && (
                  <Text style={styles.employeeText}>
                    <Ionicons
                      name="people-outline"
                      size={13}
                      color={COLORS.muted}
                    />{" "}
                    {bande.employees.map((e) => e.nom).join(", ")}
                  </Text>
                )}
              </View>
            );
          })
        )}

        <Text style={styles.footer}>Elevage+ · Suivi des bandes</Text>
      </ScrollView>

      {isAdmin && (
        <Modal
          visible={modalVisible}
          transparent
          animationType="slide"
          onRequestClose={() => setModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Nouvelle bande</Text>
                <TouchableOpacity onPress={() => setModalVisible(false)}>
                  <Ionicons name="close" size={25} color={COLORS.muted} />
                </TouchableOpacity>
              </View>

              <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                <Text style={styles.inputLabel}>Nom de la bande</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Ex : Bande B01"
                  placeholderTextColor={COLORS.muted}
                  value={form.nom}
                  onChangeText={(value) => setForm({ ...form, nom: value })}
                />

                <Text style={styles.inputLabel}>Exploitation active</Text>
                {farms.length === 0 ? (
                  <Text style={styles.warningText}>
                    Aucune exploitation active disponible.
                  </Text>
                ) : (
                  <View style={styles.selectionList}>
                    {farms.map((farm) => (
                      <TouchableOpacity
                        key={farm.id}
                        style={[
                          styles.selectionItem,
                          selectedFarm?.id === farm.id &&
                            styles.selectionItemActive,
                        ]}
                        onPress={async () => {
                          setSelectedFarm(farm);
                          try {
                            await preferencesService.saveLastSelectedFarm(
                              farm.id,
                            );
                          } catch (error) {
                            console.log(
                              "Erreur sauvegarde exploitation :",
                              error,
                            );
                          }
                        }}
                      >
                        <Text
                          style={[
                            styles.selectionText,
                            selectedFarm?.id === farm.id &&
                              styles.selectionTextActive,
                          ]}
                        >
                          {farm.nom}
                        </Text>
                        <Ionicons
                          name={
                            selectedFarm?.id === farm.id
                              ? "radio-button-on"
                              : "radio-button-off"
                          }
                          size={20}
                          color={
                            selectedFarm?.id === farm.id
                              ? COLORS.primary
                              : COLORS.muted
                          }
                        />
                      </TouchableOpacity>
                    ))}
                  </View>
                )}

                <Text style={styles.inputLabel}>Numéro du bâtiment</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Ex : A12"
                  placeholderTextColor={COLORS.muted}
                  value={form.numero_batiment}
                  onChangeText={(value) =>
                    setForm({ ...form, numero_batiment: value })
                  }
                />

                <Text style={styles.inputLabel}>Race</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Ex : Lohmann Brown"
                  placeholderTextColor={COLORS.muted}
                  value={form.race}
                  onChangeText={(value) => setForm({ ...form, race: value })}
                />

                <Text style={styles.inputLabel}>Date de démarrage</Text>
                <TextInput
                  style={styles.input}
                  placeholder="AAAA-MM-JJ"
                  placeholderTextColor={COLORS.muted}
                  value={form.date_demarrage}
                  onChangeText={(value) =>
                    setForm({ ...form, date_demarrage: value })
                  }
                />

                <Text style={styles.inputLabel}>Effectif initial</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Ex : 5000"
                  placeholderTextColor={COLORS.muted}
                  keyboardType="numeric"
                  value={form.effectif_initial}
                  onChangeText={(value) =>
                    setForm({ ...form, effectif_initial: value })
                  }
                />

                <Text style={styles.inputLabel}>
                  Aliment de démarrage (facultatif)
                </Text>
                <TextInput
                  style={styles.input}
                  placeholder="Type d'aliment"
                  placeholderTextColor={COLORS.muted}
                  value={form.aliment_demarrage}
                  onChangeText={(value) =>
                    setForm({ ...form, aliment_demarrage: value })
                  }
                />

                <Text style={styles.inputLabel}>
                  Affecter des employés (facultatif)
                </Text>
                {employees.length === 0 ? (
                  <Text style={styles.warningText}>
                    Aucun employé actif disponible.
                  </Text>
                ) : (
                  <View style={styles.selectionList}>
                    {employees.map((employee) => {
                      const selected = selectedEmployees.includes(employee.id);
                      return (
                        <TouchableOpacity
                          key={employee.id}
                          style={[
                            styles.selectionItem,
                            selected && styles.selectionItemActive,
                          ]}
                          onPress={() => toggleEmployee(employee.id)}
                        >
                          <View>
                            <Text
                              style={[
                                styles.selectionText,
                                selected && styles.selectionTextActive,
                              ]}
                            >
                              {employee.nom}
                            </Text>
                            <Text style={styles.employeeEmail}>
                              {employee.email}
                            </Text>
                          </View>
                          <Ionicons
                            name={selected ? "checkbox" : "square-outline"}
                            size={21}
                            color={selected ? COLORS.primary : COLORS.muted}
                          />
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}

                <TouchableOpacity
                  style={[styles.saveButton, saving && { opacity: 0.7 }]}
                  onPress={saveBande}
                  disabled={saving}
                >
                  {saving ? (
                    <ActivityIndicator color={COLORS.white} />
                  ) : (
                    <Text style={styles.saveButtonText}>Créer la bande</Text>
                  )}
                </TouchableOpacity>
              </ScrollView>
            </View>
          </View>
        </Modal>
      )}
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
    marginTop: 5,
  },
  heroAddButton: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255,255,255,0.85)",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginTop: 12,
  },
  heroAddText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: "800",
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
    fontSize: 20,
    right: -2,
    top: 0,
  },
  heroFloatEgg: {
    position: "absolute",
    fontSize: 20,
    left: -6,
    bottom: 4,
  },

  statsRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...softShadow,
  },
  statNumber: {
    color: COLORS.text,
    fontSize: 22,
    fontWeight: "900",
  },
  statLabel: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 4,
  },

  bandeCard: {
    backgroundColor: COLORS.white,
    borderRadius: 22,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...softShadow,
  },
  bandeHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  bandeIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  bandeTitle: {
    fontSize: 15,
    fontWeight: "900",
    color: COLORS.text,
  },
  bandeSubtitle: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 2,
  },
  farmName: {
    fontSize: 12,
    color: COLORS.muted,
    marginBottom: 12,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "800",
  },
  bandeInfo: {
    flexDirection: "row",
    gap: 20,
    marginBottom: 14,
  },
  infoItem: { flex: 1 },
  infoLabel: {
    fontSize: 11,
    color: COLORS.muted,
  },
  infoValue: {
    fontSize: 13,
    fontWeight: "800",
    color: COLORS.text,
    marginTop: 2,
  },
  totalsRow: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 12,
    gap: 8,
  },
  totalBox: {
    flex: 1,
    alignItems: "center",
  },
  totalLabel: {
    fontSize: 10,
    color: COLORS.muted,
    textAlign: "center",
  },
  totalValue: {
    fontSize: 15,
    fontWeight: "900",
    color: COLORS.text,
    marginTop: 3,
  },
  recordDate: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 12,
  },
  employeeText: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 8,
  },

  ponteContainer: {
    backgroundColor: "#FFF9F4",
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 15,
    padding: 13,
    marginTop: 14,
  },
  ponteHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  ponteTitle: {
    flex: 1,
    fontSize: 13,
    fontWeight: "800",
    color: COLORS.text,
  },
  ponteBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  ponteBadgeText: {
    fontSize: 11,
    fontWeight: "800",
  },
  ponteDate: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.green,
    marginTop: 10,
  },
  ponteDescription: {
    fontSize: 12,
    color: COLORS.muted,
    lineHeight: 19,
    marginTop: 9,
  },
  ponteButton: {
    backgroundColor: COLORS.dark,
    borderRadius: 12,
    paddingVertical: 11,
    paddingHorizontal: 12,
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  ponteButtonText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: "800",
  },

  emptyCard: {
    backgroundColor: COLORS.white,
    borderRadius: 22,
    padding: 32,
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
    fontSize: 16,
    fontWeight: "900",
    color: COLORS.text,
    marginTop: 14,
  },
  emptyText: {
    fontSize: 13,
    color: COLORS.muted,
    textAlign: "center",
    marginTop: 8,
    lineHeight: 20,
  },
  footer: {
    textAlign: "center",
    color: COLORS.muted,
    fontSize: 11,
    marginVertical: 28,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(30,24,21,0.5)",
    justifyContent: "center",
    padding: 16,
  },
  modalCard: {
    backgroundColor: COLORS.white,
    borderRadius: 24,
    padding: 20,
    maxHeight: "90%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 18,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "900",
    color: COLORS.text,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.text,
    marginBottom: 6,
    marginTop: 4,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    height: 48,
    paddingHorizontal: 14,
    color: COLORS.text,
    marginBottom: 14,
    fontSize: 14,
    backgroundColor: COLORS.background,
  },
  selectionList: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    marginBottom: 14,
    overflow: "hidden",
  },
  selectionItem: {
    paddingHorizontal: 14,
    paddingVertical: 13,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  selectionItemActive: {
    backgroundColor: COLORS.primaryLight,
  },
  selectionText: {
    fontSize: 13,
    color: COLORS.text,
    fontWeight: "600",
  },
  selectionTextActive: {
    color: COLORS.primary,
  },
  employeeEmail: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 3,
  },
  warningText: {
    fontSize: 12,
    color: COLORS.red,
    marginBottom: 14,
  },
  saveButton: {
    backgroundColor: COLORS.dark,
    borderRadius: 14,
    padding: 15,
    alignItems: "center",
    marginTop: 6,
    marginBottom: 12,
  },
  saveButtonText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: "800",
  },
});
