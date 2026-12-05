import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Modal,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { Employee, getEmployees } from "../../services/employeeService";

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
  orangeLight: "#FDEBD6",
  red: "#E03A2F",
};

type FilterType = "TOUS" | "ACTIFS" | "INACTIFS";

export default function EffectifsScreen() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterType>("TOUS");
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(
    null,
  );

  const loadEmployees = useCallback(async (refresh = false) => {
    try {
      if (refresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const data = await getEmployees();
      setEmployees(data);
    } catch (error: any) {
      Alert.alert(
        "Erreur",
        error?.response?.data?.message ||
          "Impossible de récupérer les effectifs. Vérifie ta connexion.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadEmployees();
  }, [loadEmployees]);

  const activeCount = employees.filter((employee) => employee.status).length;
  const inactiveCount = employees.length - activeCount;

  const filteredEmployees = useMemo(() => {
    const searchValue = search.trim().toLowerCase();

    return employees.filter((employee) => {
      const matchesSearch =
        employee.nom.toLowerCase().includes(searchValue) ||
        employee.email.toLowerCase().includes(searchValue);

      const matchesFilter =
        filter === "TOUS" ||
        (filter === "ACTIFS" && employee.status) ||
        (filter === "INACTIFS" && !employee.status);

      return matchesSearch && matchesFilter;
    });
  }, [employees, search, filter]);

  const formatDate = (date?: string) => {
    if (!date) return "Non renseignée";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Date indisponible";
    }

    return parsedDate.toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  };

  const getInitials = (nom: string) => {
    return nom
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("");
  };

  const renderFilter = (value: FilterType, label: string, count: number) => (
    <TouchableOpacity
      key={value}
      style={[
        styles.filterButton,
        filter === value && styles.filterButtonActive,
      ]}
      onPress={() => setFilter(value)}
    >
      <Text
        style={[styles.filterText, filter === value && styles.filterTextActive]}
      >
        {label} ({count})
      </Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadEmployees(true)}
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
            <Text style={styles.title}>Effectifs</Text>
            <Text style={styles.subtitle}>
              Vue globale du personnel de l'exploitation.
            </Text>
          </View>

          <View style={styles.heroIllustration}>
            <View style={styles.heroBigCircle}>
              <Text style={styles.heroBigEmoji}>👩‍🌾</Text>
            </View>
            <Text style={styles.heroFloatChicken}>🐔</Text>
            <Text style={styles.heroFloatEgg}>🥚</Text>
          </View>
        </View>

        {/* Statistiques */}
        <View style={styles.statsGrid}>
          <View style={styles.totalCard}>
            <Text style={styles.totalWatermark}>👩‍🌾</Text>

            <View style={styles.statIcon}>
              <Ionicons name="people" size={21} color={COLORS.white} />
            </View>
            <Text style={styles.totalNumber}>{employees.length}</Text>
            <Text style={styles.totalLabel}>Total employés</Text>
            <Text style={styles.totalDescription}>Personnel enregistré</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statWatermark}>✅</Text>
            <View
              style={[styles.smallIcon, { backgroundColor: COLORS.greenLight }]}
            >
              <Ionicons
                name="checkmark-circle"
                size={20}
                color={COLORS.green}
              />
            </View>
            <Text style={[styles.statNumber, { color: COLORS.green }]}>
              {activeCount}
            </Text>
            <Text style={styles.statLabel}>Employés actifs</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statWatermark}>⏸️</Text>
            <View
              style={[
                styles.smallIcon,
                { backgroundColor: COLORS.orangeLight },
              ]}
            >
              <Ionicons name="pause-circle" size={20} color={COLORS.orange} />
            </View>
            <Text style={[styles.statNumber, { color: COLORS.orange }]}>
              {inactiveCount}
            </Text>
            <Text style={styles.statLabel}>Comptes désactivés</Text>
          </View>
        </View>

        {/* Recherche */}
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={20} color={COLORS.secondary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Rechercher par nom ou email..."
            placeholderTextColor={COLORS.secondary}
            value={search}
            onChangeText={setSearch}
          />

          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch("")}>
              <Ionicons
                name="close-circle"
                size={19}
                color={COLORS.secondary}
              />
            </TouchableOpacity>
          )}
        </View>

        {/* Filtres */}
        <View style={styles.filters}>
          {renderFilter("TOUS", "Tous", employees.length)}
          {renderFilter("ACTIFS", "Actifs", activeCount)}
          {renderFilter("INACTIFS", "Inactifs", inactiveCount)}
        </View>

        {/* Liste */}
        <View style={styles.listHeader}>
          <View>
            <Text style={styles.listTitle}>Personnel de l'exploitation</Text>
            <Text style={styles.listSubtitle}>
              Consultez les informations des employés.
            </Text>
          </View>

          <View style={styles.resultBadge}>
            <Text style={styles.resultText}>{filteredEmployees.length}</Text>
          </View>
        </View>

        {loading ? (
          <ActivityIndicator
            size="large"
            color={COLORS.primary}
            style={{ marginTop: 40 }}
          />
        ) : filteredEmployees.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIllustration}>
              <Text style={styles.emptyEmoji}>👩‍🌾</Text>
            </View>
            <Text style={styles.emptyTitle}>Aucun employé trouvé</Text>
            <Text style={styles.emptyText}>
              Aucun employé ne correspond à cette recherche.
            </Text>
          </View>
        ) : (
          filteredEmployees.map((employee) => (
            <TouchableOpacity
              key={employee.id}
              style={styles.employeeCard}
              activeOpacity={0.85}
              onPress={() => setSelectedEmployee(employee)}
            >
              <View style={styles.employeeTop}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {getInitials(employee.nom)}
                  </Text>
                </View>

                <View style={styles.employeeInfo}>
                  <Text style={styles.employeeName}>{employee.nom}</Text>
                  <Text style={styles.employeeEmail}>{employee.email}</Text>

                  <View style={styles.statusRow}>
                    <View
                      style={[
                        styles.statusDot,
                        {
                          backgroundColor: employee.status
                            ? COLORS.green
                            : COLORS.orange,
                        },
                      ]}
                    />
                    <Text
                      style={[
                        styles.statusText,
                        {
                          color: employee.status ? COLORS.green : COLORS.orange,
                        },
                      ]}
                    >
                      {employee.status ? "Actif" : "Désactivé"}
                    </Text>
                  </View>
                </View>

                <View style={styles.detailsIcon}>
                  <Ionicons
                    name="chevron-forward"
                    size={19}
                    color={COLORS.primary}
                  />
                </View>
              </View>

              <View style={styles.cardFooter}>
                <View style={styles.dateInfo}>
                  <Ionicons
                    name="calendar-outline"
                    size={14}
                    color={COLORS.secondary}
                  />
                  <Text style={styles.dateText}>
                    Inscrit le {formatDate(employee.cree_le)}
                  </Text>
                </View>

                <Text style={styles.employeeId}>N° {employee.id}</Text>
              </View>
            </TouchableOpacity>
          ))
        )}

        <Text style={styles.footer}>Élevage+ · Effectifs du personnel</Text>
      </ScrollView>

      {/* Fiche détaillée */}
      <Modal
        visible={selectedEmployee !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedEmployee(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Fiche de l'employé</Text>

              <TouchableOpacity onPress={() => setSelectedEmployee(null)}>
                <Ionicons
                  name="close-circle"
                  size={27}
                  color={COLORS.secondary}
                />
              </TouchableOpacity>
            </View>

            {selectedEmployee && (
              <>
                <View style={styles.profile}>
                  <View style={styles.profileAvatar}>
                    <Text style={styles.profileInitials}>
                      {getInitials(selectedEmployee.nom)}
                    </Text>
                  </View>

                  <Text style={styles.profileName}>{selectedEmployee.nom}</Text>

                  <View
                    style={[
                      styles.profileStatus,
                      {
                        backgroundColor: selectedEmployee.status
                          ? COLORS.greenLight
                          : COLORS.orangeLight,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: selectedEmployee.status
                          ? COLORS.green
                          : COLORS.orange,
                        fontSize: 11,
                        fontWeight: "800",
                      }}
                    >
                      {selectedEmployee.status
                        ? "COMPTE ACTIF"
                        : "COMPTE DÉSACTIVÉ"}
                    </Text>
                  </View>
                </View>

                <View style={styles.detailRow}>
                  <View style={styles.detailIcon}>
                    <Ionicons
                      name="person-outline"
                      size={18}
                      color={COLORS.primary}
                    />
                  </View>
                  <View style={styles.detailContent}>
                    <Text style={styles.detailLabel}>Nom complet</Text>
                    <Text style={styles.detailValue}>
                      {selectedEmployee.nom}
                    </Text>
                  </View>
                </View>

                <View style={styles.detailRow}>
                  <View style={styles.detailIcon}>
                    <Ionicons
                      name="mail-outline"
                      size={18}
                      color={COLORS.primary}
                    />
                  </View>
                  <View style={styles.detailContent}>
                    <Text style={styles.detailLabel}>Adresse email</Text>
                    <Text style={styles.detailValue}>
                      {selectedEmployee.email}
                    </Text>
                  </View>
                </View>

                <View style={styles.detailRow}>
                  <View style={styles.detailIcon}>
                    <Ionicons
                      name="shield-checkmark-outline"
                      size={18}
                      color={COLORS.primary}
                    />
                  </View>
                  <View style={styles.detailContent}>
                    <Text style={styles.detailLabel}>Rôle</Text>
                    <Text style={styles.detailValue}>Employé</Text>
                  </View>
                </View>

                <View style={styles.detailRow}>
                  <View style={styles.detailIcon}>
                    <Ionicons
                      name="calendar-outline"
                      size={18}
                      color={COLORS.primary}
                    />
                  </View>
                  <View style={styles.detailContent}>
                    <Text style={styles.detailLabel}>Date de création</Text>
                    <Text style={styles.detailValue}>
                      {formatDate(selectedEmployee.cree_le)}
                    </Text>
                  </View>
                </View>

                <View style={styles.detailRow}>
                  <View style={styles.detailIcon}>
                    <Ionicons
                      name="time-outline"
                      size={18}
                      color={COLORS.primary}
                    />
                  </View>
                  <View style={styles.detailContent}>
                    <Text style={styles.detailLabel}>
                      Dernière modification
                    </Text>
                    <Text style={styles.detailValue}>
                      {formatDate(selectedEmployee.modifier_le)}
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.closeButton}
                  onPress={() => setSelectedEmployee(null)}
                >
                  <Text style={styles.closeButtonText}>Fermer la fiche</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>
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
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 8,
    backgroundColor: COLORS.background,
  },

  /* Bandeau */
  hero: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.primaryLight,
    borderRadius: 26,
    padding: 20,
    marginBottom: 20,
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
  title: { fontSize: 24, fontWeight: "900", color: COLORS.text },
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
  heroFloatEgg: {
    position: "absolute",
    fontSize: 20,
    right: -2,
    top: 0,
  },

  /* Stats */
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 19,
  },
  totalCard: {
    width: "100%",
    backgroundColor: COLORS.dark,
    borderRadius: 24,
    padding: 18,
    overflow: "hidden",
    ...softShadow,
  },
  totalWatermark: {
    position: "absolute",
    right: 14,
    bottom: 4,
    fontSize: 84,
    opacity: 0.18,
  },
  statIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  totalNumber: {
    fontSize: 34,
    fontWeight: "900",
    color: COLORS.white,
    marginTop: 10,
  },
  totalLabel: { fontSize: 14, color: COLORS.white, fontWeight: "800" },
  totalDescription: {
    fontSize: 11,
    color: "#F6D9C5",
    marginTop: 4,
  },
  statCard: {
    flex: 1,
    minWidth: "45%",
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 14,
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
  smallIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  statNumber: { fontSize: 26, fontWeight: "900", marginTop: 9 },
  statLabel: { color: COLORS.secondary, fontSize: 11, marginTop: 3 },

  /* Recherche & filtres */
  searchBox: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 13,
    ...softShadow,
  },
  searchInput: {
    flex: 1,
    height: 48,
    color: COLORS.text,
    marginLeft: 9,
    fontSize: 12,
  },
  filters: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 22,
  },
  filterButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
  },
  filterButtonActive: {
    backgroundColor: COLORS.dark,
    borderColor: COLORS.dark,
  },
  filterText: {
    fontSize: 10,
    color: COLORS.secondary,
    fontWeight: "700",
  },
  filterTextActive: { color: COLORS.white },

  /* Liste */
  listHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  listTitle: { fontSize: 16, fontWeight: "900", color: COLORS.text },
  listSubtitle: { fontSize: 10, color: COLORS.secondary, marginTop: 4 },
  resultBadge: {
    minWidth: 32,
    height: 32,
    borderRadius: 11,
    backgroundColor: COLORS.primaryLight,
    justifyContent: "center",
    alignItems: "center",
  },
  resultText: { color: COLORS.primary, fontSize: 12, fontWeight: "900" },
  employeeCard: {
    backgroundColor: COLORS.white,
    borderRadius: 22,
    padding: 15,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...softShadow,
  },
  employeeTop: { flexDirection: "row", alignItems: "center" },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 17,
    backgroundColor: COLORS.primaryLight,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: { fontSize: 17, fontWeight: "900", color: COLORS.primary },
  employeeInfo: { flex: 1, marginLeft: 12 },
  employeeName: { fontSize: 14, fontWeight: "900", color: COLORS.text },
  employeeEmail: { fontSize: 11, color: COLORS.secondary, marginTop: 4 },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 7,
  },
  statusDot: { width: 7, height: 7, borderRadius: 5 },
  statusText: { fontSize: 10, fontWeight: "800" },
  detailsIcon: {
    width: 32,
    height: 32,
    borderRadius: 11,
    backgroundColor: COLORS.primaryLight,
    justifyContent: "center",
    alignItems: "center",
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginTop: 13,
    paddingTop: 11,
  },
  dateInfo: { flexDirection: "row", alignItems: "center", gap: 5 },
  dateText: { fontSize: 10, color: COLORS.secondary },
  employeeId: { fontSize: 10, color: COLORS.secondary, fontWeight: "800" },

  emptyState: {
    backgroundColor: COLORS.white,
    borderRadius: 22,
    padding: 30,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyIllustration: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyEmoji: { fontSize: 36 },
  emptyTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: COLORS.text,
    marginTop: 14,
  },
  emptyText: {
    fontSize: 11,
    color: COLORS.secondary,
    textAlign: "center",
    marginTop: 6,
  },
  footer: {
    textAlign: "center",
    color: COLORS.secondary,
    fontSize: 10,
    marginVertical: 25,
  },

  /* Modal */
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(60, 25, 8, 0.5)",
    justifyContent: "center",
    padding: 17,
  },
  modalCard: {
    backgroundColor: COLORS.white,
    borderRadius: 26,
    padding: 20,
    maxHeight: "90%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 18,
  },
  modalTitle: { fontSize: 18, fontWeight: "900", color: COLORS.text },
  profile: {
    alignItems: "center",
    marginBottom: 18,
    paddingVertical: 16,
    backgroundColor: COLORS.primaryLight,
    borderRadius: 20,
  },
  profileAvatar: {
    width: 68,
    height: 68,
    borderRadius: 23,
    backgroundColor: COLORS.white,
    justifyContent: "center",
    alignItems: "center",
  },
  profileInitials: { color: COLORS.primary, fontSize: 24, fontWeight: "900" },
  profileName: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: "900",
    marginTop: 10,
  },
  profileStatus: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    marginTop: 8,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 11,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  detailIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  detailContent: { flex: 1 },
  detailLabel: { color: COLORS.secondary, fontSize: 10 },
  detailValue: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: "800",
    marginTop: 4,
  },
  closeButton: {
    backgroundColor: COLORS.dark,
    borderRadius: 14,
    padding: 14,
    alignItems: "center",
    marginTop: 16,
  },
  closeButtonText: { color: COLORS.white, fontSize: 12, fontWeight: "900" },
});
