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
  blue: "#246BCE",
  blueLight: "#EDF4FF",
};

const softShadow = {
  shadowColor: "#8B3A0F",
  shadowOffset: { width: 0, height: 6 },
  shadowOpacity: 0.1,
  shadowRadius: 14,
  elevation: 3,
} as const;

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

  const handleSave = async () => {
    if (!form.nom.trim()) {
      Alert.alert(
        "Champ obligatoire",
        "Le nom de l'exploitation est obligatoire.",
      );
      return;
    }

    try {
      setSaving(true);
      const payload: CreateFarmData = {
        nom: form.nom.trim(),
        localisation: form.localisation.trim(),
        responsable: form.responsable.trim(),
        telephone: form.telephone.trim(),
      };

      if (editingFarm) {
        await updateFarm(editingFarm.id, payload);
      } else {
        await createFarm(payload);
      }

      setModalVisible(false);
      setEditingFarm(null);
      setForm(initialForm);
      await loadFarms();

      Alert.alert(
        "Succès",
        editingFarm
          ? "Exploitation modifiée avec succès."
          : "Exploitation créée avec succès.",
      );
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
      "Désactiver l'exploitation",
      `Veux-tu vraiment désactiver « ${farm.nom} » ?`,
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Désactiver",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteFarm(farm.id);
              await loadFarms();
              Alert.alert("Succès", "Exploitation désactivée.");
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

  const renderFarm = ({ item }: { item: Farm }) => {
    const active = isActive(item.status);

    return (
      <View style={styles.farmCard}>
        <View style={styles.cardHeader}>
          <View style={styles.farmIcon}>
            <Ionicons
              name="business-outline"
              size={24}
              color={COLORS.primary}
            />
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

        <View style={styles.detailItem}>
          <Ionicons name="person-outline" size={16} color={COLORS.muted} />
          <Text style={styles.detailText}>
            {item.responsable || "Responsable non renseigné"}
          </Text>
        </View>

        <View style={styles.detailItem}>
          <Ionicons name="call-outline" size={16} color={COLORS.muted} />
          <Text style={styles.detailText}>
            {item.telephone || "Téléphone non renseigné"}
          </Text>
        </View>

        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.editButton}
            onPress={() => openEditModal(item)}
            activeOpacity={0.85}
          >
            <Ionicons name="create-outline" size={17} color={COLORS.blue} />
            <Text style={styles.editButtonText}>Modifier</Text>
          </TouchableOpacity>

          {active && (
            <TouchableOpacity
              style={styles.deleteButton}
              onPress={() => confirmDelete(item)}
              activeOpacity={0.85}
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

  return (
    <View style={styles.container}>
      {/* Hero */}
      <View style={styles.hero}>
        <View style={styles.heroCircleLarge} />
        <View style={styles.heroCircleSmall} />
        <View style={styles.heroTextBlock}>
          <Text style={styles.title}>Exploitations</Text>
          <Text style={styles.subtitle}>
            Gérez les exploitations de votre élevage
          </Text>
          <TouchableOpacity
            style={styles.heroAddButton}
            onPress={openCreateModal}
            activeOpacity={0.85}
          >
            <Ionicons name="add" size={18} color={COLORS.primary} />
            <Text style={styles.heroAddText}>Ajouter</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.heroIllustration}>
          <View style={styles.heroBigCircle}>
            <Text style={styles.heroBigEmoji}>🏡</Text>
          </View>
          <Text style={styles.heroFloatTool}>🐔</Text>
          <Text style={styles.heroFloatEgg}>📍</Text>
        </View>
      </View>

      <View style={styles.counterCard}>
        <View style={styles.counterIcon}>
          <Ionicons name="business" size={26} color={COLORS.primary} />
        </View>
        <View style={{ marginLeft: 14 }}>
          <Text style={styles.counterValue}>
            {farms.filter((farm) => isActive(farm.status)).length}
          </Text>
          <Text style={styles.counterLabel}>Exploitations actives</Text>
        </View>
      </View>

      <FlatList
        data={farms}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderFarm}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadFarms();
            }}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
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
        onRequestClose={() => {
          if (!saving) setModalVisible(false);
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingFarm
                  ? "Modifier l'exploitation"
                  : "Nouvelle exploitation"}
              </Text>
              <TouchableOpacity
                onPress={() => setModalVisible(false)}
                disabled={saving}
              >
                <Ionicons name="close" size={25} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            <ScrollView keyboardShouldPersistTaps="handled">
              <Text style={styles.label}>Nom de l'exploitation *</Text>
              <TextInput
                style={styles.input}
                placeholder="Ex : Ferme de Yaoundé"
                placeholderTextColor={COLORS.muted}
                value={form.nom}
                onChangeText={(nom) =>
                  setForm((previous) => ({ ...previous, nom }))
                }
              />

              <Text style={styles.label}>Localisation</Text>
              <TextInput
                style={styles.input}
                placeholder="Ex : Yaoundé, Centre"
                placeholderTextColor={COLORS.muted}
                value={form.localisation}
                onChangeText={(localisation) =>
                  setForm((previous) => ({ ...previous, localisation }))
                }
              />

              <Text style={styles.label}>Responsable</Text>
              <TextInput
                style={styles.input}
                placeholder="Nom du responsable"
                placeholderTextColor={COLORS.muted}
                value={form.responsable}
                onChangeText={(responsable) =>
                  setForm((previous) => ({ ...previous, responsable }))
                }
              />

              <Text style={styles.label}>Téléphone</Text>
              <TextInput
                style={styles.input}
                placeholder="Numéro de téléphone"
                placeholderTextColor={COLORS.muted}
                keyboardType="phone-pad"
                value={form.telephone}
                onChangeText={(telephone) =>
                  setForm((previous) => ({ ...previous, telephone }))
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
                      : "Créer l'exploitation"}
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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    padding: 20,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: COLORS.background,
  },
  loadingText: {
    marginTop: 12,
    color: COLORS.muted,
    fontSize: 14,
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
    fontSize: 23,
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
    fontSize: 22,
    left: -6,
    bottom: 4,
  },
  heroFloatEgg: {
    position: "absolute",
    fontSize: 18,
    right: -2,
    top: 0,
  },

  counterCard: {
    backgroundColor: COLORS.white,
    borderRadius: 22,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...softShadow,
  },
  counterIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  counterValue: {
    fontSize: 24,
    fontWeight: "900",
    color: COLORS.text,
  },
  counterLabel: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 2,
  },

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
    ...softShadow,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  farmIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  farmInfo: { flex: 1 },
  farmName: {
    fontSize: 15,
    fontWeight: "900",
    color: COLORS.text,
  },
  farmLocation: {
    fontSize: 12,
    color: COLORS.muted,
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
    fontSize: 11,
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
    marginVertical: 13,
  },
  detailItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 9,
  },
  detailText: {
    color: COLORS.muted,
    fontSize: 13,
    marginLeft: 8,
  },
  actions: {
    flexDirection: "row",
    marginTop: 10,
    gap: 10,
  },
  editButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.blueLight,
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 12,
  },
  editButtonText: {
    color: COLORS.blue,
    fontWeight: "800",
    fontSize: 12,
    marginLeft: 5,
  },
  deleteButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.redLight,
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 12,
  },
  deleteButtonText: {
    color: COLORS.red,
    fontWeight: "800",
    fontSize: 12,
    marginLeft: 5,
  },

  empty: {
    flex: 1,
    minHeight: 220,
    alignItems: "center",
    justifyContent: "center",
    padding: 25,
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
    fontWeight: "900",
    fontSize: 16,
    marginTop: 14,
  },
  emptyText: {
    color: COLORS.muted,
    textAlign: "center",
    fontSize: 13,
    lineHeight: 20,
    marginTop: 8,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: "90%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "900",
    color: COLORS.text,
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
    fontSize: 14,
  },
});
