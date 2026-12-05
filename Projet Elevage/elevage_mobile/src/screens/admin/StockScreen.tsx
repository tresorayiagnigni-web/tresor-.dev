import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  Alert,
  Pressable,
  TextInput,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

import {
  getStockSummary,
  getFeedDeliveries,
  getEquipmentStocks,
  StockSummary,
  FeedDelivery,
  FarmEquipmentStock,
} from "../../services/inventoryService";

import {
  getStockOeufs,
  enregistrerSortieOeufs,
  StockOeufs,
} from "../../services/oeufsService";

import { getBandRecords, BandRecord } from "../../services/bandRecordService";

// ============================================
// COULEURS
// ============================================

const COLORS = {
  background: "#EDE3DD",
  white: "#FFFFFF",
  primary: "#F26B1D",
  primaryLight: "#FCE5D4",
  dark: "#8B3A0F",
  text: "#5A2A0F",
  secondary: "#A08675",
  border: "#E6D8CE",
  green: "#648B69",
  greenLight: "#E8F1E8",
  orange: "#F59A4B",
  red: "#E03A2F",
  redLight: "#FCE9E5",
};

// ============================================
// FONCTIONS UTILITAIRES
// ============================================

const formatNumber = (value: number | string | null | undefined) =>
  Number(value || 0).toLocaleString("fr-FR", {
    maximumFractionDigits: 2,
  });

const formatDate = (value: string | null | undefined) => {
  if (!value) return "Date inconnue";

  const parts = value.slice(0, 10).split("-");

  return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : value;
};

const getTodayDate = () => {
  const today = new Date();

  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const isValidDate = (value: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const [year, month, day] = value.split("-").map(Number);

  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
};

const getErrorMessage = (error: any) => {
  const message = error?.response?.data?.message;

  if (Array.isArray(message)) return message.join("\n");
  if (typeof message === "string") return message;

  return "Une erreur est survenue. Veuillez réessayer.";
};

// ============================================
// COMPOSANTS
// ============================================

const SectionTitle = ({ emoji, title }: { emoji: string; title: string }) => (
  <View style={styles.sectionRow}>
    <View style={styles.sectionIcon}>
      <Text style={styles.sectionEmoji}>{emoji}</Text>
    </View>

    <Text style={styles.sectionTitle}>{title}</Text>
  </View>
);

const EmptyBlock = ({ emoji, text }: { emoji: string; text: string }) => (
  <View style={styles.emptyCard}>
    <View style={styles.emptyIllustration}>
      <Text style={styles.emptyEmoji}>{emoji}</Text>
    </View>

    <Text style={styles.emptyText}>{text}</Text>
  </View>
);

// ============================================
// ÉCRAN PRINCIPAL
// ============================================

interface Props {
  farmId: number;
}

export default function StockScreen({ farmId }: Props) {
  // Stocks alimentaires
  const [stock, setStock] = useState<StockSummary | null>(null);

  // Livraisons alimentaires
  const [deliveries, setDeliveries] = useState<FeedDelivery[]>([]);

  // Historique des consommations
  const [records, setRecords] = useState<BandRecord[]>([]);

  // Stocks matériels
  const [equipmentStocks, setEquipmentStocks] = useState<FarmEquipmentStock[]>(
    [],
  );

  // Stock d'œufs
  const [eggStock, setEggStock] = useState<StockOeufs | null>(null);
  const [eggStockLoading, setEggStockLoading] = useState(false);
  const [eggRefreshKey, setEggRefreshKey] = useState(0);

  // Formulaire de sortie d'œufs
  const [sortieQuantite, setSortieQuantite] = useState("");
  const [uniteSortie, setUniteSortie] = useState<"ALVEOLES" | "CARTONS">(
    "ALVEOLES",
  );
  const [sortieDate, setSortieDate] = useState(getTodayDate());
  const [sortieMotif, setSortieMotif] = useState("");
  const [savingSortie, setSavingSortie] = useState(false);

  // Chargement général
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // ============================================
  // CHARGEMENT DES DONNÉES GÉNÉRALES
  // ============================================

  const loadData = useCallback(async () => {
    try {
      // Effacer les anciennes données avant de charger
      // celles de la nouvelle exploitation.
      setStock(null);
      setDeliveries([]);
      setRecords([]);
      setEquipmentStocks([]);
      setEggStock(null);

      const [stockData, deliveryData, recordData, equipmentStockData] =
        await Promise.all([
          getStockSummary(farmId),
          getFeedDeliveries(farmId),
          getBandRecords(farmId),
          getEquipmentStocks(farmId),
        ]);

      setStock(stockData);
      setDeliveries(deliveryData);
      setRecords(recordData);
      setEquipmentStocks(equipmentStockData);
    } catch (error) {
      Alert.alert("Erreur", getErrorMessage(error));
    }
  }, [farmId]);

  // ============================================
  // INITIALISATION
  // ============================================

  useEffect(() => {
    const initialize = async () => {
      setLoading(true);

      try {
        await loadData();
      } finally {
        setLoading(false);
      }
    };

    initialize();
  }, [loadData]);

  // ============================================
  // CHARGEMENT DU STOCK D'ŒUFS
  // ============================================

  useEffect(() => {
    let actif = true;

    const chargerStockOeufs = async () => {
      setEggStock(null);
      setEggStockLoading(true);

      try {
        const resultat = await getStockOeufs(farmId);

        if (actif) {
          setEggStock(resultat);
        }
      } catch (error: any) {
        if (actif) {
          setEggStock(null);

          if (error?.response?.status !== 404) {
            Alert.alert("Erreur", getErrorMessage(error));
          }
        }
      } finally {
        if (actif) {
          setEggStockLoading(false);
        }
      }
    };

    chargerStockOeufs();

    return () => {
      actif = false;
    };
  }, [farmId, eggRefreshKey]);

  // ============================================
  // ENREGISTRER UNE SORTIE D'ŒUFS
  // ============================================

  const handleEnregistrerSortie = async () => {
    if (!farmId || !eggStock) {
      Alert.alert("Erreur", "Aucune exploitation sélectionnée.");
      return;
    }

    const quantiteNettoyee = sortieQuantite.trim().replace(",", ".");

    if (!quantiteNettoyee) {
      Alert.alert("Quantité manquante", "Veuillez saisir une quantité.");
      return;
    }

    const quantiteSaisie = Number(quantiteNettoyee);

    if (!Number.isFinite(quantiteSaisie) || quantiteSaisie <= 0) {
      Alert.alert(
        "Quantité invalide",
        "La quantité doit être un nombre supérieur à zéro.",
      );
      return;
    }

    const nombreDecimales = quantiteNettoyee.split(".")[1]?.length ?? 0;

    if (nombreDecimales > 2) {
      Alert.alert(
        "Quantité invalide",
        "Utilisez au maximum deux chiffres après la virgule.",
      );
      return;
    }

    // Conversion de la quantité saisie en alvéoles
    // 1 carton = 12 alvéoles

    const quantiteEnAlveoles =
      uniteSortie === "CARTONS" ? quantiteSaisie * 12 : quantiteSaisie;

    const quantiteFinale = Number(quantiteEnAlveoles.toFixed(2));

    if (quantiteFinale > eggStock.stock_disponible + 0.000001) {
      Alert.alert(
        "Stock insuffisant",
        `Stock disponible : ${formatNumber(
          eggStock.stock_disponible,
        )} alvéoles.`,
      );
      return;
    }

    if (!isValidDate(sortieDate)) {
      Alert.alert(
        "Date invalide",
        "Veuillez saisir une date valide au format AAAA-MM-JJ.",
      );
      return;
    }

    if (sortieMotif.trim().length > 255) {
      Alert.alert(
        "Motif trop long",
        "Le motif ne doit pas dépasser 255 caractères.",
      );
      return;
    }

    setSavingSortie(true);

    try {
      const resultat = await enregistrerSortieOeufs({
        farmId,
        quantite_alveoles: quantiteFinale,
        date_mouvement: sortieDate,
        motif: sortieMotif.trim() || undefined,
      });

      // Mise à jour immédiate avec le résultat du backend
      setEggStock((previous) => {
        if (!previous) return previous;

        return {
          ...previous,
          stock_disponible: resultat.stock_restant.stock_disponible,
          cartons: resultat.stock_restant.cartons,
          alveoles_restantes: resultat.stock_restant.alveoles_restantes,
          sorties: previous.sorties + quantiteFinale,
        };
      });

      // Vider les champs du formulaire
      setSortieQuantite("");
      setSortieMotif("");
      setUniteSortie("ALVEOLES");
      setSortieDate(getTodayDate());

      // Recharger le stock complet depuis le backend
      try {
        const nouveauStock = await getStockOeufs(farmId);
        setEggStock(nouveauStock);
      } catch {
        // Le stock_restant renvoyé par l'enregistrement
        // reste affiché si cette seconde requête échoue.
      }

      Alert.alert(
        "Sortie enregistrée",
        `${formatNumber(
          resultat.mouvement.quantite_alveoles,
        )} alvéoles sorties avec succès.\n\nStock restant : ${formatNumber(
          resultat.stock_restant.stock_disponible,
        )} alvéoles, soit ${formatNumber(
          resultat.stock_restant.cartons,
        )} cartons et ${formatNumber(
          resultat.stock_restant.alveoles_restantes,
        )} alvéoles.`,
      );
    } catch (error: any) {
      Alert.alert("Erreur d'enregistrement", getErrorMessage(error));
    } finally {
      setSavingSortie(false);
    }
  };

  // ============================================
  // ACTUALISATION
  // ============================================

  const onRefresh = async () => {
    setRefreshing(true);

    try {
      await loadData();
      setEggRefreshKey((previous) => previous + 1);
    } finally {
      setRefreshing(false);
    }
  };

  // ============================================
  // CHARGEMENT INITIAL
  // ============================================

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={COLORS.primary} />

        <Text style={styles.loadingText}>Chargement du stock...</Text>
      </View>
    );
  }

  // ============================================
  // AFFICHAGE
  // ============================================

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
      {/* ====================================== */}
      {/* BANDEAU PRINCIPAL */}
      {/* ====================================== */}

      <View style={styles.hero}>
        <View style={styles.heroCircleLarge} />
        <View style={styles.heroCircleSmall} />

        <View style={styles.heroTextBlock}>
          <Text style={styles.title}>Gestion du stock</Text>

          <Text style={styles.subtitle}>
            Aliments, œufs et approvisionnements
          </Text>
        </View>

        <View style={styles.heroIllustration}>
          <View style={styles.heroBigCircle}>
            <Text style={styles.heroBigEmoji}>📦</Text>
          </View>

          <Text style={styles.heroFloatWheat}>🌾</Text>
          <Text style={styles.heroFloatEgg}>🥚</Text>
        </View>
      </View>

      {/* ====================================== */}
      {/* STOCK D'ŒUFS */}
      {/* ====================================== */}

      <SectionTitle emoji="🥚" title="Gestion du stock d'œufs" />

      {/* Chargement du stock d'œufs */}

      {eggStockLoading ? (
        <View style={styles.eggLoading}>
          <ActivityIndicator size="large" color={COLORS.primary} />

          <Text style={styles.muted}>Chargement du stock d'œufs...</Text>
        </View>
      ) : !farmId ? (
        <EmptyBlock emoji="🏡" text="Aucune exploitation disponible." />
      ) : !eggStock ? (
        <EmptyBlock
          emoji="🥚"
          text="Aucun stock d'œufs initialisé pour cette exploitation."
        />
      ) : (
        <View style={styles.stockCard}>
          {/* En-tête */}

          <View style={styles.stockHeader}>
            <View style={styles.stockIcon}>
              <Text style={styles.stockEmoji}>🥚</Text>
            </View>

            <View style={styles.stockInfo}>
              <Text style={styles.feedName}>{eggStock.exploitation.nom}</Text>

              <Text style={styles.muted}>
                Suivi depuis le {formatDate(eggStock.date_debut_suivi)}
              </Text>
            </View>
          </View>

          {/* Stock disponible */}

          <View style={styles.eggMainStock}>
            <Text style={styles.eggMainLabel}>Stock disponible</Text>

            <Text style={styles.eggMainNumber}>
              {formatNumber(eggStock.stock_disponible)}
            </Text>

            <Text style={styles.muted}>Alvéoles</Text>
          </View>

          {/* Conversion en cartons */}

          <View style={styles.cartonHeader}>
            <View style={styles.cartonTitleContainer}>
              <Ionicons name="cube-outline" size={21} color={COLORS.primary} />

              <Text style={styles.cartonTitle}>Équivalent en cartons</Text>
            </View>

            <Text style={styles.cartonRule}>1 carton = 12 alvéoles</Text>
          </View>

          <View style={styles.cartonResults}>
            <View style={styles.cartonResultItem}>
              <Text style={styles.cartonNumber}>
                {formatNumber(eggStock.cartons)}
              </Text>

              <Text style={styles.cartonLabel}>Cartons complets</Text>
            </View>

            <View style={styles.cartonDivider} />

            <View style={styles.cartonResultItem}>
              <Text style={styles.remainingNumber}>
                {formatNumber(eggStock.alveoles_restantes)}
              </Text>

              <Text style={styles.cartonLabel}>Alvéoles restantes</Text>
            </View>
          </View>

          {/* Détails du stock */}

          <View style={styles.stockDetails}>
            <View style={styles.eggDetailRow}>
              <Text style={styles.detail}>Stock initial</Text>

              <Text style={styles.eggDetailValue}>
                {formatNumber(eggStock.stock_initial)} alvéoles
              </Text>
            </View>

            <View style={styles.eggDetailRow}>
              <Text style={styles.detail}>Production</Text>

              <Text style={[styles.eggDetailValue, { color: COLORS.green }]}>
                + {formatNumber(eggStock.production)} alvéoles
              </Text>
            </View>

            <View style={styles.eggDetailRow}>
              <Text style={styles.detail}>Sorties</Text>

              <Text style={[styles.eggDetailValue, { color: COLORS.red }]}>
                - {formatNumber(eggStock.sorties)} alvéoles
              </Text>
            </View>

            <View style={styles.eggDetailRow}>
              <Text style={styles.detail}>Date du calcul</Text>

              <Text style={styles.eggDetailValue}>
                {formatDate(eggStock.date_calcul)}
              </Text>
            </View>
          </View>

          <View style={styles.cartonFooter}>
            <Ionicons
              name="checkmark-circle-outline"
              size={17}
              color={COLORS.green}
            />

            <Text style={styles.cartonFooterText}>
              {formatNumber(eggStock.cartons)} carton(s) complet(s)
              {" + "}
              {formatNumber(eggStock.alveoles_restantes)}
              {" alvéole(s)"}
            </Text>
          </View>

          {/* ====================================== */}
          {/* FORMULAIRE DE SORTIE D'ŒUFS */}
          {/* ====================================== */}

          <View style={styles.sortieContainer}>
            <View style={styles.sortieTitleRow}>
              <View style={styles.sortieIcon}>
                <Ionicons
                  name="arrow-up-circle-outline"
                  size={23}
                  color={COLORS.red}
                />
              </View>

              <View style={{ flex: 1 }}>
                <Text style={styles.sortieTitle}>
                  Enregistrer une sortie d'œufs
                </Text>

                <Text style={styles.muted}>
                  Vente, livraison ou autre sortie
                </Text>
              </View>
            </View>

            {/* Choix de l'unité */}

            <Text style={styles.inputLabel}>Unité de sortie *</Text>

            <View style={styles.uniteContainer}>
              <Pressable
                style={[
                  styles.uniteButton,
                  uniteSortie === "ALVEOLES" && styles.uniteButtonActive,
                ]}
                onPress={() => {
                  setUniteSortie("ALVEOLES");
                  setSortieQuantite("");
                }}
                disabled={savingSortie}
              >
                <Ionicons
                  name="grid-outline"
                  size={17}
                  color={
                    uniteSortie === "ALVEOLES" ? COLORS.dark : COLORS.secondary
                  }
                />

                <Text
                  style={[
                    styles.uniteButtonText,
                    uniteSortie === "ALVEOLES" && styles.uniteButtonTextActive,
                  ]}
                >
                  Alvéoles
                </Text>
              </Pressable>

              <Pressable
                style={[
                  styles.uniteButton,
                  uniteSortie === "CARTONS" && styles.uniteButtonActive,
                ]}
                onPress={() => {
                  setUniteSortie("CARTONS");
                  setSortieQuantite("");
                }}
                disabled={savingSortie}
              >
                <Ionicons
                  name="cube-outline"
                  size={17}
                  color={
                    uniteSortie === "CARTONS" ? COLORS.dark : COLORS.secondary
                  }
                />

                <Text
                  style={[
                    styles.uniteButtonText,
                    uniteSortie === "CARTONS" && styles.uniteButtonTextActive,
                  ]}
                >
                  Cartons
                </Text>
              </Pressable>
            </View>

            {/* Quantité */}

            <Text style={styles.inputLabel}>
              Quantité sortie en{" "}
              {uniteSortie === "CARTONS" ? "cartons" : "alvéoles"} *
            </Text>

            <TextInput
              style={styles.formInput}
              value={sortieQuantite}
              onChangeText={setSortieQuantite}
              placeholder={
                uniteSortie === "CARTONS" ? "Exemple : 2" : "Exemple : 27"
              }
              placeholderTextColor={COLORS.secondary}
              keyboardType="decimal-pad"
              editable={!savingSortie}
            />

            {/* Conversion automatique */}

            {sortieQuantite.trim() !== "" &&
              Number.isFinite(
                Number(sortieQuantite.trim().replace(",", ".")),
              ) &&
              Number(sortieQuantite.trim().replace(",", ".")) > 0 && (
                <View style={styles.conversionPreview}>
                  <Ionicons
                    name="swap-horizontal-outline"
                    size={17}
                    color={COLORS.primary}
                  />

                  <Text style={styles.conversionPreviewText}>
                    Équivalent :{" "}
                    {formatNumber(
                      Number(sortieQuantite.trim().replace(",", ".")) *
                        (uniteSortie === "CARTONS" ? 12 : 1),
                    )}{" "}
                    alvéoles
                  </Text>
                </View>
              )}

            {/* Date */}

            <Text style={styles.inputLabel}>Date de sortie *</Text>

            <TextInput
              style={styles.formInput}
              value={sortieDate}
              onChangeText={setSortieDate}
              placeholder="AAAA-MM-JJ"
              placeholderTextColor={COLORS.secondary}
              keyboardType="numbers-and-punctuation"
              maxLength={10}
              editable={!savingSortie}
            />

            <Text style={styles.inputHint}>Format attendu : 2026-12-01</Text>

            {/* Motif */}

            <Text style={styles.inputLabel}>Motif de la sortie</Text>

            <TextInput
              style={[styles.formInput, styles.motifInput]}
              value={sortieMotif}
              onChangeText={setSortieMotif}
              placeholder="Exemple : Vente d'œufs"
              placeholderTextColor={COLORS.secondary}
              multiline
              numberOfLines={3}
              maxLength={255}
              editable={!savingSortie}
            />

            {/* Bouton d'enregistrement */}

            <Pressable
              style={[
                styles.sortieButton,
                savingSortie && styles.sortieButtonDisabled,
              ]}
              onPress={handleEnregistrerSortie}
              disabled={savingSortie}
            >
              {savingSortie ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <>
                  <Ionicons
                    name="save-outline"
                    size={19}
                    color={COLORS.white}
                  />

                  <Text style={styles.sortieButtonText}>
                    Enregistrer la sortie
                  </Text>
                </>
              )}
            </Pressable>
          </View>
        </View>
      )}

      {/* ====================================== */}
      {/* STOCK ALIMENTAIRE */}
      {/* ====================================== */}

      <SectionTitle emoji="🌾" title="Stock alimentaire disponible" />

      {(stock?.stocks ?? []).length > 0 ? (
        (stock?.stocks ?? []).map((item) => (
          <View key={item.code_aliment} style={styles.stockCard}>
            <View style={styles.stockHeader}>
              <View style={styles.stockIcon}>
                <Text style={styles.stockEmoji}>🌾</Text>
              </View>

              <View style={styles.stockInfo}>
                <Text style={styles.feedName}>{item.code_aliment}</Text>

                <Text style={styles.muted}>Stock disponible</Text>
              </View>

              <View style={styles.quantityBox}>
                <Text style={styles.quantity}>
                  {formatNumber(item.stock_disponible)}
                </Text>

                <Text style={styles.muted}>sacs</Text>
              </View>
            </View>

            <View style={styles.stockDetails}>
              <Text style={styles.detail}>
                Reçu : {formatNumber(item.total_recu)} sacs
              </Text>

              <Text style={styles.detail}>
                Consommé : {formatNumber(item.total_consomme)} sacs
              </Text>
            </View>

            {item.stock_disponible <= 14 && (
              <View style={styles.warningPill}>
                <Ionicons name="warning-outline" size={15} color={COLORS.red} />

                <Text style={styles.warning}>Stock faible</Text>
              </View>
            )}
          </View>
        ))
      ) : (
        <EmptyBlock emoji="🌾" text="Aucun stock alimentaire enregistré." />
      )}

      {/* ====================================== */}
      {/* STOCK DES ÉQUIPEMENTS */}
      {/* ====================================== */}

      <SectionTitle emoji="🔧" title="Stock réel des équipements" />

      {equipmentStocks.length > 0 ? (
        equipmentStocks.map((item) => (
          <View key={item.id} style={styles.stockCard}>
            <View style={styles.stockHeader}>
              <View style={styles.stockIcon}>
                <Text style={styles.stockEmoji}>🔧</Text>
              </View>

              <View style={styles.stockInfo}>
                <Text style={styles.feedName}>
                  {item.equipment.designation}
                </Text>

                <Text style={styles.muted}>Ferme : {item.farm.nom}</Text>
              </View>

              <View style={styles.quantityBox}>
                <Text style={styles.quantity}>
                  {formatNumber(item.quantite_totale)}
                </Text>

                <Text style={styles.muted}>{item.equipment.unite}</Text>
              </View>
            </View>

            <View style={styles.stockDetails}>
              <Text style={[styles.detail, { color: COLORS.green }]}>
                Bon état : {formatNumber(item.bon_etat)} {item.equipment.unite}
              </Text>

              <Text style={[styles.detail, { color: COLORS.orange }]}>
                Endommagé : {formatNumber(item.endommage)}{" "}
                {item.equipment.unite}
              </Text>

              <Text style={[styles.detail, { color: COLORS.red }]}>
                Hors service : {formatNumber(item.hors_service)}{" "}
                {item.equipment.unite}
              </Text>
            </View>

            <Text style={styles.muted}>
              Dernière modification : {formatDate(item.modifier_le)}
            </Text>
          </View>
        ))
      ) : (
        <EmptyBlock
          emoji="🔧"
          text="Aucun stock matériel enregistré pour le moment."
        />
      )}

      {/* ====================================== */}
      {/* HISTORIQUE DES LIVRAISONS */}
      {/* ====================================== */}

      <SectionTitle emoji="🚚" title="Historique des livraisons" />

      {deliveries.length > 0 ? (
        [...deliveries]
          .sort((a, b) => b.date_reception.localeCompare(a.date_reception))
          .map((delivery) => (
            <View key={delivery.id} style={styles.deliveryCard}>
              <View style={styles.deliveryHeader}>
                <View style={styles.deliveryIcon}>
                  <Ionicons
                    name="download-outline"
                    size={23}
                    color={COLORS.green}
                  />
                </View>

                <View style={styles.deliveryInfo}>
                  <Text style={styles.feedName}>{delivery.code_aliment}</Text>

                  <Text style={styles.muted}>
                    {delivery.fournisseur || "Fournisseur non précisé"}
                  </Text>
                </View>
              </View>

              <View style={styles.dateRow}>
                <Ionicons
                  name="calendar-outline"
                  size={17}
                  color={COLORS.secondary}
                />

                <Text style={styles.dateText}>
                  Réception : {formatDate(delivery.date_reception)}
                </Text>
              </View>

              <View style={styles.deliveryQuantities}>
                <View>
                  <Text style={styles.quantity}>
                    {formatNumber(delivery.quantite_tonnes)}
                  </Text>

                  <Text style={styles.muted}>Tonnes</Text>
                </View>

                <View>
                  <Text style={styles.quantity}>
                    {formatNumber(delivery.nombre_sacs)}
                  </Text>

                  <Text style={styles.muted}>Sacs reçus</Text>
                </View>
              </View>

              {delivery.observations ? (
                <Text style={styles.observations}>{delivery.observations}</Text>
              ) : null}
            </View>
          ))
      ) : (
        <EmptyBlock emoji="🚚" text="Aucune livraison enregistrée." />
      )}

      {/* ====================================== */}
      {/* HISTORIQUE DES CONSOMMATIONS */}
      {/* ====================================== */}

      <SectionTitle emoji="📋" title="Historique des consommations" />

      {records.filter(
        (record) =>
          Number(record.nombre_sacs) > 0 ||
          Number(record.quantite_aliment_kg) > 0,
      ).length > 0 ? (
        [...records]
          .filter(
            (record) =>
              Number(record.nombre_sacs) > 0 ||
              Number(record.quantite_aliment_kg) > 0,
          )
          .sort((a, b) => b.date_releve.localeCompare(a.date_releve))
          .map((record) => (
            <View key={record.id} style={styles.deliveryCard}>
              <View style={styles.deliveryHeader}>
                <View
                  style={[
                    styles.deliveryIcon,
                    { backgroundColor: COLORS.redLight },
                  ]}
                >
                  <Ionicons
                    name="arrow-up-circle-outline"
                    size={23}
                    color={COLORS.red}
                  />
                </View>

                <View style={styles.deliveryInfo}>
                  <Text style={styles.feedName}>
                    {record.code_aliment || "Aliment non précisé"}
                  </Text>

                  <Text style={styles.muted}>
                    {record.band?.nom || "Bande non précisée"}
                  </Text>
                </View>
              </View>

              <View style={styles.dateRow}>
                <Ionicons
                  name="calendar-outline"
                  size={17}
                  color={COLORS.secondary}
                />

                <Text style={styles.dateText}>
                  Consommation : {formatDate(record.date_releve)}
                </Text>
              </View>

              <View style={styles.deliveryQuantities}>
                <View>
                  <Text style={[styles.quantity, { color: COLORS.red }]}>
                    {formatNumber(Number(record.nombre_sacs) || 0)}
                  </Text>

                  <Text style={styles.muted}>Sacs consommés</Text>
                </View>

                <View>
                  <Text style={[styles.quantity, { color: COLORS.red }]}>
                    {formatNumber(Number(record.quantite_aliment_kg) || 0)}
                  </Text>

                  <Text style={styles.muted}>Kilogrammes</Text>
                </View>
              </View>
            </View>
          ))
      ) : (
        <EmptyBlock emoji="📋" text="Aucune consommation enregistrée." />
      )}
    </ScrollView>
  );
}

// ============================================
// OMBRES
// ============================================

const softShadow = {
  shadowColor: "#8B3A0F",
  shadowOffset: { width: 0, height: 6 },
  shadowOpacity: 0.1,
  shadowRadius: 14,
  elevation: 3,
} as const;

// ============================================
// STYLES
// ============================================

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

  // Bandeau principal

  hero: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.primaryLight,
    borderRadius: 26,
    padding: 20,
    marginBottom: 12,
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

  heroBigEmoji: {
    fontSize: 38,
  },

  heroFloatWheat: {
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

  // Sections

  sectionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 12,
    marginTop: 16,
  },

  sectionIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },

  sectionEmoji: {
    fontSize: 19,
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: "900",
    color: COLORS.text,
    flex: 1,
  },

  // Cartes de stock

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
    gap: 12,
  },

  stockIcon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },

  stockEmoji: {
    fontSize: 23,
  },

  stockInfo: {
    flex: 1,
  },

  feedName: {
    fontSize: 15,
    fontWeight: "900",
    color: COLORS.text,
  },

  muted: {
    fontSize: 12,
    color: COLORS.secondary,
    marginTop: 3,
  },

  quantityBox: {
    alignItems: "flex-end",
  },

  quantity: {
    fontSize: 18,
    fontWeight: "900",
    color: COLORS.green,
  },

  stockDetails: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginTop: 13,
    paddingTop: 11,
    gap: 8,
  },

  detail: {
    color: COLORS.secondary,
    fontSize: 12,
  },

  warningPill: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.redLight,
    paddingVertical: 6,
    paddingHorizontal: 11,
    borderRadius: 20,
    marginTop: 12,
  },

  warning: {
    color: COLORS.red,
    fontWeight: "800",
    fontSize: 12,
  },

  // Sélecteur d'exploitation

  farmSelector: {
    gap: 9,
    marginTop: 13,
  },

  farmOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    padding: 12,
    borderRadius: 13,
    backgroundColor: COLORS.primaryLight,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  farmOptionActive: {
    backgroundColor: COLORS.dark,
    borderColor: COLORS.dark,
  },

  farmOptionText: {
    flex: 1,
    color: COLORS.dark,
    fontSize: 13,
    fontWeight: "700",
  },

  farmOptionTextActive: {
    color: COLORS.white,
  },

  // Stock d'œufs

  eggLoading: {
    alignItems: "center",
    padding: 25,
    gap: 10,
  },

  eggMainStock: {
    alignItems: "center",
    paddingVertical: 22,
    marginTop: 17,
    marginBottom: 15,
    backgroundColor: COLORS.greenLight,
    borderRadius: 18,
  },

  eggMainLabel: {
    fontSize: 13,
    color: COLORS.secondary,
    fontWeight: "700",
  },

  eggMainNumber: {
    fontSize: 42,
    fontWeight: "900",
    color: COLORS.green,
    marginVertical: 4,
  },

  eggDetailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
  },

  eggDetailValue: {
    fontSize: 12,
    fontWeight: "800",
    color: COLORS.text,
    textAlign: "right",
  },

  // Formulaire de sortie d'œufs

  sortieContainer: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginTop: 18,
    paddingTop: 16,
  },

  sortieTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    marginBottom: 15,
  },

  sortieIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: COLORS.redLight,
    justifyContent: "center",
    alignItems: "center",
  },

  sortieTitle: {
    fontSize: 14,
    fontWeight: "900",
    color: COLORS.text,
  },

  inputLabel: {
    fontSize: 12,
    fontWeight: "800",
    color: COLORS.text,
    marginTop: 12,
    marginBottom: 7,
  },

  formInput: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 12,
    fontSize: 14,
    color: COLORS.text,
  },

  motifInput: {
    minHeight: 75,
    textAlignVertical: "top",
  },

  inputHint: {
    fontSize: 10,
    color: COLORS.secondary,
    marginTop: 5,
  },

  uniteContainer: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 5,
  },

  uniteButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 13,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },

  uniteButtonActive: {
    backgroundColor: COLORS.primaryLight,
    borderColor: COLORS.primary,
  },

  uniteButtonText: {
    color: COLORS.secondary,
    fontSize: 13,
    fontWeight: "700",
  },

  uniteButtonTextActive: {
    color: COLORS.dark,
    fontWeight: "900",
  },

  conversionPreview: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: COLORS.primaryLight,
    borderRadius: 10,
    padding: 10,
    marginTop: 8,
  },

  conversionPreviewText: {
    color: COLORS.dark,
    fontSize: 12,
    fontWeight: "800",
  },

  sortieButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    backgroundColor: COLORS.red,
    paddingVertical: 14,
    borderRadius: 13,
    marginTop: 18,
  },

  sortieButtonDisabled: {
    opacity: 0.6,
  },

  sortieButtonText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: "900",
  },

  // Livraisons et consommations

  deliveryCard: {
    backgroundColor: COLORS.white,
    borderRadius: 22,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...softShadow,
  },

  deliveryHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  deliveryIcon: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: COLORS.greenLight,
    justifyContent: "center",
    alignItems: "center",
  },

  deliveryInfo: {
    flex: 1,
  },

  dateRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginTop: 14,
  },

  dateText: {
    color: COLORS.secondary,
    fontSize: 13,
  },

  deliveryQuantities: {
    flexDirection: "row",
    justifyContent: "space-around",
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginTop: 14,
    paddingTop: 13,
  },

  observations: {
    marginTop: 12,
    color: COLORS.secondary,
    fontSize: 12,
  },

  // États vides

  emptyCard: {
    backgroundColor: COLORS.white,
    borderRadius: 22,
    padding: 22,
    alignItems: "center",
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  emptyIllustration: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },

  emptyEmoji: {
    fontSize: 31,
  },

  emptyText: {
    color: COLORS.secondary,
    textAlign: "center",
    marginTop: 10,
    fontSize: 13,
  },

  // Conversion en cartons

  cartonHeader: {
    marginBottom: 12,
  },

  cartonTitleContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  cartonTitle: {
    fontSize: 13,
    fontWeight: "900",
    color: COLORS.text,
  },

  cartonRule: {
    fontSize: 10,
    color: COLORS.secondary,
    marginTop: 5,
  },

  cartonResults: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
  },

  cartonResultItem: {
    flex: 1,
    alignItems: "center",
  },

  cartonNumber: {
    fontSize: 30,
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
    fontWeight: "700",
    color: COLORS.secondary,
    marginTop: 5,
    textAlign: "center",
  },

  cartonDivider: {
    width: 1,
    height: 45,
    backgroundColor: COLORS.border,
  },

  cartonFooter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 11,
    marginTop: 12,
  },

  cartonFooterText: {
    flex: 1,
    color: COLORS.green,
    fontSize: 11,
    fontWeight: "700",
  },
});
