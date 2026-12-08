// src/components/auth/RegistrationProgressBar.jsx
// JAUGE DE PROGRESSION INSCRIPTION - 3 etapes visuelles dorees
// CSCSM Level: Bank Grade (< 75 lignes, Zero Couleur Brute, Zero Emoji)

import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import THEME from '../../theme/theme';

const STEPS = ['Profil', 'Coordonnées', 'Sécurité'];

const RegistrationProgressBar = ({ currentStep = 1 }) => {
  const clampedStep = Math.max(1, Math.min(3, currentStep));
  const progressWidth = useSharedValue((clampedStep / 3) * 100);

  useEffect(() => {
    progressWidth.value = withTiming((clampedStep / 3) * 100, { duration: 280 });
  }, [clampedStep, progressWidth]);

  const animatedFill = useAnimatedStyle(() => ({
    width: `${progressWidth.value}%`,
  }));

  return (
    <View style={styles.container}>
      <View style={styles.labelsRow}>
        {STEPS.map((label, idx) => {
          const stepNumber = idx + 1;
          const isReached = clampedStep >= stepNumber;
          return (
            <Text
              key={label}
              style={[styles.stepLabel, isReached && styles.stepLabelActive]}
            >
              {label}
            </Text>
          );
        })}
      </View>
      <View style={styles.track}>
        <Animated.View style={[styles.fill, animatedFill]} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: THEME.SPACING.md,
  },
  labelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  stepLabel: {
    fontSize: 11,
    color: THEME.COLORS.textTertiary,
    fontWeight: THEME.FONTS.weights.medium,
  },
  stepLabelActive: {
    color: THEME.COLORS.primary,
    fontWeight: THEME.FONTS.weights.bold,
  },
  track: {
    height: 4,
    width: '100%',
    borderRadius: 2,
    backgroundColor: THEME.COLORS.glassBorder,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 2,
    backgroundColor: THEME.COLORS.primary,
  },
});

export default RegistrationProgressBar;
