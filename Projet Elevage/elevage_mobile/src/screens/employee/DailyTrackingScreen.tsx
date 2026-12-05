import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { Bande, getBandes } from "../../services/bandeService";
import {
  BandRecord,
  CreateBandRecordData,
  createBandRecord,
  getBandRecords,
} from "../../services/bandRecordService";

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

type FormValues = {
  date_releve: string;
  mortalite_jour: string;
  alveoles_collectees: string;
  code_aliment: string;
  quantite_aliment_kg: string;
  nombre_sacs: string;
  nombre_repas: string;
  eau_litres: string;
  vaccination: string;
  traitement: string;
  observations_sante: string;
  observations: string;
};

const today = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const initialValues = (): FormValues => ({
  date_releve: today(),
  mortalite_jour: "0",
  alveoles_collectees: "",
  code_aliment: "",
  quantite_aliment_kg: "",
  nombre_sacs: "",
  nombre_repas: "",
  eau_litres: "",
  vaccination: "",
  traitement: "",
  observations_sante: "",
  observations: "",
});

const softShadow = {
  shadowColor: "#8B3A0F",
  shadowOffset: { width: 0, height: 6 },
  shadowOpacity: 0.1,
  shadowRadius: 14,
  elevation: 3,
} as const;

type FieldProps = {
  label: string;
  value: string;
  onChangeText?: (value: string) => void;
  placeholder?: string;
  numeric?: boolean;
  multiline?: boolean;
  editable?: boolean;
};

function FormField({
  label,
  value,
  onChangeText,
  placeholder,
  numeric = false,
  multiline = false,
  editable = true,
}: FieldProps) {
  return (
    <View style={styles.fieldContainer}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        style={[
          styles.input,
          multiline && styles.multilineInput,
          !editable && styles.inputDisabled,
        ]}
        value={value}
        onChangeText={onChangeText}
        editable={editable}
        placeholder={placeholder || "Saisir une valeur"}
        placeholderTextColor={COLORS.muted}
        keyboardType={numeric ? "decimal-pad" : "default"}
        multiline={multiline}
        textAlignVertical={multiline ? "top" : "center"}
      />
    </View>
  );
}

export default function DailyTrackingScreen() {
  const [bands, setBands] = useState<Bande[]>([]);
  const [selectedBand, setSelectedBand] = useState<Bande | null>(null);
  const [form, setForm] = useState<FormValues>(initialValues);

  const [loadingBands, setLoadingBands] = useState(true);
  const [saving, setSaving] = useState(false);
  const [bandModalVisible, setBandModalVisible] = useState(false);

  const [previousProduction, setPreviousProduction] = useState<number | null>(
    null,
  );
  const [loadingPreviousProduction, setLoadingPreviousProduction] =
    useState(false);

  const loadBands = async () => {
    try {
      setLoadingBands(true);
      const result = await getBandes();
      setBands(result.filter((band) => band.status === "CROISSANCE"));
    } catch (error: any) {
      Alert.alert(
        "Erreur",
        error?.response?.data?.message || "Impossible de charger vos bandes.",
      );
    } finally {
      setLoadingBands(false);
    }
  };

  useEffect(() => {
    loadBands();
  }, []);

  const updateField = (field: keyof FormValues, value: string) => {
    setForm((previous) => {
      if (field === "nombre_sacs") {
        const nombreSacs =
          value.trim() === "" ? 0 : Number(value.trim().replace(",", "."));
        const quantiteKg = Number.isFinite(nombreSacs) ? nombreSacs * 50 : 0;
        return {
          ...previous,
          nombre_sacs: value,
          quantite_aliment_kg: value.trim() === "" ? "" : String(quantiteKg),
        };
      }
      return { ...previous, [field]: value };
    });
  };

  const optionalNumber = (value: string): number | undefined => {
    if (value.trim() === "") return undefined;
    const parsed = Number(value.trim().replace(",", "."));
    return Number.isFinite(parsed) ? parsed : undefined;
  };

  useEffect(() => {
    if (!selectedBand || !/^\d{4}-\d{2}-\d{2}$/.test(form.date_releve)) {
      setPreviousProduction(null);
      setLoadingPreviousProduction(false);
      return;
    }

    const [year, month, day] = form.date_releve.split("-").map(Number);
    const selectedDate = new Date(year, month - 1, day);

    if (
      selectedDate.getFullYear() !== year ||
      selectedDate.getMonth() !== month - 1 ||
      selectedDate.getDate() !== day
    ) {
      setPreviousProduction(null);
      setLoadingPreviousProduction(false);
      return;
    }

    const previousDate = new Date(year, month - 1, day - 1);
    const previousDateString = [
      previousDate.getFullYear(),
      String(previousDate.getMonth() + 1).padStart(2, "0"),
      String(previousDate.getDate()).padStart(2, "0"),
    ].join("-");

    let active = true;

    const loadPreviousProduction = async () => {
      try {
        setLoadingPreviousProduction(true);
        setPreviousProduction(null);
        const records = await getBandRecords();
        if (!active) return;

        const previousRecord = records.find((record: BandRecord) => {
          const recordBandId = Number(record.bandId ?? record.band?.id);
          return (
            recordBandId === selectedBand.id &&
            record.date_releve.slice(0, 10) === previousDateString &&
            record.alveoles_collectees !== null &&
            record.alveoles_collectees !== undefined
          );
        });

        setPreviousProduction(
          previousRecord ? Number(previousRecord.alveoles_collectees) : null,
        );
      } catch {
        if (active) setPreviousProduction(null);
      } finally {
        if (active) setLoadingPreviousProduction(false);
      }
    };

    loadPreviousProduction();
    return () => {
      active = false;
    };
  }, [selectedBand, form.date_releve]);

  const validateForm = (): string | null => {
    if (!selectedBand) return "Veuillez sélectionner une bande.";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.date_releve)) {
      return "La date doit respecter le format AAAA-MM-JJ.";
    }

    const [year, month, day] = form.date_releve.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    if (
      date.getFullYear() !== year ||
      date.getMonth() !== month - 1 ||
      date.getDate() !== day
    ) {
      return "La date saisie n'est pas valide.";
    }
    if (form.date_releve > today()) {
      return "La date du relevé ne peut pas être dans le futur.";
    }
    if (form.date_releve < selectedBand.date_demarrage.slice(0, 10)) {
      return "La date du relevé ne peut pas précéder le démarrage de la bande.";
    }
    if (form.alveoles_collectees.trim() === "") {
      return "Veuillez saisir le nombre d'alvéoles collectées.";
    }

    const productionValue = form.alveoles_collectees.trim().replace(",", ".");
    if (!/^\d+(\.\d{1,2})?$/.test(productionValue)) {
      return "Le nombre d'alvéoles doit être positif avec deux décimales maximum.";
    }
    const productionNumber = Number(productionValue);
    if (!Number.isFinite(productionNumber) || productionNumber < 0) {
      return "Le nombre d'alvéoles ne peut pas être négatif.";
    }

    const integerFields: [string, string][] = [
      ["Mortalité du jour", form.mortalite_jour],
      ["Nombre de repas", form.nombre_repas],
    ];
    for (const [label, value] of integerFields) {
      if (value.trim() === "") continue;
      const number = Number(value);
      if (!Number.isInteger(number) || number < 0) {
        return `${label} doit être un nombre entier positif ou nul.`;
      }
    }

    const decimalFields: [string, string][] = [
      ["Nombre de sacs", form.nombre_sacs],
      ["Quantité d'aliment", form.quantite_aliment_kg],
      ["Consommation d'eau", form.eau_litres],
    ];
    for (const [label, value] of decimalFields) {
      if (value.trim() === "") continue;
      const normalizedValue = value.trim().replace(",", ".");
      if (!/^\d+(\.\d{1,2})?$/.test(normalizedValue)) {
        return `${label} doit être un nombre positif avec deux décimales maximum.`;
      }
      const number = Number(normalizedValue);
      if (!Number.isFinite(number) || number < 0) {
        return `${label} doit être un nombre positif ou nul.`;
      }
    }

    return null;
  };

  const handleSubmit = async () => {
    const validationError = validateForm();
    if (validationError) {
      Alert.alert("Vérification du formulaire", validationError);
      return;
    }
    if (!selectedBand) return;

    const data: CreateBandRecordData = {
      bandId: selectedBand.id,
      date_releve: form.date_releve,
      mortalite_jour: optionalNumber(form.mortalite_jour),
      alveoles_collectees: Number(
        form.alveoles_collectees.trim().replace(",", "."),
      ),
      code_aliment: form.code_aliment.trim() || undefined,
      quantite_aliment_kg: optionalNumber(form.quantite_aliment_kg),
      nombre_sacs: optionalNumber(form.nombre_sacs),
      nombre_repas: optionalNumber(form.nombre_repas),
      eau_litres: optionalNumber(form.eau_litres),
      vaccination: form.vaccination.trim() || undefined,
      traitement: form.traitement.trim() || undefined,
      observations_sante: form.observations_sante.trim() || undefined,
      observations: form.observations.trim() || undefined,
    };

    try {
      setSaving(true);
      await createBandRecord(data);
      Alert.alert(
        "Relevé enregistré",
        "Le suivi journalier et la production d'œufs ont été enregistrés avec succès.",
        [
          {
            text: "OK",
            onPress: () => {
              setForm(initialValues());
              setSelectedBand(null);
              setPreviousProduction(null);
            },
          },
        ],
      );
    } catch (error: any) {
      const message = error?.response?.data?.message;
      Alert.alert(
        "Enregistrement impossible",
        Array.isArray(message)
          ? message.join("\n")
          : message || "Une erreur est survenue lors de l'enregistrement.",
      );
    } finally {
      setSaving(false);
    }
  };

  const renderSectionHeader = (emoji: string, title: string) => (
    <View style={styles.sectionHeader}>
      <View style={styles.sectionIcon}>
        <Text style={styles.sectionEmoji}>{emoji}</Text>
      </View>
      <Text style={styles.sectionTitleInline}>{title}</Text>
    </View>
  );

  const currentProduction = optionalNumber(form.alveoles_collectees);
  const hasProductionValue =
    form.alveoles_collectees.trim() !== "" &&
    currentProduction !== undefined &&
    Number.isFinite(currentProduction) &&
    currentProduction >= 0;

  const productionInHundredths = hasProductionValue
    ? Math.round(currentProduction! * 100)
    : 0;
  const nombreCartons = Math.floor(productionInHundredths / 1200);
  const alveolesRestantes = (productionInHundredths % 1200) / 100;

  const productionDifference =
    currentProduction !== undefined && previousProduction !== null
      ? currentProduction - previousProduction
      : null;

  const formatProduction = (value: number) =>
    value.toLocaleString("fr-FR", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    });

  if (loadingBands) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Chargement de vos bandes...</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
      >
        {/* Hero */}
        <View style={styles.hero}>
          <View style={styles.heroCircleLarge} />
          <View style={styles.heroCircleSmall} />
          <View style={styles.heroTextBlock}>
            <Text style={styles.title}>Suivi journalier</Text>
            <Text style={styles.subtitle}>
              Enregistrez les informations quotidiennes de votre bande.
            </Text>
          </View>
          <View style={styles.heroIllustration}>
            <View style={styles.heroBigCircle}>
              <Text style={styles.heroBigEmoji}>📝</Text>
            </View>
            <Text style={styles.heroFloatTool}>🐔</Text>
            <Text style={styles.heroFloatEgg}>🥚</Text>
          </View>
        </View>

        {bands.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIllustration}>
              <Text style={styles.emptyEmoji}>🐔</Text>
            </View>
            <Text style={styles.emptyTitle}>Aucune bande disponible</Text>
            <Text style={styles.emptyText}>
              Vous n'avez actuellement aucune bande en cours qui vous est
              affectée.
            </Text>
            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={loadBands}
            >
              <Text style={styles.secondaryButtonText}>Réessayer</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {renderSectionHeader("🐔", "Informations générales")}

            <View style={styles.card}>
              <Text style={styles.fieldLabel}>Bande concernée *</Text>
              <TouchableOpacity
                style={styles.selectButton}
                onPress={() => setBandModalVisible(true)}
                activeOpacity={0.85}
              >
                <View style={styles.selectButtonText}>
                  <Text
                    style={[
                      styles.selectValue,
                      !selectedBand && styles.selectPlaceholder,
                    ]}
                  >
                    {selectedBand
                      ? `${selectedBand.nom} · ${selectedBand.numero_batiment}`
                      : "Sélectionner une bande"}
                  </Text>
                  {selectedBand && (
                    <Text style={styles.selectSubtext}>
                      Effectif initial : {selectedBand.effectif_initial}
                    </Text>
                  )}
                </View>
                <Ionicons
                  name="chevron-down"
                  size={20}
                  color={COLORS.primary}
                />
              </TouchableOpacity>

              <FormField
                label="Nombre de sacs utilisés"
                value={form.nombre_sacs}
                onChangeText={(value) => updateField("nombre_sacs", value)}
                numeric
                placeholder="Ex. 2,5"
              />
            </View>

            {renderSectionHeader("📉", "Effectif et mortalité")}

            <View style={styles.card}>
              <FormField
                label="Mortalité du jour *"
                value={form.mortalite_jour}
                onChangeText={(value) => updateField("mortalite_jour", value)}
                numeric
                placeholder="Ex. : 2"
              />
              <Text style={styles.hint}>
                Saisissez le nombre de sujets morts dans cette bande depuis le
                dernier relevé. Si aucun sujet n'est mort, laissez 0.
              </Text>
              <FormField
                label="Quantité d'aliment distribuée (kg)"
                value={form.quantite_aliment_kg}
                editable={false}
                numeric
                placeholder="Calcul automatique"
              />
            </View>

            {renderSectionHeader("🥚", "Production d'œufs")}

            <View style={styles.card}>
              <FormField
                label="Nombre d'alvéoles collectées aujourd'hui *"
                value={form.alveoles_collectees}
                onChangeText={(value) =>
                  updateField("alveoles_collectees", value)
                }
                numeric
                placeholder="Ex. 12,5"
              />
              <Text style={styles.hint}>
                Saisissez le nombre d'alvéoles collectées. Les décimales sont
                acceptées.
              </Text>

              {hasProductionValue && (
                <View style={styles.conversionCard}>
                  <View style={styles.conversionHeader}>
                    <Ionicons
                      name="cube-outline"
                      size={21}
                      color={COLORS.green}
                    />
                    <Text style={styles.conversionTitle}>
                      Conversion de la production
                    </Text>
                  </View>
                  <Text style={styles.conversionRule}>
                    1 carton = 12 alvéoles
                  </Text>
                  <View style={styles.conversionResults}>
                    <View style={styles.conversionItem}>
                      <Text style={styles.conversionNumber}>
                        {formatProduction(nombreCartons)}
                      </Text>
                      <Text style={styles.conversionLabel}>
                        Cartons complets
                      </Text>
                    </View>
                    <View style={styles.conversionDivider} />
                    <View style={styles.conversionItem}>
                      <Text style={styles.remainingNumber}>
                        {formatProduction(alveolesRestantes)}
                      </Text>
                      <Text style={styles.conversionLabel}>
                        Alvéoles restantes
                      </Text>
                    </View>
                  </View>
                  <View style={styles.conversionFooter}>
                    <Ionicons
                      name="checkmark-circle"
                      size={16}
                      color={COLORS.green}
                    />
                    <Text style={styles.conversionFooterText}>
                      {formatProduction(nombreCartons)} carton(s) complet(s)
                      {" + "}
                      {formatProduction(alveolesRestantes)} alvéole(s)
                    </Text>
                  </View>
                </View>
              )}

              {loadingPreviousProduction ? (
                <View style={styles.previousLoading}>
                  <ActivityIndicator size="small" color={COLORS.primary} />
                  <Text style={styles.hint}>
                    Chargement de la production précédente...
                  </Text>
                </View>
              ) : previousProduction !== null ? (
                <View style={styles.productionPrevious}>
                  <Text style={styles.productionPreviousText}>
                    Production de la veille :{" "}
                    {formatProduction(previousProduction)} alvéoles
                  </Text>
                  {productionDifference !== null && (
                    <Text
                      style={[
                        styles.productionDifference,
                        {
                          color:
                            productionDifference > 0
                              ? COLORS.green
                              : productionDifference < 0
                                ? COLORS.red
                                : COLORS.muted,
                        },
                      ]}
                    >
                      {productionDifference > 0 ? "+" : ""}
                      {formatProduction(productionDifference)} alvéoles
                      {" · "}
                      {productionDifference > 0
                        ? "Hausse"
                        : productionDifference < 0
                          ? "Baisse"
                          : "Stable"}
                    </Text>
                  )}
                </View>
              ) : (
                <Text style={styles.hint}>
                  Aucun relevé de production disponible pour la veille.
                </Text>
              )}
            </View>

            {renderSectionHeader("🌾", "Alimentation et eau")}

            <View style={styles.card}>
              <FormField
                label="Code de l'aliment"
                value={form.code_aliment}
                onChangeText={(value) => updateField("code_aliment", value)}
              />
              <FormField
                label="Quantité d'aliment distribuée (kg)"
                value={form.quantite_aliment_kg}
                onChangeText={(value) =>
                  updateField("quantite_aliment_kg", value)
                }
                numeric
              />
              <FormField
                label="Nombre de sacs"
                value={form.nombre_sacs}
                onChangeText={(value) => updateField("nombre_sacs", value)}
                numeric
              />
              <FormField
                label="Nombre de repas"
                value={form.nombre_repas}
                onChangeText={(value) => updateField("nombre_repas", value)}
                numeric
              />
              <FormField
                label="Consommation d'eau (litres)"
                value={form.eau_litres}
                onChangeText={(value) => updateField("eau_litres", value)}
                numeric
              />
            </View>

            {renderSectionHeader("💉", "Santé et observations")}

            <View style={styles.card}>
              <FormField
                label="Vaccination"
                value={form.vaccination}
                onChangeText={(value) => updateField("vaccination", value)}
              />
              <FormField
                label="Traitement"
                value={form.traitement}
                onChangeText={(value) => updateField("traitement", value)}
              />
              <FormField
                label="Observations sur la santé"
                value={form.observations_sante}
                onChangeText={(value) =>
                  updateField("observations_sante", value)
                }
                multiline
              />
              <FormField
                label="Observations générales"
                value={form.observations}
                onChangeText={(value) => updateField("observations", value)}
                multiline
              />
            </View>

            <TouchableOpacity
              style={[
                styles.submitButton,
                saving && styles.submitButtonDisabled,
              ]}
              onPress={handleSubmit}
              disabled={saving}
              activeOpacity={0.85}
            >
              {saving ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <>
                  <Ionicons
                    name="save-outline"
                    size={20}
                    color={COLORS.white}
                  />
                  <Text style={styles.submitButtonText}>
                    Enregistrer le relevé
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </>
        )}
      </ScrollView>

      <Modal
        visible={bandModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setBandModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Choisir une bande</Text>
              <TouchableOpacity onPress={() => setBandModalVisible(false)}>
                <Ionicons name="close" size={24} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            <FlatList
              data={bands}
              keyExtractor={(item) => String(item.id)}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.bandOption}
                  onPress={() => {
                    setSelectedBand(item);
                    setBandModalVisible(false);
                  }}
                  activeOpacity={0.85}
                >
                  <View style={styles.bandOptionIcon}>
                    <Ionicons
                      name="layers-outline"
                      size={20}
                      color={COLORS.primary}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.bandOptionName}>{item.nom}</Text>
                    <Text style={styles.bandOptionDetails}>
                      Bâtiment {item.numero_batiment} · {item.race}
                    </Text>
                    <Text style={styles.bandOptionDetails}>
                      Effectif initial : {item.effectif_initial}
                    </Text>
                  </View>
                  <Ionicons
                    name="chevron-forward"
                    size={18}
                    color={COLORS.muted}
                  />
                </TouchableOpacity>
              )}
              ItemSeparatorComponent={() => <View style={styles.separator} />}
            />
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: COLORS.background,
  },
  loadingText: {
    color: COLORS.muted,
    marginTop: 12,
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
    fontSize: 24,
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

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 18,
    marginBottom: 12,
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

  card: {
    backgroundColor: COLORS.white,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    marginBottom: 4,
    ...softShadow,
  },
  fieldContainer: { marginTop: 14 },
  fieldLabel: {
    color: COLORS.text,
    fontSize: 12,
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
  inputDisabled: {
    backgroundColor: "#F0EBE6",
    color: COLORS.muted,
  },
  multilineInput: {
    minHeight: 85,
    paddingTop: 12,
  },
  selectButton: {
    minHeight: 56,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.background,
  },
  selectButtonText: { flex: 1 },
  selectValue: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: "700",
  },
  selectPlaceholder: {
    color: COLORS.muted,
    fontWeight: "400",
  },
  selectSubtext: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 4,
  },
  hint: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 10,
    lineHeight: 18,
  },

  conversionCard: {
    backgroundColor: COLORS.greenLight,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 14,
    marginTop: 16,
  },
  conversionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  conversionTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: "800",
  },
  conversionRule: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 6,
  },
  conversionResults: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 16,
    marginBottom: 12,
  },
  conversionItem: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 6,
  },
  conversionNumber: {
    fontSize: 28,
    fontWeight: "900",
    color: COLORS.green,
  },
  remainingNumber: {
    fontSize: 28,
    fontWeight: "900",
    color: COLORS.primary,
  },
  conversionLabel: {
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: "700",
    marginTop: 4,
    textAlign: "center",
  },
  conversionDivider: {
    width: 1,
    height: 48,
    backgroundColor: COLORS.border,
  },
  conversionFooter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 11,
  },
  conversionFooterText: {
    flex: 1,
    color: COLORS.green,
    fontSize: 12,
    fontWeight: "700",
  },

  previousLoading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 12,
  },
  productionPrevious: {
    backgroundColor: COLORS.background,
    padding: 13,
    borderRadius: 12,
    marginTop: 14,
  },
  productionPreviousText: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: "700",
  },
  productionDifference: {
    fontSize: 14,
    fontWeight: "900",
    marginTop: 8,
  },

  submitButton: {
    minHeight: 54,
    backgroundColor: COLORS.dark,
    borderRadius: 14,
    marginTop: 24,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  submitButtonDisabled: { opacity: 0.65 },
  submitButtonText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: "900",
  },

  emptyCard: {
    backgroundColor: COLORS.white,
    borderRadius: 22,
    padding: 28,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: 10,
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
    lineHeight: 20,
    textAlign: "center",
    marginTop: 8,
  },
  secondaryButton: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 18,
  },
  secondaryButtonText: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: "900",
  },

  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.45)",
  },
  modalCard: {
    maxHeight: "75%",
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  modalTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: "900",
  },
  bandOption: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    gap: 12,
  },
  bandOptionIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  bandOptionName: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: "800",
  },
  bandOptionDetails: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 3,
  },
  separator: {
    height: 1,
    backgroundColor: COLORS.border,
  },
});
