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
  Image,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";

import {
  FarmSettings,
  UpdateSettingsData,
  getSettings,
  updateSettings,
  uploadLogo,
} from "../../services/settingsService";

import {
  useTheme,
  type ThemeColors,
  type ThemeMode,
} from "../../context/ThemeContext";

// Adresse du serveur NestJS
const API_HOST = "http://192.168.1.102:3000";

interface SettingsForm {
  nom_exploitation: string;
  logo: string;
  adresse: string;
  telephone: string;
  email: string;
  responsable: string;
  latitude: string;
  longitude: string;
}

const initialForm: SettingsForm = {
  nom_exploitation: "",
  logo: "",
  adresse: "",
  telephone: "",
  email: "",
  responsable: "",
  latitude: "",
  longitude: "",
};

export default function SettingsScreen() {
  // Thème global
  const { themeMode, theme, colors, setThemeMode } = useTheme();

  const styles = useMemo(
    () => createStyles(colors, theme === "dark"),
    [colors, theme],
  );

  // États des paramètres
  const [settings, setSettings] = useState<FarmSettings | null>(null);
  const [form, setForm] = useState<SettingsForm>(initialForm);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  // Charger les paramètres de l'exploitation
  const loadSettings = useCallback(async (refresh = false) => {
    try {
      if (refresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const data = await getSettings();

      setSettings(data);

      if (data) {
        setForm({
          nom_exploitation: data.nom_exploitation || "",
          logo: data.logo || "",
          adresse: data.adresse || "",
          telephone: data.telephone || "",
          email: data.email || "",
          responsable: data.responsable || "",
          latitude: data.latitude != null ? String(data.latitude) : "",
          longitude: data.longitude != null ? String(data.longitude) : "",
        });
      }
    } catch (error: any) {
      Alert.alert(
        "Erreur",
        error?.response?.data?.message ||
          "Impossible de charger les paramètres de l’exploitation.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  // Modifier un champ du formulaire
  const updateField = (field: keyof SettingsForm, value: string) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  // Changer le thème
  const handleThemeChange = async (mode: ThemeMode) => {
    await setThemeMode(mode);
  };

  // Enregistrer les paramètres
  const handleSave = async () => {
    if (!settings) {
      Alert.alert(
        "Paramètres indisponibles",
        "Aucun enregistrement de paramètres n’a été trouvé.",
      );
      return;
    }

    if (!form.nom_exploitation.trim()) {
      Alert.alert(
        "Champ obligatoire",
        "Le nom de l’exploitation est obligatoire.",
      );
      return;
    }

    const latitude =
      form.latitude.trim() === ""
        ? null
        : Number(form.latitude.replace(",", "."));

    const longitude =
      form.longitude.trim() === ""
        ? null
        : Number(form.longitude.replace(",", "."));

    if (
      (latitude !== null && !Number.isFinite(latitude)) ||
      (longitude !== null && !Number.isFinite(longitude))
    ) {
      Alert.alert(
        "Coordonnées invalides",
        "Vérifie les valeurs de latitude et de longitude.",
      );
      return;
    }

    if (
      (latitude !== null && (latitude < -90 || latitude > 90)) ||
      (longitude !== null && (longitude < -180 || longitude > 180))
    ) {
      Alert.alert(
        "Coordonnées invalides",
        "La latitude doit être comprise entre -90 et 90 et la longitude entre -180 et 180.",
      );
      return;
    }

    try {
      setSaving(true);

      const payload: UpdateSettingsData = {
        nom_exploitation: form.nom_exploitation.trim(),
        logo: form.logo.trim() || null,
        adresse: form.adresse.trim() || null,
        telephone: form.telephone.trim() || null,
        email: form.email.trim() || null,
        responsable: form.responsable.trim() || null,
        latitude,
        longitude,
      };

      const updated = await updateSettings(settings.id, payload);

      setSettings(updated);

      setForm({
        nom_exploitation: updated.nom_exploitation || "",
        logo: updated.logo || "",
        adresse: updated.adresse || "",
        telephone: updated.telephone || "",
        email: updated.email || "",
        responsable: updated.responsable || "",
        latitude: updated.latitude != null ? String(updated.latitude) : "",
        longitude: updated.longitude != null ? String(updated.longitude) : "",
      });

      Alert.alert("Succès", "Les paramètres ont été enregistrés.");
    } catch (error: any) {
      const message = error?.response?.data?.message;

      Alert.alert(
        "Erreur",
        Array.isArray(message)
          ? message.join("\n")
          : message || "Impossible d’enregistrer les paramètres.",
      );
    } finally {
      setSaving(false);
    }
  };

  // Choisir et envoyer le logo
  const handleChooseLogo = async () => {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Permission refusée",
          "Autorisez l'accès à la galerie pour choisir un logo.",
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (result.canceled || !result.assets?.length) {
        return;
      }

      if (!settings?.id) {
        Alert.alert(
          "Erreur",
          "Les paramètres de l'exploitation sont introuvables.",
        );
        return;
      }

      const asset = result.assets[0];

      setUploadingLogo(true);

      const updated = await uploadLogo(settings.id, {
        uri: asset.uri,
        name: asset.fileName || `logo-${Date.now()}.jpg`,
        type: asset.mimeType || "image/jpeg",
      });

      setSettings(updated);

      setForm((previous) => ({
        ...previous,
        logo: updated.logo || "",
      }));

      Alert.alert("Succès", "Le logo a été mis à jour.");
    } catch (error: any) {
      console.log("UPLOAD LOGO ERROR:", error.response?.data || error.message);

      const message = error?.response?.data?.message;

      Alert.alert(
        "Erreur",
        Array.isArray(message)
          ? message.join("\n")
          : message || "Impossible d'envoyer le logo.",
      );
    } finally {
      setUploadingLogo(false);
    }
  };

  // En-tête de section illustré
  const renderSectionHeader = (
    emoji: string,
    title: string,
    subtitle: string,
  ) => (
    <View style={styles.sectionHeader}>
      <View style={styles.sectionIcon}>
        <Text style={styles.sectionEmoji}>{emoji}</Text>
      </View>

      <View style={styles.sectionHeaderInfo}>
        <Text style={styles.sectionTitle}>{title}</Text>
        <Text style={styles.sectionSubtitle}>{subtitle}</Text>
      </View>
    </View>
  );

  // Sélecteur de thème
  const renderThemeSelector = () => {
    const options: {
      value: ThemeMode;
      title: string;
      description: string;
      icon: keyof typeof Ionicons.glyphMap;
    }[] = [
      {
        value: "light",
        title: "Mode clair",
        description: "Interface lumineuse",
        icon: "sunny-outline",
      },
      {
        value: "dark",
        title: "Mode sombre",
        description: "Interface foncée",
        icon: "moon-outline",
      },
      {
        value: "system",
        title: "Automatique",
        description: "Suit le thème du téléphone",
        icon: "phone-portrait-outline",
      },
    ];

    return (
      <View style={styles.sectionCard}>
        {renderSectionHeader(
          "🎨",
          "Apparence de l'application",
          "Personnalisez l'affichage de votre application",
        )}

        {options.map((option) => {
          const selected = themeMode === option.value;

          return (
            <TouchableOpacity
              key={option.value}
              style={[
                styles.themeOption,
                selected && styles.themeOptionSelected,
              ]}
              onPress={() => handleThemeChange(option.value)}
              activeOpacity={0.75}
            >
              <View
                style={[
                  styles.themeOptionIcon,
                  selected && styles.themeOptionIconSelected,
                ]}
              >
                <Ionicons
                  name={option.icon}
                  size={21}
                  color={selected ? colors.primary : colors.secondary}
                />
              </View>

              <View style={styles.themeOptionInfo}>
                <Text style={styles.themeOptionTitle}>{option.title}</Text>

                <Text style={styles.themeOptionDescription}>
                  {option.description}
                </Text>
              </View>

              <Ionicons
                name={selected ? "radio-button-on" : "radio-button-off"}
                size={21}
                color={selected ? colors.primary : colors.secondary}
              />
            </TouchableOpacity>
          );
        })}

        <View style={styles.themeStatus}>
          <Ionicons
            name="checkmark-circle-outline"
            size={16}
            color={colors.green}
          />

          <Text style={styles.themeStatusText}>
            Thème actif : {theme === "dark" ? "Sombre" : "Clair"}
          </Text>
        </View>
      </View>
    );
  };

  // Champs réutilisables
  const renderField = (
    label: string,
    field: keyof SettingsForm,
    placeholder: string,
    options?: {
      multiline?: boolean;
      keyboardType?:
        | "default"
        | "email-address"
        | "phone-pad"
        | "numeric"
        | "decimal-pad";
      required?: boolean;
      autoCapitalize?: "none" | "sentences" | "words" | "characters";
    },
  ) => (
    <View style={styles.fieldContainer}>
      <Text style={styles.label}>
        {label}
        {options?.required ? " *" : ""}
      </Text>

      <TextInput
        style={[styles.input, options?.multiline && styles.multilineInput]}
        value={form[field]}
        onChangeText={(value) => updateField(field, value)}
        placeholder={placeholder}
        placeholderTextColor={colors.placeholder}
        multiline={options?.multiline}
        keyboardType={options?.keyboardType || "default"}
        autoCapitalize={options?.autoCapitalize || "sentences"}
        textAlignVertical={options?.multiline ? "top" : "center"}
      />
    </View>
  );

  // Chargement initial
  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />

        <Text style={styles.loadingText}>Chargement des paramètres...</Text>
      </View>
    );
  }

  // Adresse complète du logo
  const logoUri = settings?.logo
    ? settings.logo.startsWith("http")
      ? settings.logo
      : `${API_HOST}${settings.logo.startsWith("/") ? "" : "/"}${settings.logo}`
    : null;

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadSettings(true)}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
      >
        {/* BANDEAU ILLUSTRÉ */}
        <View style={styles.hero}>
          <View style={styles.heroCircleLarge} />
          <View style={styles.heroCircleSmall} />

          <View style={styles.heroTextBlock}>
            <Text style={styles.title}>Paramètres</Text>

            <Text style={styles.subtitle}>
              Configurez les informations générales de votre exploitation.
            </Text>
          </View>

          <View style={styles.heroIllustration}>
            <View style={styles.heroBigCircle}>
              <Text style={styles.heroBigEmoji}>⚙️</Text>
            </View>
            <Text style={styles.heroFloatChicken}>🐔</Text>
            <Text style={styles.heroFloatHome}>🏡</Text>
          </View>
        </View>

        {/* APPARENCE */}
        {renderThemeSelector()}

        {!settings ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIllustration}>
              <Text style={styles.emptyEmoji}>🏡</Text>
            </View>

            <Text style={styles.emptyTitle}>Aucun paramètre enregistré</Text>

            <Text style={styles.emptyText}>
              Aucun enregistrement n’a été trouvé sur le serveur. Vérifiez les
              données de l’exploitation.
            </Text>

            <TouchableOpacity
              style={styles.retryButton}
              onPress={() => loadSettings()}
            >
              <Ionicons name="refresh-outline" size={18} color={colors.white} />

              <Text style={styles.retryButtonText}>Réessayer</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {/* INFORMATIONS GÉNÉRALES */}
            <View style={styles.infoBanner}>
              <View style={styles.infoIcon}>
                <Ionicons
                  name="information-circle-outline"
                  size={20}
                  color={colors.primary}
                />
              </View>

              <Text style={styles.infoBannerText}>
                Ces informations représentent l’identité générale de votre
                exploitation.
              </Text>
            </View>

            <View style={styles.sectionCard}>
              {renderSectionHeader(
                "🏡",
                "Informations générales",
                "Identité de l’exploitation",
              )}

              {renderField(
                "Nom de l’exploitation",
                "nom_exploitation",
                "Ex. : Ferme Élevage+ Cameroun",
                { required: true },
              )}

              {/* LOGO */}
              <View style={styles.fieldContainer}>
                <Text style={styles.label}>Logo de l’exploitation</Text>

                <View style={styles.logoContainer}>
                  {logoUri ? (
                    <Image
                      source={{ uri: logoUri }}
                      style={styles.logoImage}
                      resizeMode="contain"
                      onError={() => {
                        console.log("Impossible de charger le logo :", logoUri);
                      }}
                    />
                  ) : (
                    <>
                      <View style={styles.logoIllustration}>
                        <Text style={styles.logoEmoji}>🖼️</Text>
                      </View>

                      <Text style={styles.logoPlaceholder}>
                        Aucun logo enregistré
                      </Text>
                    </>
                  )}
                </View>

                <TouchableOpacity
                  style={[
                    styles.logoButton,
                    uploadingLogo && styles.disabledButton,
                  ]}
                  onPress={handleChooseLogo}
                  disabled={uploadingLogo}
                  activeOpacity={0.85}
                >
                  {uploadingLogo ? (
                    <ActivityIndicator color={colors.white} />
                  ) : (
                    <>
                      <Ionicons
                        name="image-outline"
                        size={18}
                        color={colors.white}
                      />

                      <Text style={styles.logoButtonText}>
                        {settings.logo ? "Changer le logo" : "Choisir un logo"}
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>

              {renderField("Adresse", "adresse", "Ville, quartier, pays", {
                multiline: true,
              })}
            </View>

            {/* CONTACT */}
            <View style={styles.sectionCard}>
              {renderSectionHeader(
                "📞",
                "Coordonnées de contact",
                "Moyens de contacter l’exploitation",
              )}

              {renderField("Téléphone", "telephone", "+237 6XX XXX XXX", {
                keyboardType: "phone-pad",
              })}

              {renderField(
                "Adresse e-mail",
                "email",
                "contact@exploitation.cm",
                {
                  keyboardType: "email-address",
                  autoCapitalize: "none",
                },
              )}

              {renderField(
                "Responsable de l’exploitation",
                "responsable",
                "Nom du responsable",
              )}
            </View>

            {/* LOCALISATION */}
            <View style={styles.sectionCard}>
              {renderSectionHeader(
                "📍",
                "Localisation géographique",
                "Coordonnées GPS de l’exploitation",
              )}

              {renderField("Latitude", "latitude", "Ex. : 3.8480000", {
                keyboardType: "decimal-pad",
              })}

              {renderField("Longitude", "longitude", "Ex. : 11.5021000", {
                keyboardType: "decimal-pad",
              })}
            </View>

            {/* ENREGISTREMENT */}
            <TouchableOpacity
              style={[styles.saveButton, saving && styles.disabledButton]}
              onPress={handleSave}
              disabled={saving}
              activeOpacity={0.85}
            >
              {saving ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <>
                  <Ionicons
                    name="save-outline"
                    size={19}
                    color={colors.white}
                  />

                  <Text style={styles.saveButtonText}>
                    Enregistrer les paramètres
                  </Text>
                </>
              )}
            </TouchableOpacity>

            <Text style={styles.requiredNote}>* Champs obligatoires</Text>
          </>
        )}
      </ScrollView>
    </View>
  );
}

// STYLES DYNAMIQUES (suivent le thème clair / sombre)
const createStyles = (colors: ThemeColors, isDark: boolean) => {
  // Boutons principaux : brun foncé en mode clair, orange en mode sombre
  const buttonColor = isDark ? colors.primary : "#8B3A0F";

  const softShadow = {
    shadowColor: isDark ? "#000000" : "#8B3A0F",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: isDark ? 0.3 : 0.1,
    shadowRadius: 14,
    elevation: 3,
  } as const;

  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },

    content: {
      padding: 20,
      paddingBottom: 35,
    },

    center: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.background,
    },

    loadingText: {
      color: colors.secondary,
      fontSize: 13,
      marginTop: 12,
    },

    /* Bandeau */
    hero: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.primaryLight,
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
      backgroundColor: "rgba(255, 255, 255, 0.4)",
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
      color: colors.text,
    },

    subtitle: {
      fontSize: 12,
      color: colors.secondary,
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
      backgroundColor: colors.surface,
      alignItems: "center",
      justifyContent: "center",
      ...softShadow,
    },

    heroBigEmoji: { fontSize: 36 },

    heroFloatChicken: {
      position: "absolute",
      fontSize: 22,
      left: -6,
      bottom: 4,
    },

    heroFloatHome: {
      position: "absolute",
      fontSize: 20,
      right: -2,
      top: 0,
    },

    infoBanner: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.surface,
      marginBottom: 14,
      padding: 14,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: colors.border,
      gap: 11,
    },

    infoIcon: {
      width: 38,
      height: 38,
      borderRadius: 12,
      backgroundColor: colors.primaryLight,
      alignItems: "center",
      justifyContent: "center",
    },

    infoBannerText: {
      flex: 1,
      color: colors.secondary,
      fontSize: 11,
      lineHeight: 17,
    },

    /* Cartes de section */
    sectionCard: {
      backgroundColor: colors.surface,
      borderRadius: 22,
      padding: 18,
      marginBottom: 14,
      borderWidth: 1,
      borderColor: colors.border,
      ...softShadow,
    },

    sectionHeader: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 10,
    },

    sectionIcon: {
      width: 44,
      height: 44,
      borderRadius: 15,
      backgroundColor: colors.primaryLight,
      alignItems: "center",
      justifyContent: "center",
      marginRight: 12,
    },

    sectionEmoji: { fontSize: 22 },

    sectionHeaderInfo: {
      flex: 1,
    },

    sectionTitle: {
      color: colors.text,
      fontSize: 15,
      fontWeight: "900",
    },

    sectionSubtitle: {
      color: colors.secondary,
      fontSize: 11,
      marginTop: 3,
    },

    fieldContainer: {
      marginTop: 13,
    },

    label: {
      color: colors.text,
      fontSize: 12,
      fontWeight: "700",
      marginBottom: 7,
    },

    input: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 14,
      paddingHorizontal: 14,
      paddingVertical: 12,
      fontSize: 13,
      color: colors.text,
      backgroundColor: colors.inputBackground,
      minHeight: 48,
    },

    multilineInput: {
      minHeight: 80,
    },

    /* Logo */
    logoContainer: {
      minHeight: 130,
      borderWidth: 1,
      borderColor: colors.border,
      borderStyle: "dashed",
      borderRadius: 16,
      backgroundColor: colors.inputBackground,
      alignItems: "center",
      justifyContent: "center",
      padding: 12,
    },

    logoImage: {
      width: 180,
      height: 100,
    },

    logoIllustration: {
      width: 58,
      height: 58,
      borderRadius: 29,
      backgroundColor: colors.primaryLight,
      alignItems: "center",
      justifyContent: "center",
    },

    logoEmoji: { fontSize: 28 },

    logoPlaceholder: {
      color: colors.secondary,
      fontSize: 12,
      marginTop: 10,
    },

    logoButton: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.primary,
      padding: 13,
      borderRadius: 14,
      marginTop: 10,
      gap: 8,
    },

    logoButtonText: {
      color: colors.white,
      fontWeight: "800",
      fontSize: 12,
    },

    /* Enregistrement */
    saveButton: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: buttonColor,
      padding: 16,
      borderRadius: 14,
      marginTop: 5,
      marginBottom: 10,
      gap: 9,
    },

    disabledButton: {
      opacity: 0.6,
    },

    saveButtonText: {
      color: colors.white,
      fontWeight: "800",
      fontSize: 13,
    },

    requiredNote: {
      color: colors.secondary,
      fontSize: 11,
      marginBottom: 25,
    },

    /* État vide */
    emptyCard: {
      backgroundColor: colors.surface,
      borderRadius: 22,
      padding: 26,
      marginBottom: 14,
      alignItems: "center",
      borderWidth: 1,
      borderColor: colors.border,
      ...softShadow,
    },

    emptyIllustration: {
      width: 68,
      height: 68,
      borderRadius: 34,
      backgroundColor: colors.primaryLight,
      alignItems: "center",
      justifyContent: "center",
    },

    emptyEmoji: { fontSize: 34 },

    emptyTitle: {
      fontSize: 16,
      fontWeight: "900",
      color: colors.text,
      marginTop: 14,
    },

    emptyText: {
      fontSize: 12,
      color: colors.secondary,
      textAlign: "center",
      lineHeight: 19,
      marginTop: 8,
    },

    retryButton: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: buttonColor,
      paddingHorizontal: 20,
      paddingVertical: 12,
      borderRadius: 13,
      marginTop: 18,
      gap: 7,
    },

    retryButtonText: {
      color: colors.white,
      fontWeight: "800",
      fontSize: 12,
    },

    /* Options du thème */
    themeOption: {
      flexDirection: "row",
      alignItems: "center",
      padding: 12,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 16,
      marginTop: 10,
      backgroundColor: colors.surface,
    },

    themeOptionSelected: {
      borderColor: colors.primary,
      backgroundColor: colors.primaryLight,
    },

    themeOptionIcon: {
      width: 42,
      height: 42,
      borderRadius: 14,
      backgroundColor: colors.background,
      alignItems: "center",
      justifyContent: "center",
      marginRight: 12,
    },

    themeOptionIconSelected: {
      backgroundColor: colors.surface,
    },

    themeOptionInfo: {
      flex: 1,
    },

    themeOptionTitle: {
      color: colors.text,
      fontSize: 13,
      fontWeight: "800",
    },

    themeOptionDescription: {
      color: colors.secondary,
      fontSize: 11,
      marginTop: 4,
    },

    themeStatus: {
      flexDirection: "row",
      alignItems: "center",
      marginTop: 15,
      gap: 7,
    },

    themeStatusText: {
      color: colors.green,
      fontSize: 11,
      fontWeight: "700",
    },
  });
};
