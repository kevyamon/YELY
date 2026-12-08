// src/components/auth/RoleSelectorGrid.jsx
// SELECTION DE PROFIL 3D - Grille 2x2 avec icones 3D, bulle flottante et haptique
// CSCSM Level: Bank Grade (< 260 lignes, Zero Couleur Brute, Zero Emoji)

import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useEffect } from 'react';
import { Image, Platform, StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text } from 'react-native-paper';
import Animated, {
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import THEME from '../../theme/theme';

const PROFILES = [
  {
    id: 'rider',
    label: 'Passager',
    subtitle: 'Courses et achats locaux',
    image: require('../../../assets/images/rider3D.png'),
  },
  {
    id: 'driver',
    label: 'Chauffeur',
    subtitle: 'Taxi et livraison',
    image: require('../../../assets/images/driver3D.png'),
  },
  {
    id: 'courier',
    label: 'Livreur',
    subtitle: 'Livraisons prioritaires',
    image: require('../../../assets/images/delivrer3D.png'),
  },
  {
    id: 'seller',
    label: 'Vendeur',
    subtitle: 'Boutique en ligne',
    image: require('../../../assets/images/seller.png'),
  },
];

const triggerHaptic = (type = 'impact') => {
  if (Platform.OS === 'web') return;
  try {
    if (type === 'notify') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
  } catch (_) {}
};

const ProfileCard = ({ item, isSelected, onPress }) => {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePress = () => {
    scale.value = withSequence(
      withSpring(0.94, { damping: 14, stiffness: 260 }),
      withSpring(1.03, { damping: 12, stiffness: 240 }),
      withSpring(1, { damping: 14, stiffness: 220 })
    );
    triggerHaptic('impact');
    onPress(item.id);
  };

  return (
    <Animated.View style={[styles.cardWrapper, animatedStyle]}>
      <TouchableOpacity
        style={[styles.card, isSelected && styles.cardActive]}
        onPress={handlePress}
        activeOpacity={0.88}
      >
        {isSelected && (
          <View style={styles.checkBadge}>
            <Ionicons name="checkmark" size={12} color={THEME.COLORS.textInverse} />
          </View>
        )}
        <View style={[styles.imageStage, isSelected && styles.imageStageActive]}>
          <Image source={item.image} style={styles.icon3D} resizeMode="contain" />
        </View>
        <Text style={[styles.cardLabel, isSelected && styles.cardLabelActive]} numberOfLines={1}>
          {item.label}
        </Text>
      </TouchableOpacity>
    </Animated.View>
  );
};

const RoleSelectorGrid = ({ selectedRole, onSelectRole, showHintBubble, onDismissHint }) => {
  const floatOffset = useSharedValue(0);

  useEffect(() => {
    if (showHintBubble) {
      triggerHaptic('notify');
      floatOffset.value = withSequence(
        withTiming(-5, { duration: 450 }),
        withSpring(0, { damping: 10, stiffness: 180 })
      );
    }
  }, [showHintBubble, floatOffset]);

  const bubbleAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: floatOffset.value }],
  }));

  const activeProfile = PROFILES.find((p) => p.id === selectedRole) || PROFILES[0];

  return (
    <View style={styles.wrapper}>
      <View style={styles.headerRow}>
        <Text style={styles.sectionHeading}>Vous êtes ?</Text>

        {showHintBubble && (
          <Animated.View
            entering={FadeIn.duration(260)}
            exiting={FadeOut.duration(180)}
            style={[styles.hintBubbleContainer, bubbleAnimStyle]}
          >
            <TouchableOpacity
              style={styles.hintBubble}
              onPress={onDismissHint}
              activeOpacity={0.9}
            >
              <Ionicons name="hand-left-outline" size={14} color={THEME.COLORS.textInverse} />
              <Text style={styles.hintBubbleText}>Choisissez votre profil</Text>
              <Ionicons name="close" size={13} color={THEME.COLORS.textInverse} style={styles.hintCloseIcon} />
            </TouchableOpacity>
            <View style={styles.hintPointer} />
          </Animated.View>
        )}
      </View>

      <View style={styles.grid}>
        {PROFILES.map((item) => (
          <ProfileCard
            key={item.id}
            item={item}
            isSelected={selectedRole === item.id}
            onPress={(id) => {
              if (showHintBubble && onDismissHint) onDismissHint();
              onSelectRole(id);
            }}
          />
        ))}
      </View>

      <View style={styles.summaryPill}>
        <View style={styles.summaryDot} />
        <Text style={styles.summaryText} numberOfLines={1}>
          {activeProfile.label} : {activeProfile.subtitle}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: THEME.SPACING.lg,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: THEME.SPACING.sm,
    minHeight: 38,
  },
  sectionHeading: {
    color: THEME.COLORS.textPrimary,
    fontSize: THEME.FONTS.sizes.body,
    fontWeight: THEME.FONTS.weights.bold,
  },
  hintBubbleContainer: {
    alignItems: 'flex-end',
  },
  hintBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: THEME.BORDERS.radius.pill,
    borderWidth: 1.5,
    borderColor: THEME.COLORS.champagneGold,
    gap: 6,
    shadowColor: THEME.PALETTE.pureBlack,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 8,
  },
  hintBubbleText: {
    color: THEME.COLORS.textInverse,
    fontSize: 12,
    fontWeight: THEME.FONTS.weights.bold,
  },
  hintCloseIcon: {
    opacity: 0.75,
    marginLeft: 2,
  },
  hintPointer: {
    width: 10,
    height: 10,
    backgroundColor: THEME.COLORS.primary,
    transform: [{ rotate: '45deg' }],
    marginRight: 22,
    marginTop: -6,
    borderRightWidth: 1.5,
    borderBottomWidth: 1.5,
    borderColor: THEME.COLORS.champagneGold,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: THEME.SPACING.sm,
  },
  cardWrapper: {
    width: '48.5%',
  },
  card: {
    minHeight: 112,
    borderRadius: THEME.BORDERS.radius.lg,
    backgroundColor: THEME.COLORS.glassLight,
    borderWidth: 1,
    borderColor: THEME.COLORS.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: THEME.SPACING.sm,
    paddingHorizontal: THEME.SPACING.xs,
    position: 'relative',
  },
  cardActive: {
    backgroundColor: THEME.COLORS.glassSurface,
    borderColor: THEME.COLORS.primary,
    borderWidth: 1.8,
    shadowColor: THEME.COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 6,
  },
  checkBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: THEME.COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageStage: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  imageStageActive: {
    transform: [{ scale: 1.06 }],
  },
  icon3D: {
    width: 58,
    height: 58,
  },
  cardLabel: {
    color: THEME.COLORS.textSecondary,
    fontSize: THEME.FONTS.sizes.bodySmall,
    fontWeight: THEME.FONTS.weights.semiBold,
  },
  cardLabelActive: {
    color: THEME.COLORS.primary,
    fontWeight: THEME.FONTS.weights.bold,
  },
  summaryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: THEME.COLORS.overlay,
    borderWidth: 1,
    borderColor: THEME.COLORS.border,
    borderRadius: THEME.BORDERS.radius.pill,
    paddingVertical: 8,
    paddingHorizontal: 14,
    marginTop: THEME.SPACING.sm,
    gap: 8,
  },
  summaryDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: THEME.COLORS.primary,
  },
  summaryText: {
    color: THEME.COLORS.textPrimary,
    fontSize: THEME.FONTS.sizes.caption,
    fontWeight: THEME.FONTS.weights.semiBold,
  },
});

export default RoleSelectorGrid;
