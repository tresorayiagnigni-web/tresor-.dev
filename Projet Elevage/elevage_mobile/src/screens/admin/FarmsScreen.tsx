import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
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
  Farm,
  CreateFarmData,
  getFarms,
  createFarm,
  updateFarm,
  deleteFarm,
} from "../../services/farmService";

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
  red: "#E03A2F",
  redLight: "#FCE9E5",
};

interface FarmForm {
  nom: string;
  localisation: string;
  responsable: string;
  telephone: string;
}

const initialForm: FarmForm = {
  nom: "",
  localisation: "",
  responsable: "",
  telephone: "",
};

export default function FarmsScreen() {
  const [farms, setFarms] = useState<Farm[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [modalVisible, setModalVisible] = useState(false);
  const [editingFarm, setEditingFarm] = useState<Farm | null>(null);
  const [form, setForm] = useState<FarmForm>(initialForm);

  const loadFarms = useCallback(async () => {
    try {
      const data = await getFarms();
      setFarms(data);
    } catch (error: any) {
      Alert.alert(
        "Erreur",
        error?.response?.data?.message ||
          "Impossible de charger les exploitations.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadFarms();
  }, [loadFarms]);

  const openCreateModal = () => {
    setEditingFarm(null);
    setForm(initialForm);
    setModalVisible(true);
  };

  const openEditModal = (farm: Farm) => {
    setEditingFarm(farm);
    setForm({
      nom: farm.nom || "",
      localisation: farm.localisation || "",
      responsable: farm.responsable || "",
      telephone: farm.telephone || "",
    });
    setModalVisible(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalVisible(false);
    setEditingFarm(null);
    setForm(initialForm);
  };

  const handleSave = async () => {
    if (!form.nom.trim()) {
      Alert.alert(
        "Champ obligatoire",
        "Le nom de l’exploitation est obligatoire.",
      );
      return;
    }

    const payload: CreateFarmData = {
      nom: form.nom.trim(),
      localisation: form.localisation.trim(),
      responsable: form.responsable.trim(),
      telephone: form.telephone.trim(),
    };

    try {
      setSaving(true);

      if (editingFarm) {
        await updateFarm(editingFarm.id, payload);
        Alert.alert("Succès", "L’exploitation a été modifiée.");
      } else {
        await createFarm(payload);
        Alert.alert("Succès", "L’exploitation a été créée.");
      }

      setModalVisible(false);
      setEditingFarm(null);
      setForm(initialForm);
      await loadFarms();
    } catch (error: any) {
      const message = error?.response?.data?.message;
      Alert.alert(
        "Erreur",
        Array.isArray(message)
          ? message.join("\n")
          : message || "Une erreur est survenue.",
      );
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = (farm: Farm) => {
    Alert.alert(
      "Désactiver l’exploitation",
      `Veux-tu vraiment désactiver « ${farm.nom} » ?`,
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Désactiver",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteFarm(farm.id);
              Alert.alert("Succès", "L’exploitation a été désactivée.");
              await loadFarms();
            } catch (error: any) {
              Alert.alert(
                "Erreur",
                error?.response?.data?.message ||
                  "Impossible de désactiver cette exploitation.",
              );
            }
          },
        },
      ],
    );
  };

  const isActive = (status: boolean | number) =>
    status === true || status === 1;

  const activeCount = farms.filter((farm) => isActive(farm.status)).length;

  const renderFarm = ({ item }: { item: Farm }) => {
    const active = isActive(item.status);

    return (
      <View style={styles.farmCard}>
        <Text style={styles.cardWatermark}>🏡</Text>

        <View style={styles.cardHeader}>
          <View style={styles.farmIcon}>
            <Text style={styles.farmEmoji}>🏡</Text>
          </View>

          <View style={styles.farmInfo}>
            <Text style={styles.farmName}>{item.nom}</Text>
            <Text style={styles.farmLocation}>
              {item.localisation || "Localisation non renseignée"}
            </Text>
          </View>

          <View
            style={[
              styles.statusBadge,
              active ? styles.activeBadge : styles.inactiveBadge,
            ]}
          >
            <Text
              style={[
                styles.statusText,
                active ? styles.activeText : styles.inactiveText,
              ]}
            >
              {active ? "Active" : "Inactive"}
            </Text>
          </View>
        </View>

        <View style={styles.separator} />

        <View style={styles.details}>
          <View style={styles.detailItem}>
            <View style={styles.detailIcon}>
              <Ionicons
                name="person-outline"
                size={15}
                color={COLORS.primary}
              />
            </View>
            <Text style={styles.detailText}>
              {item.responsable || "Responsable non renseigné"}
            </Text>
          </View>

          <View style={styles.detailItem}>
            <View style={styles.detailIcon}>
              <Ionicons name="call-outline" size={15} color={COLORS.primary} />
            </View>
            <Text style={styles.detailText}>
              {item.telephone || "Téléphone non renseigné"}
            </Text>
          </View>
        </View>

        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.editButton}
            onPress={() => openEditModal(item)}
          >
            <Ionicons name="create-outline" size={17} color={COLORS.primary} />
            <Text style={styles.editButtonText}>Modifier</Text>
          </TouchableOpacity>

          {active && (
            <TouchableOpacity
              style={styles.deleteButton}
              onPress={() => confirmDelete(item)}
            >
              <Ionicons name="ban-outline" size={17} color={COLORS.red} />
              <Text style={styles.deleteButtonText}>Désactiver</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Chargement des exploitations...</Text>
      </View>
    );
  }

  const renderHeader = () => (
    <>
      {/* Bandeau illustré */}
      <View style={styles.hero}>
        <View style={styles.heroCircleLarge} />
        <View style={styles.heroCircleSmall} />

        <View style={styles.heroTop}>
          <View style={styles.heroTextBlock}>
            <Text style={styles.title}>Exploitations</Text>
            <Text style={styles.subtitle}>
              Gérez les exploitations de votre élevage
            </Text>
          </View>

          <View style={styles.heroIllustration}>
            <View style={styles.heroBigCircle}>
              <Text style={styles.heroBigEmoji}>🏡</Text>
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
          <Ionicons name="add-circle-outline" size={19} color={COLORS.white} />
          <Text style={styles.addButtonText}>Ajouter une exploitation</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.counterCard}>
        <Text style={styles.counterWatermark}>🐔</Text>

        <View style={styles.counterIcon}>
          <Ionicons name="business" size={25} color={COLORS.white} />
        </View>
        <View>
          <Text style={styles.counterValue}>{activeCount}</Text>
          <Text style={styles.counterLabel}>Exploitations actives</Text>
        </View>
      </View>
    </>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={farms}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderFarm}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={renderHeader}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
            onRefresh={() => {
              setRefreshing(true);
              loadFarms();
            }}
          />
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <View style={styles.emptyIllustration}>
              <Text style={styles.emptyEmoji}>🏡</Text>
            </View>
            <Text style={styles.emptyTitle}>Aucune exploitation</Text>
            <Text style={styles.emptyText}>
              Ajoutez votre première exploitation pour pouvoir créer des bandes.
            </Text>
          </View>
        }
      />

      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        onRequestClose={closeModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleRow}>
                <View style={styles.modalIcon}>
                  <Text style={styles.modalEmoji}>🏡</Text>
                </View>
                <Text style={styles.modalTitle}>
                  {editingFarm
                    ? "Modifier l’exploitation"
                    : "Nouvelle exploitation"}
                </Text>
              </View>

              <TouchableOpacity onPress={closeModal} disabled={saving}>
                <Ionicons name="close" size={25} color={COLORS.secondary} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.label}>Nom de l’exploitation *</Text>
              <TextInput
                style={styles.input}
                placeholder="Ex : Ferme de Yaoundé"
                placeholderTextColor={COLORS.secondary}
                value={form.nom}
                onChangeText={(value) =>
                  setForm((previous) => ({ ...previous, nom: value }))
                }
              />

              <Text style={styles.label}>Localisation</Text>
              <TextInput
                style={styles.input}
                placeholder="Ex : Yaoundé, Centre"
                placeholderTextColor={COLORS.secondary}
                value={form.localisation}
                onChangeText={(value) =>
                  setForm((previous) => ({ ...previous, localisation: value }))
                }
              />

              <Text style={styles.label}>Responsable</Text>
              <TextInput
                style={styles.input}
                placeholder="Nom du responsable"
                placeholderTextColor={COLORS.secondary}
                value={form.responsable}
                onChangeText={(value) =>
                  setForm((previous) => ({ ...previous, responsable: value }))
                }
              />

              <Text style={styles.label}>Téléphone</Text>
              <TextInput
                style={styles.input}
                placeholder="Numéro de téléphone"
                placeholderTextColor={COLORS.secondary}
                keyboardType="phone-pad"
                value={form.telephone}
                onChangeText={(value) =>
                  setForm((previous) => ({ ...previous, telephone: value }))
                }
              />

              <TouchableOpacity
                style={[styles.saveButton, saving && styles.disabledButton]}
                onPress={handleSave}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator color={COLORS.white} />
                ) : (
                  <Text style={styles.saveButtonText}>
                    {editingFarm
                      ? "Enregistrer les modifications"
                      : "Créer l’exploitation"}
                  </Text>
                )}
              </TouchableOpacity>
            </ScrollView>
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
    backgroundColor: COLORS.background,
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: COLORS.background,
  },
  loadingText: {
    marginTop: 12,
    color: COLORS.secondary,
  },

  /* Bandeau */
  hero: {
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
  heroTop: { flexDirection: "row", alignItems: "center" },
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
  heroFloatWheat: {
    position: "absolute",
    fontSize: 20,
    right: -2,
    top: 0,
  },
  addButton: {
    backgroundColor: COLORS.dark,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 13,
    borderRadius: 14,
    marginTop: 18,
  },
  addButtonText: {
    color: COLORS.white,
    fontWeight: "800",
    fontSize: 12,
  },

  /* Compteur */
  counterCard: {
    backgroundColor: COLORS.dark,
    borderRadius: 24,
    padding: 18,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 18,
    overflow: "hidden",
    ...softShadow,
  },
  counterWatermark: {
    position: "absolute",
    right: 14,
    bottom: 0,
    fontSize: 74,
    opacity: 0.18,
  },
  counterIcon: {
    width: 50,
    height: 50,
    borderRadius: 16,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  counterValue: {
    fontSize: 26,
    fontWeight: "900",
    color: COLORS.white,
  },
  counterLabel: {
    fontSize: 12,
    color: "#F6D9C5",
  },

  /* Liste */
  listContent: {
    paddingBottom: 30,
    flexGrow: 1,
  },
  farmCard: {
    backgroundColor: COLORS.white,
    borderRadius: 22,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: "hidden",
    ...softShadow,
  },
  cardWatermark: {
    position: "absolute",
    right: 8,
    bottom: 40,
    fontSize: 70,
    opacity: 0.07,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  farmIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  farmEmoji: { fontSize: 25 },
  farmInfo: {
    flex: 1,
  },
  farmName: {
    fontSize: 15,
    fontWeight: "900",
    color: COLORS.text,
  },
  farmLocation: {
    fontSize: 12,
    color: COLORS.secondary,
    marginTop: 4,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  activeBadge: {
    backgroundColor: COLORS.greenLight,
  },
  inactiveBadge: {
    backgroundColor: COLORS.redLight,
  },
  statusText: {
    fontSize: 10,
    fontWeight: "800",
  },
  activeText: {
    color: COLORS.green,
  },
  inactiveText: {
    color: COLORS.red,
  },
  separator: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 14,
  },
  details: {
    gap: 10,
  },
  detailItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  detailIcon: {
    width: 28,
    height: 28,
    borderRadius: 9,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  detailText: {
    color: COLORS.secondary,
    fontSize: 12,
    flex: 1,
  },
  actions: {
    flexDirection: "row",
    marginTop: 15,
    gap: 10,
  },
  editButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 11,
  },
  editButtonText: {
    color: COLORS.primary,
    fontWeight: "800",
    fontSize: 12,
    marginLeft: 5,
  },
  deleteButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.redLight,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 11,
  },
  deleteButtonText: {
    color: COLORS.red,
    fontWeight: "800",
    fontSize: 12,
    marginLeft: 5,
  },

  empty: {
    backgroundColor: COLORS.white,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
    padding: 28,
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
  emptyTitle: {
    color: COLORS.text,
    fontWeight: "900",
    fontSize: 16,
    marginTop: 14,
  },
  emptyText: {
    color: COLORS.secondary,
    textAlign: "center",
    fontSize: 12,
    lineHeight: 19,
    marginTop: 7,
  },

  /* Modal */
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(60, 25, 8, 0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 20,
    maxHeight: "90%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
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
    fontSize: 17,
    fontWeight: "900",
    color: COLORS.text,
    flexShrink: 1,
  },
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.text,
    marginBottom: 7,
    marginTop: 12,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 14,
    color: COLORS.text,
    backgroundColor: COLORS.background,
  },
  saveButton: {
    backgroundColor: COLORS.dark,
    padding: 15,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 23,
    marginBottom: 15,
  },
  disabledButton: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: COLORS.white,
    fontWeight: "800",
    fontSize: 13,
  },
});
