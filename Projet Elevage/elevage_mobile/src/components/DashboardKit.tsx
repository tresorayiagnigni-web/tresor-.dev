/**
 * DashboardKit.tsx
 * Briques communes aux dashboards (admin et employé) :
 *  - Art        : illustrations vectorielles (poule, œuf, panier, blé, ferme, carton, graphique)
 *  - Visual     : photo réelle si fournie, sinon illustration vectorielle
 *  - Floating   : élément qui flotte doucement
 *  - Interactive: carte avec apparition progressive + effet d'appui
 *  - CountUp    : nombre qui défile
 *  - GrowBar / GrowProgress : barres animées
 *  - SkeletonBlock : squelette de chargement
 *  - LiveDot    : point "en direct" qui pulse
 *
 * Dépendance : npx expo install react-native-svg
 * Emplacement conseillé : src/components/DashboardKit.tsx
 */

import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  Image,
  ImageSourcePropType,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Svg, {
  Circle,
  Ellipse,
  G,
  Line,
  Path,
  Polygon,
  Rect,
} from "react-native-svg";

export type ArtName =
  | "hen"
  | "egg"
  | "basket"
  | "wheat"
  | "barn"
  | "box"
  | "chart";

export const formatNumber = (value: number): string =>
  value.toLocaleString("fr-FR", { maximumFractionDigits: 2 });

// ======================================================
// ILLUSTRATIONS VECTORIELLES
// ======================================================

export const Art = ({
  name,
  size = 100,
}: {
  name: ArtName;
  size?: number;
}) => {
  const props = { width: size, height: size, viewBox: "0 0 120 120" };

  switch (name) {
    case "hen":
      return (
        <Svg {...props}>
          <Path
            d="M20 60 C4 52 6 30 22 28 C20 42 28 50 38 55 Z"
            fill="#E07B2E"
          />
          <Ellipse cx="58" cy="72" rx="34" ry="29" fill="#F59A4B" />
          <Ellipse cx="52" cy="75" rx="18" ry="12" fill="#E07B2E" />
          <Circle cx="86" cy="44" r="17" fill="#F59A4B" />
          <Circle cx="80" cy="27" r="5.5" fill="#E03A2F" />
          <Circle cx="87" cy="24" r="6" fill="#E03A2F" />
          <Circle cx="94" cy="28" r="5" fill="#E03A2F" />
          <Polygon points="100,42 114,47 100,52" fill="#FFC94D" />
          <Ellipse cx="98" cy="58" rx="4" ry="6" fill="#E03A2F" />
          <Circle cx="91" cy="41" r="2.6" fill="#5A2A0F" />
          <Line
            x1="52"
            y1="98"
            x2="52"
            y2="114"
            stroke="#FFC94D"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <Line
            x1="68"
            y1="98"
            x2="68"
            y2="114"
            stroke="#FFC94D"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </Svg>
      );

    case "egg":
      return (
        <Svg {...props}>
          <Ellipse cx="60" cy="68" rx="31" ry="40" fill="#FFF3E6" />
          <Ellipse
            cx="60"
            cy="68"
            rx="31"
            ry="40"
            fill="none"
            stroke="#F5CBA7"
            strokeWidth="3"
          />
          <Ellipse
            cx="48"
            cy="52"
            rx="7"
            ry="12"
            fill="#FFFFFF"
            opacity={0.8}
          />
        </Svg>
      );

    case "basket":
      return (
        <Svg {...props}>
          <Ellipse
            cx="36"
            cy="58"
            rx="15"
            ry="19"
            fill="#FFF3E6"
            stroke="#F5CBA7"
            strokeWidth="2"
          />
          <Ellipse
            cx="60"
            cy="52"
            rx="15"
            ry="19"
            fill="#FFF3E6"
            stroke="#F5CBA7"
            strokeWidth="2"
          />
          <Ellipse
            cx="84"
            cy="58"
            rx="15"
            ry="19"
            fill="#FFF3E6"
            stroke="#F5CBA7"
            strokeWidth="2"
          />
          <Path
            d="M14 68 L106 68 L96 106 Q95 111 89 111 L31 111 Q25 111 24 106 Z"
            fill="#C98B52"
          />
          <Line x1="30" y1="76" x2="34" y2="108" stroke="#B07440" strokeWidth="3" />
          <Line x1="50" y1="76" x2="51" y2="108" stroke="#B07440" strokeWidth="3" />
          <Line x1="70" y1="76" x2="69" y2="108" stroke="#B07440" strokeWidth="3" />
          <Line x1="90" y1="76" x2="86" y2="108" stroke="#B07440" strokeWidth="3" />
          <Rect x="10" y="63" width="100" height="10" rx="5" fill="#B07440" />
        </Svg>
      );

    case "wheat":
      return (
        <Svg {...props}>
          <Line
            x1="60"
            y1="112"
            x2="60"
            y2="30"
            stroke="#C99A3B"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <Ellipse cx="60" cy="22" rx="6" ry="12" fill="#E5B94E" />
          <Ellipse cx="49" cy="44" rx="6" ry="12" fill="#E5B94E" rotation={-28} origin="49, 44" />
          <Ellipse cx="71" cy="44" rx="6" ry="12" fill="#E5B94E" rotation={28} origin="71, 44" />
          <Ellipse cx="49" cy="64" rx="6" ry="12" fill="#E5B94E" rotation={-28} origin="49, 64" />
          <Ellipse cx="71" cy="64" rx="6" ry="12" fill="#E5B94E" rotation={28} origin="71, 64" />
          <Ellipse cx="49" cy="84" rx="6" ry="12" fill="#E5B94E" rotation={-28} origin="49, 84" />
          <Ellipse cx="71" cy="84" rx="6" ry="12" fill="#E5B94E" rotation={28} origin="71, 84" />
        </Svg>
      );

    case "barn":
      return (
        <Svg {...props}>
          <Polygon points="8,54 60,14 112,54" fill="#8B3A0F" />
          <Rect x="20" y="52" width="80" height="56" fill="#F26B1D" />
          <Rect x="46" y="70" width="28" height="38" fill="#FCE5D4" />
          <Line x1="46" y1="70" x2="74" y2="108" stroke="#F26B1D" strokeWidth="3" />
          <Line x1="74" y1="70" x2="46" y2="108" stroke="#F26B1D" strokeWidth="3" />
          <Circle cx="60" cy="40" r="6" fill="#FCE5D4" />
        </Svg>
      );

    case "box":
      return (
        <Svg {...props}>
          <Rect x="18" y="40" width="84" height="66" rx="6" fill="#D9A066" />
          <Rect x="18" y="40" width="84" height="16" rx="6" fill="#C98B52" />
          <Rect x="52" y="40" width="16" height="34" fill="#F5DEB3" />
          <Line x1="30" y1="86" x2="46" y2="86" stroke="#B07440" strokeWidth="3" strokeLinecap="round" />
          <Line x1="30" y1="94" x2="40" y2="94" stroke="#B07440" strokeWidth="3" strokeLinecap="round" />
        </Svg>
      );

    case "chart":
      return (
        <Svg {...props}>
          <Rect x="18" y="68" width="18" height="36" rx="5" fill="#F59A4B" />
          <Rect x="44" y="48" width="18" height="56" rx="5" fill="#F26B1D" />
          <Rect x="70" y="30" width="18" height="74" rx="5" fill="#8B3A0F" />
          <Line x1="12" y1="108" x2="104" y2="108" stroke="#A08675" strokeWidth="3" strokeLinecap="round" />
          <G>
            <Path
              d="M20 52 L52 34 L78 18"
              stroke="#648B69"
              strokeWidth="4"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Circle cx="78" cy="18" r="5" fill="#648B69" />
          </G>
        </Svg>
      );

    default:
      return null;
  }
};

// Photo réelle si fournie, sinon illustration vectorielle.
export const Visual = ({
  photo,
  art,
  size,
  cover = false,
}: {
  photo?: ImageSourcePropType;
  art: ArtName;
  size: number;
  cover?: boolean;
}) => {
  const [failed, setFailed] = useState(false);

  if (photo && !failed) {
    return (
      <Image
        source={photo}
        style={cover ? StyleSheet.absoluteFill : { width: size, height: size }}
        resizeMode={cover ? "cover" : "contain"}
        onError={() => setFailed(true)}
      />
    );
  }

  return <Art name={art} size={size} />;
};

// ======================================================
// COMPOSANTS ANIMÉS
// ======================================================

export const Floating = ({
  children,
  style,
  amplitude = 6,
  duration = 2200,
  delay = 0,
}: {
  children: React.ReactNode;
  style?: any;
  amplitude?: number;
  duration?: number;
  delay?: number;
}) => {
  const value = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(value, {
          toValue: 1,
          duration,
          delay,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(value, {
          toValue: 0,
          duration,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );

    loop.start();

    return () => loop.stop();
  }, [value, duration, delay]);

  const translateY = value.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -amplitude],
  });

  return (
    <Animated.View style={[style, { transform: [{ translateY }] }]}>
      {children}
    </Animated.View>
  );
};

export const Interactive = ({
  children,
  style,
  layoutStyle,
  onPress,
  delay = 0,
}: {
  children: React.ReactNode;
  style?: any;
  layoutStyle?: any;
  onPress?: () => void;
  delay?: number;
}) => {
  const enter = useRef(new Animated.Value(0)).current;
  const press = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.timing(enter, {
      toValue: 1,
      duration: 520,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [enter, delay]);

  const translateY = enter.interpolate({
    inputRange: [0, 1],
    outputRange: [26, 0],
  });

  return (
    <Pressable
      style={layoutStyle}
      disabled={!onPress}
      onPress={onPress}
      onPressIn={() =>
        Animated.spring(press, {
          toValue: 0.96,
          speed: 40,
          bounciness: 0,
          useNativeDriver: true,
        }).start()
      }
      onPressOut={() =>
        Animated.spring(press, {
          toValue: 1,
          speed: 20,
          bounciness: 10,
          useNativeDriver: true,
        }).start()
      }
    >
      <Animated.View
        style={[
          style,
          {
            opacity: enter,
            transform: [{ translateY }, { scale: press }],
          },
        ]}
      >
        {children}
      </Animated.View>
    </Pressable>
  );
};

export const CountUp = ({
  value,
  style,
}: {
  value: number;
  style?: any;
}) => {
  const anim = useRef(new Animated.Value(0)).current;
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    anim.setValue(0);

    const id = anim.addListener(({ value: v }) => setDisplay(v));

    Animated.timing(anim, {
      toValue: value,
      duration: 900,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();

    return () => anim.removeListener(id);
  }, [value, anim]);

  const shown = Number.isInteger(value) ? Math.round(display) : display;

  return <Text style={style}>{formatNumber(shown)}</Text>;
};

export const GrowBar = ({
  target,
  style,
}: {
  target: number;
  style?: any;
}) => {
  const height = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(height, {
      toValue: target,
      duration: 650,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [target, height]);

  return <Animated.View style={[style, { height }]} />;
};

export const GrowProgress = ({
  percent,
  style,
}: {
  percent: number;
  style?: any;
}) => {
  const width = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(width, {
      toValue: Math.min(100, Math.max(0, percent)),
      duration: 800,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [percent, width]);

  return (
    <Animated.View
      style={[
        style,
        {
          width: width.interpolate({
            inputRange: [0, 100],
            outputRange: ["0%", "100%"],
          }),
        },
      ]}
    />
  );
};

export const SkeletonBlock = ({ style }: { style?: any }) => {
  const opacity = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 700,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.45,
          duration: 700,
          useNativeDriver: true,
        }),
      ]),
    );

    loop.start();

    return () => loop.stop();
  }, [opacity]);

  return <Animated.View style={[style, { opacity }]} />;
};

export const LiveDot = () => {
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(scale, {
          toValue: 1.9,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.timing(scale, {
          toValue: 1,
          duration: 900,
          useNativeDriver: true,
        }),
      ]),
    );

    loop.start();

    return () => loop.stop();
  }, [scale]);

  return (
    <View style={kitStyles.liveDotWrap}>
      <Animated.View
        style={[kitStyles.liveDotHalo, { transform: [{ scale }], opacity: 0.35 }]}
      />
      <View style={kitStyles.liveDot} />
    </View>
  );
};

const kitStyles = StyleSheet.create({
  liveDotWrap: {
    width: 14,
    height: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  liveDotHalo: {
    position: "absolute",
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#648B69",
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#648B69",
  },
});
