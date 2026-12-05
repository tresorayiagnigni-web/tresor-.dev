import React, { useCallback, useEffect, useState } from "react";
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
  Employee,
  getEmployees,
  createEmployee,
  updateEmployee,
  updateEmployeeStatus,
  deleteEmployee,
} from "../../services/employeeService";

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
};

type FormData = {
  nom: string;
  email: string;
  password: string;
};

const EMPTY_FORM: FormData = {
  nom: "",
  email: "",
  password: "",
};

export default function EmployeesScreen() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [modalVisible, setModalVisible] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [form, setForm] = useState<FormData>(EMPTY_FORM);

  const loadEmployees = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      const data = await getEmployees();
      setEmployees(data);
    } catch (error: any) {
      Alert.alert(
        "Erreur",
        error?.response?.data?.message ||
          "Impossible de charger les employés. Vérifie la connexion au serveur.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadEmployees();
  }, [loadEmployees]);

  const openCreateModal = () => {
    setEditingEmployee(null);
    setForm(EMPTY_FORM);
    setModalVisible(true);
  };

  const openEditModal = (employee: Employee) => {
    setEditingEmployee(employee);
    setForm({
      nom: employee.nom,
      email: employee.email,
      password: "",
    });
    setModalVisible(true);
  };

  const saveEmployee = async () => {
    if (!form.nom.trim() || !form.email.trim()) {
      Alert.alert(
        "Champs obligatoires",
        "Le nom et l’adresse email sont requis.",
      );
      return;
    }

    if (!editingEmployee && form.password.length < 8) {
      Alert.alert(
        "Mot de passe invalide",
        "Le mot de passe doit contenir au moins 8 caractères.",
      );
      return;
    }

    try {
      setSaving(true);

      if (editingEmployee) {
        await updateEmployee(editingEmployee.id, {
          nom: form.nom.trim(),
          email: form.email.trim(),
          ...(form.password ? { password: form.password } : {}),
        });
        Alert.alert(
          "Succès",
          "Les informations de l’employé ont été modifiées.",
        );
      } else {
        await createEmployee({
          nom: form.nom.trim(),
          email: form.email.trim(),
          password: form.password,
        });
        Alert.alert("Succès", "Le compte employé a été créé.");
      }

      setModalVisible(false);
      setForm(EMPTY_FORM);
      await loadEmployees();
    } catch (error: any) {
      Alert.alert(
        "Opération impossible",
        error?.response?.data?.message ||
          "Une erreur est survenue. Vérifie les informations et réessaie.",
      );
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = (employee: Employee) => {
    Alert.alert(
      employee.status ? "Désactiver le compte ?" : "Activer le compte ?",
      `Voulez-vous ${employee.status ? "désactiver" : "activer"} le compte de ${employee.nom} ?`,
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Confirmer",
          onPress: async () => {
            try {
              await updateEmployeeStatus(employee.id, !employee.status);
              await loadEmployees();
            } catch (error: any) {
              Alert.alert(
                "Erreur",
                error?.response?.data?.message ||
                  "Impossible de modifier le statut.",
              );
            }
          },
        },
      ],
    );
  };

  const confirmDelete = (employee: Employee) => {
    Alert.alert(
      "Supprimer cet employé ?",
      `Le compte de ${employee.nom} sera supprimé de la liste, mais son historique sera conservé.`,
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Supprimer",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteEmployee(employee.id);
              await loadEmployees();
              Alert.alert("Succès", "L’employé a été supprimé.");
            } catch (error: any) {
              Alert.alert(
                "Erreur",
                error?.response?.data?.message ||
                  "Impossible de supprimer cet employé.",
              );
            }
          },
        },
      ],
    );
  };

  const filteredEmployees = employees.filter((employee) => {
    const value = search.trim().toLowerCase();
    return (
      employee.nom.toLowerCase().includes(value) ||
      employee.email.toLowerCase().includes(value)
    );
  });

  const activeCount = employees.filter((employee) => employee.status).length;
  const inactiveCount = employees.length - activeCount;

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

          <View style={styles.heroTop}>
            <View style={styles.heroTextBlock}>
              <Text style={styles.title}>Gestion des employés</Text>
              <Text style={styles.subtitle}>
                Gérez les comptes de votre équipe.
              </Text>
            </View>

            <View style={styles.heroIllustration}>
              <View style={styles.heroBigCircle}>
                <Text style={styles.heroBigEmoji}>🧑‍🌾</Text>
              </View>
              <Text style={styles.heroFloatChicken}>🐔</Text>
              <Text style={styles.heroFloatWheat}>🌾</Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.addButton}
            onPress={openCreateModal}
            activeOpacity={0.85}
          >
            <Ionicons
              name="add-circle-outline"
              size={19}
              color={COLORS.white}
            />
            <Text style={styles.addButtonText}>Ajouter un employé</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statWatermark}>👥</Text>
            <Text style={styles.statNumber}>{employees.length}</Text>
            <Text style={styles.statLabel}>Total employés</Text>
            <View
              style={[styles.statAccent, { backgroundColor: COLORS.primary }]}
            />
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statWatermark}>✅</Text>
            <Text style={[styles.statNumber, { color: COLORS.green }]}>
              {activeCount}
            </Text>
            <Text style={styles.statLabel}>Actifs</Text>
            <View
              style={[styles.statAccent, { backgroundColor: COLORS.green }]}
            />
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statWatermark}>⏸️</Text>
            <Text style={[styles.statNumber, { color: COLORS.orange }]}>
              {inactiveCount}
            </Text>
            <Text style={styles.statLabel}>Inactifs</Text>
            <View
              style={[styles.statAccent, { backgroundColor: COLORS.orange }]}
            />
          </View>
        </View>

        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={20} color={COLORS.secondary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Rechercher un employé..."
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

        <View style={styles.listHeader}>
          <Text style={styles.listTitle}>Équipe</Text>
          <View style={styles.countPill}>
            <Text style={styles.listCount}>
              {filteredEmployees.length} résultat(s)
            </Text>
          </View>
        </View>

        {loading ? (
          <ActivityIndicator
            size="large"
            color={COLORS.primary}
            style={{ marginTop: 35 }}
          />
        ) : filteredEmployees.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIllustration}>
              <Text style={styles.emptyEmoji}>🧑‍🌾</Text>
            </View>
            <Text style={styles.emptyTitle}>Aucun employé trouvé</Text>
            <Text style={styles.emptyText}>
              Ajoutez un employé ou modifiez votre recherche.
            </Text>
          </View>
        ) : (
          filteredEmployees.map((employee) => (
            <View key={employee.id} style={styles.employeeCard}>
              <View style={styles.employeeTop}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {employee.nom.trim().charAt(0).toUpperCase()}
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
                      {employee.status ? "Compte actif" : "Compte désactivé"}
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.actions}>
                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={() => openEditModal(employee)}
                >
                  <Ionicons
                    name="create-outline"
                    size={17}
                    color={COLORS.primary}
                  />
                  <Text style={styles.actionText}>Modifier</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={() => toggleStatus(employee)}
                >
                  <Ionicons
                    name={
                      employee.status
                        ? "pause-circle-outline"
                        : "play-circle-outline"
                    }
                    size={17}
                    color={COLORS.orange}
                  />
                  <Text style={[styles.actionText, { color: COLORS.orange }]}>
                    {employee.status ? "Désactiver" : "Activer"}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.actionButton, styles.actionDelete]}
                  onPress={() => confirmDelete(employee)}
                >
                  <Ionicons name="trash-outline" size={17} color={COLORS.red} />
                  <Text style={[styles.actionText, { color: COLORS.red }]}>
                    Supprimer
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}

        <Text style={styles.footer}>Elevage+ · Gestion de l'équipe</Text>
      </ScrollView>

      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleRow}>
                <View style={styles.modalIcon}>
                  <Text style={styles.modalEmoji}>🧑‍🌾</Text>
                </View>
                <Text style={styles.modalTitle}>
                  {editingEmployee ? "Modifier un employé" : "Nouvel employé"}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={25} color={COLORS.secondary} />
              </TouchableOpacity>
            </View>

            <Text style={styles.inputLabel}>Nom complet</Text>
            <TextInput
              style={styles.input}
              placeholder="Ex : Jean Dupont"
              placeholderTextColor={COLORS.secondary}
              value={form.nom}
              onChangeText={(value) => setForm({ ...form, nom: value })}
            />

            <Text style={styles.inputLabel}>Adresse email</Text>
            <TextInput
              style={styles.input}
              placeholder="exemple@email.com"
              placeholderTextColor={COLORS.secondary}
              keyboardType="email-address"
              autoCapitalize="none"
              value={form.email}
              onChangeText={(value) => setForm({ ...form, email: value })}
            />

            <Text style={styles.inputLabel}>
              {editingEmployee
                ? "Nouveau mot de passe (facultatif)"
                : "Mot de passe"}
            </Text>
            <TextInput
              style={styles.input}
              placeholder={
                editingEmployee
                  ? "Laisser vide pour conserver"
                  : "8 caractères minimum"
              }
              placeholderTextColor={COLORS.secondary}
              secureTextEntry
              value={form.password}
              onChangeText={(value) => setForm({ ...form, password: value })}
            />

            <TouchableOpacity
              style={[styles.saveButton, saving && { opacity: 0.7 }]}
              onPress={saveEmployee}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <Text style={styles.saveButtonText}>
                  {editingEmployee
                    ? "Enregistrer les modifications"
                    : "Créer le compte"}
                </Text>
              )}
            </TouchableOpacity>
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
  container: { flex: 1, paddingHorizontal: 20, paddingTop: 8 },

  /* Bandeau */
  hero: {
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
  heroTop: { flexDirection: "row", alignItems: "center" },
  heroTextBlock: { flex: 1, paddingRight: 8 },
  title: { fontSize: 22, fontWeight: "900", color: COLORS.text },
  subtitle: {
    color: COLORS.secondary,
    fontSize: 12,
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
  heroFloatWheat: {
    position: "absolute",
    fontSize: 20,
    right: -2,
    top: 0,
  },
  addButton: {
    backgroundColor: COLORS.dark,
    paddingVertical: 13,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 18,
  },
  addButtonText: { color: COLORS.white, fontSize: 12, fontWeight: "800" },

  /* Stats */
  statsRow: { flexDirection: "row", gap: 9, marginBottom: 18 },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 13,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: "hidden",
    ...softShadow,
  },
  statWatermark: {
    position: "absolute",
    right: -4,
    bottom: -6,
    fontSize: 44,
    opacity: 0.12,
  },
  statAccent: {
    position: "absolute",
    left: 0,
    bottom: 0,
    height: 4,
    width: "40%",
    borderTopRightRadius: 4,
  },
  statNumber: { color: COLORS.text, fontSize: 23, fontWeight: "900" },
  statLabel: {
    color: COLORS.secondary,
    fontSize: 10,
    marginTop: 4,
    marginBottom: 6,
  },

  /* Recherche */
  searchBox: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 22,
    ...softShadow,
  },
  searchInput: {
    flex: 1,
    height: 48,
    color: COLORS.text,
    marginLeft: 9,
    fontSize: 13,
  },

  /* Liste */
  listHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  listTitle: { color: COLORS.text, fontSize: 18, fontWeight: "900" },
  countPill: {
    backgroundColor: COLORS.primaryLight,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 20,
  },
  listCount: { color: COLORS.primary, fontSize: 11, fontWeight: "700" },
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
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: COLORS.primary, fontSize: 18, fontWeight: "900" },
  employeeInfo: { flex: 1, marginLeft: 12 },
  employeeName: { color: COLORS.text, fontSize: 14, fontWeight: "800" },
  employeeEmail: { color: COLORS.secondary, fontSize: 11, marginTop: 3 },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 7,
  },
  statusDot: { width: 7, height: 7, borderRadius: 5 },
  statusText: { fontSize: 10, fontWeight: "700" },
  actions: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginTop: 14,
    paddingTop: 12,
    gap: 6,
  },
  actionButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingVertical: 8,
    borderRadius: 11,
    backgroundColor: COLORS.primaryLight,
  },
  actionDelete: { backgroundColor: "#FCE9E5" },
  actionText: { color: COLORS.primary, fontSize: 10, fontWeight: "800" },

  emptyState: {
    backgroundColor: COLORS.white,
    borderRadius: 22,
    padding: 28,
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
    color: COLORS.text,
    fontWeight: "800",
    fontSize: 15,
    marginTop: 14,
  },
  emptyText: {
    color: COLORS.secondary,
    fontSize: 11,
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
    padding: 20,
  },
  modalCard: { backgroundColor: COLORS.white, borderRadius: 26, padding: 20 },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  modalTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    flex: 1,
  },
  modalIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  modalEmoji: { fontSize: 22 },
  modalTitle: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: "900",
    flexShrink: 1,
  },
  inputLabel: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 7,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    borderRadius: 14,
    height: 48,
    paddingHorizontal: 14,
    color: COLORS.text,
    marginBottom: 15,
    fontSize: 13,
  },
  saveButton: {
    backgroundColor: COLORS.dark,
    borderRadius: 14,
    padding: 15,
    alignItems: "center",
    marginTop: 5,
  },
  saveButtonText: { color: COLORS.white, fontSize: 13, fontWeight: "800" },
});
