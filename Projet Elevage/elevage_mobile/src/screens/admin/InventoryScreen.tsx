import React, { useCallback, useEffect, useState } from "react";

import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

import {
  getStockSummary,
  getFeedDeliveries,
  createFeedDelivery,
  getInventoryEquipment,
  createInventoryEquipment,
  StockSummary,
  FeedDelivery,
  InventoryEquipment,

  // STOCK RÉEL DU MATÉRIEL
  getEquipmentStocks,
  createEquipmentDelivery,
  updateEquipmentDistribution,
  getEquipmentStockHistory,
  FarmEquipmentStock,
  EquipmentStockMovement,
} from "../../services/inventoryService";

import { getFarms, Farm } from "../../services/farmService";

import { getBandRecords, BandRecord } from "../../services/bandRecordService";

type InventoryRole = "ADMIN" | "EMPLOYEE";

type Props = {
  role?: InventoryRole;
  farmId?: number;
};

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
  red: "#E03A2F",
  redLight: "#FCE9E5",
};

const today = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const formatNumber = (value: number | string | null | undefined) =>
  Number(value || 0).toLocaleString("fr-FR", {
    maximumFractionDigits: 2,
  });

const formatDate = (value: string) => {
  if (!value) return "Date inconnue";
  const parts = value.slice(0, 10).split("-");
  return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : value;
};

const getErrorMessage = (error: any) => {
  const message = error?.response?.data?.message;

  if (Array.isArray(message)) return message.join("\n");
  if (typeof message === "string") return message;

  return "Une erreur est survenue. Vérifie ta connexion et réessaie.";
};

export default function InventoryScreen({ role = "ADMIN", farmId }: Props) {
  const isAdmin = role === "ADMIN";

  // DONNÉES GÉNÉRALES
  const [stock, setStock] = useState<StockSummary | null>(null);
  const [deliveries, setDeliveries] = useState<FeedDelivery[]>([]);
  const [records, setRecords] = useState<BandRecord[]>([]);

  // INVENTAIRES PHYSIQUES
  const [equipmentList, setEquipmentList] = useState<InventoryEquipment[]>([]);

  // CATALOGUE DU MATÉRIEL
  const [showEquipmentForm, setShowEquipmentForm] = useState(false);
  const [equipmentDesignation, setEquipmentDesignation] = useState("");
  const [equipmentDescription, setEquipmentDescription] = useState("");
  const [equipmentUnit, setEquipmentUnit] = useState("unité");
  const [equipmentReference, setEquipmentReference] = useState("");
  const [equipmentActive, setEquipmentActive] = useState(true);
  const [equipmentSubmitting, setEquipmentSubmitting] = useState(false);

  // ============================================
  // STOCK RÉEL DU MATÉRIEL PAR FERME
  // ============================================

  const [equipmentStocks, setEquipmentStocks] = useState<FarmEquipmentStock[]>(
    [],
  );

  const [farms, setFarms] = useState<Farm[]>([]);

  // FERME DESTINATAIRE DE L'APPROVISIONNEMENT ALIMENTAIRE
  const [feedDeliveryFarmId, setFeedDeliveryFarmId] = useState<number | null>(
    null,
  );

  // APPROVISIONNEMENT MATÉRIEL
  const [showEquipmentDeliveryForm, setShowEquipmentDeliveryForm] =
    useState(false);

  const [deliveryEquipmentId, setDeliveryEquipmentId] = useState<number | null>(
    null,
  );

  const [deliveryFarmId, setDeliveryFarmId] = useState<number | null>(null);

  const [deliveryQuantity, setDeliveryQuantity] = useState("");
  const [deliveryObservations, setDeliveryObservations] = useState("");
  const [equipmentDeliverySubmitting, setEquipmentDeliverySubmitting] =
    useState(false);

  // RÉPARTITION DU MATÉRIEL
  const [distributionStockId, setDistributionStockId] = useState<number | null>(
    null,
  );

  const [distributionGood, setDistributionGood] = useState("");
  const [distributionDamaged, setDistributionDamaged] = useState("");
  const [distributionOutOfService, setDistributionOutOfService] = useState("");

  const [distributionObservations, setDistributionObservations] = useState("");

  const [distributionSubmitting, setDistributionSubmitting] = useState(false);

  // HISTORIQUE DU MATÉRIEL
  const [selectedHistoryStockId, setSelectedHistoryStockId] = useState<
    number | null
  >(null);

  const [equipmentMovements, setEquipmentMovements] = useState<
    EquipmentStockMovement[]
  >([]);

  const [equipmentHistoryLoading, setEquipmentHistoryLoading] = useState(false);

  // CHARGEMENT
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // APPROVISIONNEMENT : ADMIN UNIQUEMENT
  const [codeAliment, setCodeAliment] = useState("");
  const [dateReception, setDateReception] = useState(today());
  const [quantiteTonnes, setQuantiteTonnes] = useState("");
  const [fournisseur, setFournisseur] = useState("");
  const [observations, setObservations] = useState("");

  const loadData = useCallback(async () => {
    try {
      // Vérifier que l'administrateur possède une ferme sélectionnée.
      if (isAdmin && (!farmId || !Number.isInteger(farmId))) {
        setEquipmentList([]);
        setEquipmentStocks([]);
        setStock(null);
        setDeliveries([]);
        setRecords([]);
        setFarms([]);

        Alert.alert(
          "Exploitation introuvable",
          "Un identifiant de ferme valide est obligatoire. Retourne à la sélection de l'exploitation.",
        );

        return;
      }

      // Catalogue commun et stock matériel de la ferme sélectionnée.
      const [equipmentData, equipmentStockData] = await Promise.all([
        getInventoryEquipment(),
        getEquipmentStocks(isAdmin ? farmId : undefined),
      ]);

      setEquipmentList(equipmentData);
      setEquipmentStocks(equipmentStockData);

      // Données réservées à l'administrateur.
      if (isAdmin) {
        const [stockData, deliveryData, recordData, farmsData] =
          await Promise.all([
            getStockSummary(farmId),
            getFeedDeliveries(farmId),
            getBandRecords(farmId),
            getFarms(),
          ]);

        setStock(stockData);
        setDeliveries(deliveryData);
        setRecords(recordData);

        // Ne conserver que l'exploitation sélectionnée.
        setFarms(farmsData.filter((farm) => farm.id === farmId));
      } else {
        setStock(null);
        setDeliveries([]);
        setRecords([]);
        setFarms([]);
      }
    } catch (error) {
      console.error("Erreur chargement inventaire :", error);

      Alert.alert("Erreur de chargement", getErrorMessage(error));
    }
  }, [isAdmin, farmId]);

  useEffect(() => {
    const initialize = async () => {
      setLoading(true);
      await loadData();
      setLoading(false);
    };

    initialize();
  }, [loadData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  // CONVERSION TONNES -> SACS
  const tonnes = Number(quantiteTonnes.replace(",", "."));

  const sacsEstimes =
    quantiteTonnes.trim() !== "" && Number.isFinite(tonnes) && tonnes > 0
      ? tonnes * 20
      : 0;

  // HISTORIQUE DES MOUVEMENTS : ADMIN UNIQUEMENT
  type StockMovement = {
    id: string;
    type: "ENTREE" | "SORTIE";
    code_aliment: string;
    date: string;
    nombre_sacs: number;
    origine: string;
  };

  const movements: StockMovement[] = [
    ...deliveries.map((delivery) => ({
      id: `entree-${delivery.id}`,
      type: "ENTREE" as const,
      code_aliment: delivery.code_aliment,
      date: delivery.date_reception,
      nombre_sacs: Number(delivery.nombre_sacs) || 0,
      origine: delivery.fournisseur || "Approvisionnement",
    })),

    ...records
      .filter((record) => Number(record.nombre_sacs) > 0)
      .map((record) => ({
        id: `sortie-${record.id}`,
        type: "SORTIE" as const,
        code_aliment: record.code_aliment?.trim() || "Aliment non précisé",
        date: record.date_releve,
        nombre_sacs: Number(record.nombre_sacs) || 0,
        origine: record.band?.nom || "Consommation journalière",
      })),
  ].sort((a, b) => b.date.localeCompare(a.date));

  // VALIDATION DES QUANTITÉS
  const validateQuantity = (value: string): number | null => {
    const normalized = value.trim().replace(",", ".");

    if (normalized === "" || !/^\d+(\.\d{1,2})?$/.test(normalized)) {
      return null;
    }

    const quantity = Number(normalized);

    return Number.isFinite(quantity) && quantity >= 0 ? quantity : null;
  };

  // ============================================
  // APPROVISIONNEMENT DU STOCK MATÉRIEL
  // ============================================

  const handleCreateEquipmentDelivery = async () => {
    if (!deliveryEquipmentId) {
      Alert.alert("Information manquante", "Sélectionne un matériel.");
      return;
    }

    // L'administrateur doit choisir une ferme.
    // L'employé laisse le backend déterminer sa ferme.
    if (isAdmin && !deliveryFarmId) {
      Alert.alert("Information manquante", "Sélectionne une ferme.");
      return;
    }

    const quantity = validateQuantity(deliveryQuantity);

    if (quantity === null || quantity <= 0) {
      Alert.alert(
        "Quantité invalide",
        "Saisis une quantité supérieure à zéro avec deux décimales maximum.",
      );
      return;
    }

    try {
      setEquipmentDeliverySubmitting(true);

      await createEquipmentDelivery({
        equipmentId: deliveryEquipmentId,
        ...(isAdmin && deliveryFarmId ? { farmId: deliveryFarmId } : {}),
        quantite: quantity,
        observations: deliveryObservations.trim() || undefined,
      });

      setDeliveryEquipmentId(null);
      setDeliveryFarmId(null);
      setDeliveryQuantity("");
      setDeliveryObservations("");
      setShowEquipmentDeliveryForm(false);

      await loadData();

      Alert.alert(
        "Approvisionnement enregistré",
        "Le stock matériel a été actualisé avec succès.",
      );
    } catch (error) {
      Alert.alert("Échec de l'approvisionnement", getErrorMessage(error));
    } finally {
      setEquipmentDeliverySubmitting(false);
    }
  };

  // ============================================
  // RÉPARTITION DU STOCK MATÉRIEL
  // ============================================

  const handleUpdateEquipmentDistribution = async () => {
    if (!distributionStockId) {
      Alert.alert("Erreur", "Aucun stock matériel sélectionné.");
      return;
    }

    const selectedStock = equipmentStocks.find(
      (item) => item.id === distributionStockId,
    );

    if (!selectedStock) {
      Alert.alert("Erreur", "Ce stock matériel est introuvable.");
      return;
    }

    const good = validateQuantity(distributionGood);
    const damaged = validateQuantity(distributionDamaged);
    const outOfService = validateQuantity(distributionOutOfService);

    if (good === null || damaged === null || outOfService === null) {
      Alert.alert(
        "Quantités invalides",
        "Saisis des quantités positives ou nulles, avec deux décimales maximum, dans les trois champs.",
      );
      return;
    }

    // Comparaison en centièmes pour éviter les erreurs décimales.
    const toCents = (value: number) => Math.round(value * 100);

    const totalDistributed =
      toCents(good) + toCents(damaged) + toCents(outOfService);

    const totalStock = toCents(Number(selectedStock.quantite_totale));

    if (totalDistributed !== totalStock) {
      Alert.alert(
        "Répartition incorrecte",
        `La somme des quantités doit être égale au stock total (${formatNumber(selectedStock.quantite_totale)} ${selectedStock.equipment.unite}).`,
      );
      return;
    }

    try {
      setDistributionSubmitting(true);

      await updateEquipmentDistribution(distributionStockId, {
        bon_etat: good,
        endommage: damaged,
        hors_service: outOfService,
        observations: distributionObservations.trim() || undefined,
      });

      setDistributionStockId(null);
      setDistributionGood("");
      setDistributionDamaged("");
      setDistributionOutOfService("");
      setDistributionObservations("");

      await loadData();

      Alert.alert(
        "Répartition enregistrée",
        "Les quantités par état ont été mises à jour.",
      );
    } catch (error) {
      Alert.alert("Échec de la répartition", getErrorMessage(error));
    } finally {
      setDistributionSubmitting(false);
    }
  };

  // ============================================
  // HISTORIQUE DES MOUVEMENTS DU MATÉRIEL
  // ============================================

  const handleLoadEquipmentHistory = async (stockId: number) => {
    try {
      setEquipmentHistoryLoading(true);
      setSelectedHistoryStockId(stockId);
      setEquipmentMovements([]);

      const history = await getEquipmentStockHistory(stockId);

      setEquipmentMovements(history);
    } catch (error) {
      setSelectedHistoryStockId(null);

      Alert.alert("Erreur", getErrorMessage(error));
    } finally {
      setEquipmentHistoryLoading(false);
    }
  };

  // ENREGISTRER UN MATÉRIEL DANS LE CATALOGUE COMMUN
  const handleCreateEquipment = async () => {
    const designation = equipmentDesignation.trim();
    const description = equipmentDescription.trim();
    const unite = equipmentUnit.trim() || "unité";
    const reference = validateQuantity(equipmentReference);

    if (!designation) {
      Alert.alert(
        "Information manquante",
        "Saisis la désignation du matériel.",
      );
      return;
    }

    if (reference === null) {
      Alert.alert(
        "Quantité invalide",
        "Saisis une quantité de référence valide.",
      );
      return;
    }

    try {
      setEquipmentSubmitting(true);

      await createInventoryEquipment({
        designation,
        description: description || undefined,
        unite,
        quantite_reference: reference,
        actif: equipmentActive,
      });

      setEquipmentDesignation("");
      setEquipmentDescription("");
      setEquipmentUnit("unité");
      setEquipmentReference("");
      setEquipmentActive(true);
      setShowEquipmentForm(false);

      await loadData();

      Alert.alert(
        "Matériel enregistré",
        `${designation} a été ajouté au catalogue commun.`,
      );
    } catch (error) {
      Alert.alert("Échec de l'enregistrement", getErrorMessage(error));
    } finally {
      setEquipmentSubmitting(false);
    }
  };

  // ENREGISTRER UN APPROVISIONNEMENT : ADMIN ET EMPLOYEE
  const handleSubmit = async () => {
    const normalizedCode = codeAliment.trim();
    const normalizedQuantity = quantiteTonnes.trim().replace(",", ".");

    if (!normalizedCode) {
      Alert.alert("Information manquante", "Saisis le code de l'aliment.");
      return;
    }

    if (!dateReception.trim()) {
      Alert.alert("Information manquante", "Saisis la date de réception.");
      return;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateReception)) {
      Alert.alert("Date invalide", "Utilise le format AAAA-MM-JJ.");
      return;
    }

    if (!/^\d+(\.\d{1,3})?$/.test(normalizedQuantity)) {
      Alert.alert(
        "Quantité invalide",
        "Saisis une quantité positive avec trois décimales maximum.",
      );
      return;
    }

    const quantity = Number(normalizedQuantity);

    if (!Number.isFinite(quantity) || quantity <= 0) {
      Alert.alert(
        "Quantité invalide",
        "La quantité doit être supérieure à zéro.",
      );
      return;
    }

    // L'administrateur doit sélectionner une ferme.
    // L'employé laisse le backend déterminer sa ferme.
    if (isAdmin && !feedDeliveryFarmId) {
      Alert.alert("Information manquante", "Sélectionne une ferme.");
      return;
    }

    try {
      setSubmitting(true);

      await createFeedDelivery({
        code_aliment: normalizedCode,
        date_reception: dateReception,
        quantite_tonnes: quantity,
        ...(isAdmin && feedDeliveryFarmId
          ? { farmId: feedDeliveryFarmId }
          : {}),
        fournisseur: fournisseur.trim() || undefined,
        observations: observations.trim() || undefined,
      });

      // Réinitialisation du formulaire
      setCodeAliment("");
      setQuantiteTonnes("");
      setFournisseur("");
      setObservations("");
      setDateReception(today());
      setFeedDeliveryFarmId(null);

      await loadData();

      Alert.alert(
        "Approvisionnement enregistré",
        `${formatNumber(quantity * 20)} sacs ont été ajoutés au stock.`,
      );
    } catch (error) {
      Alert.alert("Échec de l'enregistrement", getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  // CHAMP DE SAISIE RÉUTILISABLE
  const renderField = (
    label: string,
    value: string,
    onChangeText: (value: string) => void,
    placeholder: string,
    options?: {
      keyboardType?: "default" | "decimal-pad";
      multiline?: boolean;
    },
  ) => (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={[styles.input, options?.multiline && styles.multilineInput]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={COLORS.secondary}
        keyboardType={options?.keyboardType || "default"}
        multiline={options?.multiline}
        textAlignVertical={options?.multiline ? "top" : "center"}
      />
    </View>
  );

  // EN-TÊTE DE SECTION ILLUSTRÉ
  const renderSectionHeader = (
    emoji: string,
    title: string,
    subtitle: string,
    count?: number,
  ) => (
    <View style={styles.sectionHeader}>
      <View style={styles.sectionIcon}>
        <Text style={styles.sectionEmoji}>{emoji}</Text>
      </View>

      <View style={{ flex: 1 }}>
        <Text style={styles.sectionTitleInline}>{title}</Text>
        <Text style={styles.inventorySubtitle}>{subtitle}</Text>
      </View>

      {count !== undefined && (
        <View style={styles.inventoryCount}>
          <Text style={styles.inventoryCountText}>{count}</Text>
        </View>
      )}
    </View>
  );

  // LIGNE DE CHOIX (RADIO)
  const renderChoice = (
    label: string,
    selected: boolean,
    onPress: () => void,
    key: number,
  ) => (
    <TouchableOpacity
      key={key}
      style={[
        styles.equipmentOption,
        selected && {
          borderColor: COLORS.primary,
          backgroundColor: COLORS.primaryLight,
        },
      ]}
      onPress={onPress}
    >
      <View style={styles.rowBetween}>
        <Text style={styles.equipmentOptionText}>{label}</Text>

        <Ionicons
          name={selected ? "radio-button-on" : "radio-button-off"}
          size={21}
          color={COLORS.primary}
        />
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Chargement des inventaires...</Text>
      </View>
    );
  }

  return (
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
      {/* EN-TÊTE ILLUSTRÉ */}
      <View style={styles.hero}>
        <View style={styles.heroCircleLarge} />
        <View style={styles.heroCircleSmall} />

        <View style={styles.heroTextBlock}>
          <Text style={styles.title}>Inventaires</Text>
          <Text style={styles.subtitle}>
            {isAdmin
              ? "Gestion des inventaires et du stock"
              : "Inventaires de tes bandes assignées"}
          </Text>

          <TouchableOpacity
            style={styles.refreshButton}
            onPress={onRefresh}
            disabled={refreshing}
            activeOpacity={0.85}
          >
            <Ionicons name="refresh-outline" size={17} color={COLORS.primary} />
            <Text style={styles.refreshText}>Actualiser</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.heroIllustration}>
          <View style={styles.heroBigCircle}>
            <Text style={styles.heroBigEmoji}>📦</Text>
          </View>
          <Text style={styles.heroFloatTool}>🔧</Text>
          <Text style={styles.heroFloatChicken}>🐔</Text>
        </View>
      </View>

      {/* CATALOGUE COMMUN DU MATÉRIEL */}
      {renderSectionHeader(
        "🔧",
        "Catalogue du matériel",
        "Matériels disponibles pour les inventaires",
        equipmentList.length,
      )}

      <TouchableOpacity
        style={styles.newInventoryButton}
        onPress={() => setShowEquipmentForm((previous) => !previous)}
        activeOpacity={0.85}
      >
        <Ionicons name="add-circle-outline" size={20} color={COLORS.white} />
        <Text style={styles.newInventoryButtonText}>
          {showEquipmentForm ? "Fermer le formulaire" : "Ajouter un matériel"}
        </Text>
      </TouchableOpacity>

      {/* FORMULAIRE DE CRÉATION DU MATÉRIEL */}
      {showEquipmentForm && (
        <View style={styles.formCard}>
          <Text style={styles.inventoryFormTitle}>Nouveau matériel</Text>

          {renderField(
            "Désignation *",
            equipmentDesignation,
            setEquipmentDesignation,
            "Ex : Abreuvoir automatique",
          )}

          {renderField(
            "Description",
            equipmentDescription,
            setEquipmentDescription,
            "Description du matériel (facultatif)",
            { multiline: true },
          )}

          {renderField(
            "Unité",
            equipmentUnit,
            setEquipmentUnit,
            "Ex : unité, pièce, lot",
          )}

          {renderField(
            "Quantité de référence *",
            equipmentReference,
            setEquipmentReference,
            "Ex : 25",
            { keyboardType: "decimal-pad" },
          )}

          <TouchableOpacity
            style={styles.equipmentOption}
            onPress={() => setEquipmentActive((previous) => !previous)}
          >
            <View style={styles.rowBetween}>
              <Text style={styles.equipmentOptionText}>Matériel actif</Text>

              <Ionicons
                name={equipmentActive ? "checkbox" : "square-outline"}
                size={22}
                color={equipmentActive ? COLORS.green : COLORS.secondary}
              />
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.submitButton,
              equipmentSubmitting && styles.disabledButton,
            ]}
            onPress={handleCreateEquipment}
            disabled={equipmentSubmitting}
          >
            {equipmentSubmitting ? (
              <ActivityIndicator color={COLORS.white} />
            ) : (
              <>
                <Ionicons name="save-outline" size={20} color={COLORS.white} />
                <Text style={styles.submitText}>Enregistrer le matériel</Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.cancelButton}
            onPress={() => setShowEquipmentForm(false)}
          >
            <Text style={styles.cancelButtonText}>Annuler</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* LISTE DU CATALOGUE */}
      {equipmentList.length > 0 ? (
        equipmentList.map((equipment) => (
          <View key={equipment.id} style={styles.inventoryItemCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.inventoryItemName}>
                {equipment.designation}
              </Text>

              <View
                style={[
                  styles.activePill,
                  {
                    backgroundColor: equipment.actif
                      ? COLORS.greenLight
                      : COLORS.redLight,
                  },
                ]}
              >
                <Text
                  style={{
                    color: equipment.actif ? COLORS.green : COLORS.red,
                    fontSize: 10,
                    fontWeight: "800",
                  }}
                >
                  {equipment.actif ? "ACTIF" : "INACTIF"}
                </Text>
              </View>
            </View>

            {equipment.description ? (
              <Text style={styles.inventoryItemType}>
                {equipment.description}
              </Text>
            ) : null}

            <Text style={styles.inventoryQuantityText}>
              Référence : {formatNumber(equipment.quantite_reference)}{" "}
              {equipment.unite}
            </Text>
          </View>
        ))
      ) : (
        <View style={styles.emptyCard}>
          <View style={styles.emptyIllustration}>
            <Text style={styles.emptyEmoji}>🔧</Text>
          </View>
          <Text style={styles.emptyText}>
            Aucun matériel enregistré dans le catalogue.
          </Text>
        </View>
      )}

      {/* ============================================ */}
      {/* STOCK RÉEL DU MATÉRIEL PAR FERME */}
      {/* ============================================ */}

      {renderSectionHeader(
        "📦",
        "Stock réel du matériel",
        "Suivi des équipements et de leur état par ferme",
        equipmentStocks.length,
      )}

      {/* BOUTON APPROVISIONNEMENT */}
      <TouchableOpacity
        style={styles.newInventoryButton}
        activeOpacity={0.85}
        onPress={() => {
          setShowEquipmentDeliveryForm((previous) => !previous);
          setDistributionStockId(null);
        }}
      >
        <Ionicons name="add-circle-outline" size={20} color={COLORS.white} />
        <Text style={styles.newInventoryButtonText}>
          {showEquipmentDeliveryForm
            ? "Fermer le formulaire"
            : "Nouvel approvisionnement matériel"}
        </Text>
      </TouchableOpacity>

      {/* FORMULAIRE APPROVISIONNEMENT */}
      {showEquipmentDeliveryForm && (
        <View style={styles.formCard}>
          <Text style={styles.inventoryFormTitle}>
            Nouvel approvisionnement en matériel
          </Text>

          <Text style={styles.label}>Matériel *</Text>

          {equipmentList
            .filter((equipment) => equipment.actif)
            .map((equipment) =>
              renderChoice(
                equipment.designation,
                deliveryEquipmentId === equipment.id,
                () => setDeliveryEquipmentId(equipment.id),
                equipment.id,
              ),
            )}

          {/* CHOIX DE LA FERME : ADMIN UNIQUEMENT */}
          {isAdmin && (
            <>
              <Text style={[styles.label, { marginTop: 12 }]}>
                Ferme destinataire *
              </Text>

              {farms.map((farm) =>
                renderChoice(
                  farm.nom,
                  deliveryFarmId === farm.id,
                  () => setDeliveryFarmId(farm.id),
                  farm.id,
                ),
              )}
            </>
          )}

          {!isAdmin && (
            <Text style={styles.inventorySubtitle}>
              La ferme sera automatiquement déterminée selon ton affectation.
            </Text>
          )}

          {renderField(
            "Quantité reçue *",
            deliveryQuantity,
            setDeliveryQuantity,
            "Ex : 50",
            { keyboardType: "decimal-pad" },
          )}

          {renderField(
            "Observations",
            deliveryObservations,
            setDeliveryObservations,
            "Fournisseur, remarques...",
            { multiline: true },
          )}

          <TouchableOpacity
            style={[
              styles.submitButton,
              equipmentDeliverySubmitting && styles.disabledButton,
            ]}
            onPress={handleCreateEquipmentDelivery}
            disabled={equipmentDeliverySubmitting}
          >
            {equipmentDeliverySubmitting ? (
              <ActivityIndicator color={COLORS.white} />
            ) : (
              <>
                <Ionicons name="save-outline" size={20} color={COLORS.white} />
                <Text style={styles.submitText}>
                  Enregistrer l'approvisionnement
                </Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.cancelButton}
            onPress={() => setShowEquipmentDeliveryForm(false)}
          >
            <Text style={styles.cancelButtonText}>Annuler</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* LISTE DES STOCKS MATÉRIELS */}
      {equipmentStocks.length > 0 ? (
        equipmentStocks.map((item) => (
          <View key={item.id} style={styles.inventoryItemCard}>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1 }}>
                <Text style={styles.inventoryItemName}>
                  {item.equipment.designation}
                </Text>

                <Text style={styles.inventorySubtitle}>
                  🏡 Ferme : {item.farm.nom}
                </Text>
              </View>

              <View style={styles.totalPill}>
                <Text style={styles.totalPillText}>
                  {formatNumber(item.quantite_totale)} {item.equipment.unite}
                </Text>
              </View>
            </View>

            <View style={{ marginTop: 14, gap: 9 }}>
              <View style={styles.rowBetween}>
                <Text style={{ color: COLORS.green, fontWeight: "700" }}>
                  Bon état
                </Text>
                <Text style={{ color: COLORS.text, fontWeight: "700" }}>
                  {formatNumber(item.bon_etat)}
                </Text>
              </View>

              <View style={styles.progressBackground}>
                <View
                  style={{
                    height: 8,
                    width: `${
                      Number(item.quantite_totale) > 0
                        ? (Number(item.bon_etat) /
                            Number(item.quantite_totale)) *
                          100
                        : 0
                    }%`,
                    backgroundColor: COLORS.green,
                    borderRadius: 10,
                  }}
                />
              </View>

              <View style={styles.rowBetween}>
                <Text style={{ color: COLORS.orange, fontWeight: "700" }}>
                  Endommagé
                </Text>
                <Text style={{ color: COLORS.text, fontWeight: "700" }}>
                  {formatNumber(item.endommage)}
                </Text>
              </View>

              <View style={styles.rowBetween}>
                <Text style={{ color: COLORS.red, fontWeight: "700" }}>
                  Hors service
                </Text>
                <Text style={{ color: COLORS.text, fontWeight: "700" }}>
                  {formatNumber(item.hors_service)}
                </Text>
              </View>
            </View>

            <View style={styles.stockActions}>
              <TouchableOpacity
                style={styles.equipmentOption}
                onPress={() => {
                  setDistributionStockId(
                    distributionStockId === item.id ? null : item.id,
                  );

                  setDistributionGood(String(item.bon_etat));
                  setDistributionDamaged(String(item.endommage));
                  setDistributionOutOfService(String(item.hors_service));
                  setDistributionObservations("");
                  setShowEquipmentDeliveryForm(false);
                }}
              >
                <View style={styles.rowBetween}>
                  <Text style={styles.equipmentOptionText}>
                    Répartir les quantités
                  </Text>

                  <Ionicons
                    name="options-outline"
                    size={20}
                    color={COLORS.primary}
                  />
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.equipmentOption}
                onPress={() => handleLoadEquipmentHistory(item.id)}
              >
                <View style={styles.rowBetween}>
                  <Text style={styles.equipmentOptionText}>
                    Historique des mouvements
                  </Text>

                  <Ionicons
                    name="time-outline"
                    size={20}
                    color={COLORS.primary}
                  />
                </View>
              </TouchableOpacity>
            </View>

            {/* FORMULAIRE DE RÉPARTITION */}
            {distributionStockId === item.id && (
              <View style={styles.subPanel}>
                <Text style={styles.inventoryFormTitle}>
                  Répartition du matériel
                </Text>

                <Text style={styles.inventorySubtitle}>
                  Stock total : {formatNumber(item.quantite_totale)}{" "}
                  {item.equipment.unite}
                </Text>

                {renderField(
                  "Quantité en bon état",
                  distributionGood,
                  setDistributionGood,
                  "0",
                  { keyboardType: "decimal-pad" },
                )}

                {renderField(
                  "Quantité endommagée",
                  distributionDamaged,
                  setDistributionDamaged,
                  "0",
                  { keyboardType: "decimal-pad" },
                )}

                {renderField(
                  "Quantité hors service",
                  distributionOutOfService,
                  setDistributionOutOfService,
                  "0",
                  { keyboardType: "decimal-pad" },
                )}

                {renderField(
                  "Observations",
                  distributionObservations,
                  setDistributionObservations,
                  "Remarques facultatives...",
                  { multiline: true },
                )}

                <TouchableOpacity
                  style={[
                    styles.submitButton,
                    distributionSubmitting && styles.disabledButton,
                  ]}
                  onPress={handleUpdateEquipmentDistribution}
                  disabled={distributionSubmitting}
                >
                  {distributionSubmitting ? (
                    <ActivityIndicator color={COLORS.white} />
                  ) : (
                    <>
                      <Ionicons
                        name="checkmark-circle-outline"
                        size={20}
                        color={COLORS.white}
                      />
                      <Text style={styles.submitText}>
                        Enregistrer la répartition
                      </Text>
                    </>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={() => setDistributionStockId(null)}
                >
                  <Text style={styles.cancelButtonText}>Annuler</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* HISTORIQUE DU STOCK SÉLECTIONNÉ */}
            {selectedHistoryStockId === item.id && (
              <View style={styles.subPanel}>
                <View style={styles.rowBetween}>
                  <Text style={styles.inventoryFormTitle}>
                    Historique des mouvements
                  </Text>

                  <TouchableOpacity
                    onPress={() => {
                      setSelectedHistoryStockId(null);
                      setEquipmentMovements([]);
                    }}
                  >
                    <Ionicons
                      name="close-circle-outline"
                      size={23}
                      color={COLORS.secondary}
                    />
                  </TouchableOpacity>
                </View>

                {equipmentHistoryLoading ? (
                  <ActivityIndicator color={COLORS.primary} />
                ) : equipmentMovements.length > 0 ? (
                  equipmentMovements.map((movement) => (
                    <View key={movement.id} style={styles.movementCard}>
                      <Text
                        style={{
                          color:
                            movement.type === "APPROVISIONNEMENT"
                              ? COLORS.green
                              : COLORS.primary,
                          fontWeight: "800",
                        }}
                      >
                        {movement.type === "APPROVISIONNEMENT"
                          ? "APPROVISIONNEMENT"
                          : "RÉPARTITION"}
                      </Text>

                      <Text style={styles.inventorySubtitle}>
                        Date : {formatDate(movement.cree_le)}
                      </Text>

                      <Text style={styles.inventoryQuantityText}>
                        Stock : {formatNumber(movement.quantite_totale_avant)}
                        {" → "}
                        {formatNumber(movement.quantite_totale_apres)}
                      </Text>

                      <Text style={styles.inventoryQuantityText}>
                        Bon état : {formatNumber(movement.bon_etat_apres)}
                        {" | "}
                        Endommagé : {formatNumber(movement.endommage_apres)}
                        {" | "}
                        Hors service :{" "}
                        {formatNumber(movement.hors_service_apres)}
                      </Text>

                      {movement.createdBy?.nom ? (
                        <Text style={styles.inventorySubtitle}>
                          Enregistré par : {movement.createdBy.nom}
                        </Text>
                      ) : null}

                      {movement.observations ? (
                        <Text style={styles.inventorySubtitle}>
                          {movement.observations}
                        </Text>
                      ) : null}
                    </View>
                  ))
                ) : (
                  <Text style={styles.emptyText}>
                    Aucun mouvement enregistré pour ce stock.
                  </Text>
                )}
              </View>
            )}
          </View>
        ))
      ) : (
        <View style={styles.emptyCard}>
          <View style={styles.emptyIllustration}>
            <Text style={styles.emptyEmoji}>📦</Text>
          </View>
          <Text style={styles.emptyText}>
            Aucun stock matériel disponible pour cette ferme.
          </Text>
        </View>
      )}

      {/* APPROVISIONNEMENT EN ALIMENT : ADMIN ET EMPLOYEE */}

      <View>
        {renderSectionHeader(
          "🌾",
          "Nouvel approvisionnement",
          "Réception d'aliment (en tonnes)",
        )}

        <View style={styles.formCard}>
          {/* CHOIX DE LA FERME : ADMIN UNIQUEMENT */}
          {isAdmin && (
            <>
              <Text style={[styles.label, { marginTop: 12 }]}>
                Ferme destinataire *
              </Text>

              {farms.map((farm) =>
                renderChoice(
                  farm.nom,
                  feedDeliveryFarmId === farm.id,
                  () => setFeedDeliveryFarmId(farm.id),
                  farm.id,
                ),
              )}
            </>
          )}

          {!isAdmin && (
            <Text style={styles.inventorySubtitle}>
              La ferme sera automatiquement déterminée selon ton affectation.
            </Text>
          )}

          {renderField(
            "Code de l'aliment *",
            codeAliment,
            setCodeAliment,
            "Exemple : DEMARRAGE",
          )}

          {renderField(
            "Date de réception *",
            dateReception,
            setDateReception,
            "AAAA-MM-JJ",
          )}

          {renderField(
            "Quantité reçue (tonnes) *",
            quantiteTonnes,
            setQuantiteTonnes,
            "Exemple : 2.5",
            { keyboardType: "decimal-pad" },
          )}

          <View style={styles.conversionBox}>
            <View style={styles.conversionIcon}>
              <Ionicons
                name="calculator-outline"
                size={20}
                color={COLORS.green}
              />
            </View>

            <View style={{ flex: 1 }}>
              <Text
                style={{ fontSize: 14, fontWeight: "700", color: COLORS.green }}
              >
                Total sacs :{" "}
                {formatNumber(
                  (Number(quantiteTonnes.replace(",", ".")) || 0) * 20,
                )}{" "}
                sacs
              </Text>
            </View>
          </View>

          {renderField(
            "Fournisseur",
            fournisseur,
            setFournisseur,
            "Nom du fournisseur",
          )}

          {renderField(
            "Observations",
            observations,
            setObservations,
            "Remarques éventuelles...",
            { multiline: true },
          )}

          <TouchableOpacity
            style={[styles.submitButton, submitting && { opacity: 0.6 }]}
            onPress={handleSubmit}
            disabled={submitting}
          >
            <Text style={styles.submitButtonText}>
              {submitting
                ? "Enregistrement..."
                : "Enregistrer l'approvisionnement"}
            </Text>
          </TouchableOpacity>
        </View>

        {/* CONTENEUR DE L'HISTORIQUE */}
        <View>
          {/* HISTORIQUE DES MOUVEMENTS : ADMIN UNIQUEMENT */}
          {isAdmin && (
            <>
              {renderSectionHeader(
                "📋",
                "Historique des mouvements",
                "Entrées et sorties d'aliment",
              )}

              <View style={styles.movementLegend}>
                <Text style={styles.legendEntry}>+ Entrées</Text>
                <Text style={styles.legendExit}>− Sorties</Text>
              </View>

              {movements.length > 0 ? (
                movements.map((movement) => {
                  const isEntry = movement.type === "ENTREE";

                  return (
                    <View key={movement.id} style={styles.historyCard}>
                      <View
                        style={[
                          styles.historyIcon,
                          {
                            backgroundColor: isEntry
                              ? COLORS.greenLight
                              : COLORS.redLight,
                          },
                        ]}
                      >
                        <Ionicons
                          name={
                            isEntry ? "arrow-down-outline" : "arrow-up-outline"
                          }
                          size={22}
                          color={isEntry ? COLORS.green : COLORS.red}
                        />
                      </View>

                      <View style={styles.historyInfo}>
                        <Text style={styles.historyName}>
                          {movement.code_aliment}
                        </Text>

                        <Text style={styles.historyDate}>
                          {formatDate(movement.date)}
                        </Text>

                        <Text style={styles.historySupplier}>
                          {isEntry ? "Approvisionnement" : "Consommation"} ·{" "}
                          {movement.origine}
                        </Text>
                      </View>

                      <View style={styles.historyQuantity}>
                        <Text
                          style={[
                            styles.historyNumber,
                            {
                              color: isEntry ? COLORS.green : COLORS.red,
                            },
                          ]}
                        >
                          {isEntry ? "+" : "-"}
                          {formatNumber(movement.nombre_sacs)}
                        </Text>

                        <Text style={styles.historyUnit}>sacs</Text>
                      </View>
                    </View>
                  );
                })
              ) : (
                <View style={styles.emptyCard}>
                  <View style={styles.emptyIllustration}>
                    <Text style={styles.emptyEmoji}>📋</Text>
                  </View>
                  <Text style={styles.emptyText}>
                    Aucun mouvement de stock enregistré.
                  </Text>
                </View>
              )}
            </>
          )}
        </View>
      </View>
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
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: COLORS.background,
  },
  loadingText: {
    marginTop: 12,
    color: COLORS.secondary,
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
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
  heroTextBlock: {
    flex: 1,
    paddingRight: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: "900",
    color: COLORS.text,
  },
  subtitle: {
    color: COLORS.secondary,
    fontSize: 12,
    marginTop: 6,
    lineHeight: 18,
  },
  refreshButton: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255, 255, 255, 0.8)",
    paddingVertical: 8,
    paddingHorizontal: 13,
    borderRadius: 12,
    marginTop: 14,
  },
  refreshText: {
    color: COLORS.primary,
    fontSize: 11,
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
  heroBigEmoji: { fontSize: 38 },
  heroFloatTool: {
    position: "absolute",
    fontSize: 21,
    right: -2,
    top: 0,
  },
  heroFloatChicken: {
    position: "absolute",
    fontSize: 22,
    left: -6,
    bottom: 4,
  },

  /* Sections */
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 16,
    marginBottom: 14,
  },
  sectionIcon: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  sectionEmoji: { fontSize: 22 },
  sectionTitleInline: {
    fontSize: 17,
    fontWeight: "900",
    color: COLORS.text,
  },
  inventorySubtitle: {
    color: COLORS.secondary,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 3,
    marginBottom: 4,
  },
  inventoryCount: {
    backgroundColor: COLORS.primaryLight,
    minWidth: 34,
    height: 34,
    borderRadius: 17,
    paddingHorizontal: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  inventoryCountText: {
    color: COLORS.primary,
    fontWeight: "900",
  },

  /* Boutons */
  newInventoryButton: {
    backgroundColor: COLORS.dark,
    minHeight: 50,
    borderRadius: 14,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 9,
    marginBottom: 15,
  },
  newInventoryButtonText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: "800",
  },

  /* Formulaires */
  formCard: {
    backgroundColor: COLORS.white,
    padding: 18,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 18,
    ...softShadow,
  },
  inventoryFormTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: "900",
    marginBottom: 15,
  },

  /* Cartes matériel */
  inventoryItemCard: {
    backgroundColor: COLORS.white,
    borderRadius: 22,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...softShadow,
  },
  inventoryItemName: {
    color: COLORS.text,
    fontWeight: "900",
    fontSize: 14,
  },
  inventoryItemType: {
    color: COLORS.secondary,
    fontSize: 11,
    marginTop: 4,
  },
  inventoryQuantityText: {
    color: COLORS.text,
    fontSize: 12,
    lineHeight: 19,
    marginTop: 5,
    marginBottom: 3,
  },
  activePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  totalPill: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 11,
  },
  totalPillText: {
    color: COLORS.primary,
    fontWeight: "900",
    fontSize: 13,
  },
  progressBackground: {
    height: 8,
    backgroundColor: COLORS.background,
    borderRadius: 10,
    overflow: "hidden",
  },
  stockActions: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginTop: 14,
    paddingTop: 12,
    gap: 9,
  },
  subPanel: {
    marginTop: 14,
    padding: 14,
    backgroundColor: COLORS.background,
    borderRadius: 16,
  },
  movementCard: {
    padding: 13,
    marginBottom: 10,
    backgroundColor: COLORS.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  /* Choix & options */
  equipmentOption: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 13,
    padding: 13,
    marginBottom: 8,
  },
  equipmentOptionText: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: "700",
  },
  cancelButton: {
    minHeight: 44,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 8,
  },
  cancelButtonText: {
    color: COLORS.secondary,
    fontSize: 13,
    fontWeight: "700",
  },

  /* États vides */
  emptyCard: {
    backgroundColor: COLORS.white,
    borderRadius: 22,
    padding: 24,
    alignItems: "center",
    marginBottom: 15,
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
    textAlign: "center",
    marginTop: 10,
    fontSize: 13,
  },

  /* Champs */
  field: {
    marginBottom: 15,
  },
  label: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 7,
  },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    color: COLORS.text,
    fontSize: 14,
    backgroundColor: COLORS.background,
  },
  multilineInput: {
    minHeight: 85,
    paddingTop: 12,
  },
  conversionBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.greenLight,
    borderRadius: 14,
    padding: 13,
    marginBottom: 17,
    gap: 12,
  },
  conversionIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.white,
    alignItems: "center",
    justifyContent: "center",
  },
  submitButton: {
    backgroundColor: COLORS.dark,
    minHeight: 50,
    borderRadius: 14,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 9,
    marginTop: 5,
  },
  disabledButton: {
    opacity: 0.6,
  },
  submitText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: "800",
  },
  submitButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
    textAlign: "center",
  },

  /* Historique des mouvements d'aliment */
  movementLegend: {
    flexDirection: "row",
    gap: 18,
    marginBottom: 12,
  },
  legendEntry: {
    color: COLORS.green,
    fontSize: 12,
    fontWeight: "800",
  },
  legendExit: {
    color: COLORS.red,
    fontSize: 12,
    fontWeight: "800",
  },
  historyCard: {
    backgroundColor: COLORS.white,
    borderRadius: 22,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...softShadow,
  },
  historyIcon: {
    width: 44,
    height: 44,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  historyInfo: {
    flex: 1,
    marginLeft: 11,
  },
  historyName: {
    color: COLORS.text,
    fontWeight: "900",
    fontSize: 14,
  },
  historyDate: {
    color: COLORS.secondary,
    fontSize: 12,
    marginTop: 3,
  },
  historySupplier: {
    color: COLORS.secondary,
    fontSize: 11,
    marginTop: 3,
  },
  historyQuantity: {
    alignItems: "flex-end",
  },
  historyNumber: {
    fontWeight: "900",
    fontSize: 17,
  },
  historyUnit: {
    color: COLORS.secondary,
    fontSize: 11,
  },
});
