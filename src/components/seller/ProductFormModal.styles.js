// src/components/seller/ProductFormModal.styles.js
// STYLES TIROIR AJOUT / ÉDITION ARTICLE - Zero couleurs hex en dur

import { StyleSheet } from 'react-native';
import THEME from '../../theme/theme';

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: THEME.COLORS.overlayDark,
    justifyContent: 'flex-end',
  },
  iosAvoid: {
    width: '100%',
    justifyContent: 'flex-end',
  },
  sheet: {
    width: '100%',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: THEME.SPACING.md,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: THEME.FONTS.sizes.h3,
    fontWeight: THEME.FONTS.weights.bold,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    width: '100%',
  },
  scrollContent: {
    width: '100%',
    paddingTop: THEME.SPACING.md,
    paddingBottom: THEME.SPACING.lg,
  },
  formGroup: {
    width: '100%',
    marginBottom: THEME.SPACING.md,
  },
  label: {
    marginBottom: 8,
    fontSize: 13.5,
    fontWeight: '700',
  },
  subLabel: {
    fontSize: 11,
    fontWeight: '400',
    color: THEME.COLORS.textTertiary,
  },
  imagesGrid: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  imageWrapper: {
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  gridImage: {
    width: '100%',
    height: '100%',
  },
  removeImageBtn: {
    position: 'absolute',
    top: 3,
    right: 3,
    zIndex: 5,
  },
  addImageCard: {
    borderRadius: 12,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
  },
  addImageText: {
    color: THEME.COLORS.primary,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 4,
  },
  searchCatWrapper: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 10,
    paddingHorizontal: 12,
  },
  searchCatIcon: {
    marginRight: 8,
  },
  searchCatInput: {
    flex: 1,
    fontSize: 13.5,
    paddingVertical: 10,
  },
  clearSearchCatBtn: {
    padding: 4,
  },
  catScroll: {
    gap: 8,
    paddingBottom: 4,
  },
  catPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  catPillActive: {
    backgroundColor: THEME.COLORS.primary,
    borderColor: THEME.COLORS.primary,
  },
  catPillText: {
    color: THEME.COLORS.textTertiary,
    fontSize: 12.5,
    fontWeight: '600',
  },
  catPillTextActive: {
    color: THEME.PALETTE.pureBlack,
    fontWeight: '800',
  },
  noCatText: {
    color: THEME.COLORS.textTertiary,
    fontSize: 12,
    fontStyle: 'italic',
    paddingVertical: 8,
  },
  input: {
    width: '100%',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    fontSize: 14.5,
  },
  textArea: {
    minHeight: 92,
    textAlignVertical: 'top',
  },
  footer: {
    width: '100%',
    paddingHorizontal: 18,
    paddingTop: THEME.SPACING.md,
    borderTopWidth: 1,
  },
  submitBtn: {
    width: '100%',
    backgroundColor: THEME.COLORS.primary,
    paddingVertical: 15,
    borderRadius: THEME.BORDERS.radius.pill,
    alignItems: 'center',
    ...THEME.SHADOWS.gold,
  },
  submitBtnDisabled: {
    opacity: 0.6,
  },
  submitBtnText: {
    color: THEME.PALETTE.pureBlack,
    fontWeight: '900',
    fontSize: 14,
    letterSpacing: 0.8,
  },
});

export default styles;
