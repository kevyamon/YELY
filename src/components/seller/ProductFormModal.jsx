// src/components/seller/ProductFormModal.jsx
// FORMULAIRE TIROIR AJOUT / ÉDITION ARTICLE - Pleine largeur & Gestion clavier fiable
// CSCSM Level: Bank Grade (< 395 lignes, Sans Emojis, Sans Couleur Hex en dur)

import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  useColorScheme,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import THEME from '../../theme/theme';
import styles from './ProductFormModal.styles';

const ProductFormModal = ({
  visible,
  editingProduct,
  form,
  setForm,
  categories,
  catSearch,
  setCatSearch,
  onPickImage,
  onRemoveImage,
  onSubmit,
  onClose,
  isSubmitting,
}) => {
  const isDark = useColorScheme() === 'dark';
  const insets = useSafeAreaInsets();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();

  const scrollRef = useRef(null);
  const fieldOffsets = useRef({});
  const scrollTimerRef = useRef(null);

  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [backdropHeight, setBackdropHeight] = useState(0);

  useEffect(() => {
    if (!visible) {
      setKeyboardHeight(0);
      return;
    }

    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, (e) => {
      setKeyboardHeight(e?.endCoordinates?.height || 0);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
      if (scrollTimerRef.current) clearTimeout(scrollTimerRef.current);
    };
  }, [visible]);

  const scrollFieldIntoView = (fieldKey) => {
    if (scrollTimerRef.current) clearTimeout(scrollTimerRef.current);
    scrollTimerRef.current = setTimeout(() => {
      const y = fieldOffsets.current[fieldKey];
      if (typeof y === 'number' && scrollRef.current) {
        scrollRef.current.scrollTo({ y: Math.max(0, y - 14), animated: true });
      }
    }, 150);
  };

  // Largeur exacte des vignettes photo sans jamais dépasser le bord droit
  const horizontalPad = 18;
  const gridGap = 10;
  const availableGridWidth = Math.max(240, windowWidth - horizontalPad * 2);
  const photoTileSize = Math.floor((availableGridWidth - gridGap * 2) / 3);

  // Adaptation automatique au clavier sur Android (sans double décalage)
  const nativeShrink = backdropHeight > 0 ? Math.max(0, windowHeight - backdropHeight) : 0;
  const androidKbPadding =
    Platform.OS === 'android' ? Math.max(0, keyboardHeight - nativeShrink) : 0;
  const effectiveAreaHeight =
    (backdropHeight > 0 ? backdropHeight : windowHeight) - androidKbPadding;
  const sheetMaxHeight = Math.max(300, Math.round(effectiveAreaHeight * 0.9));

  const sheetBg = isDark ? THEME.PALETTE.charcoal : THEME.PALETTE.pureWhite;
  const sheetBorder = isDark ? THEME.COLORS.border : THEME.PALETTE.softGray;
  const inputBg = isDark ? THEME.PALETTE.richBlack : THEME.PALETTE.offWhite;
  const textPrimary = isDark ? THEME.PALETTE.pureWhite : THEME.PALETTE.richBlack;
  const textSecondary = isDark ? THEME.PALETTE.softGray : THEME.PALETTE.charcoal;
  const placeholderColor = THEME.COLORS.textTertiary;
  const closeBg = isDark ? THEME.COLORS.overlay : THEME.PALETTE.softGray;

  const filteredCategories = categories.filter((cat) =>
    cat.label.toLowerCase().includes(catSearch.toLowerCase())
  );

  const sheetContent = (
    <View
      style={[
        styles.sheet,
        {
          backgroundColor: sheetBg,
          borderColor: sheetBorder,
          maxHeight: sheetMaxHeight,
        },
      ]}
    >
      <View style={[styles.header, { borderBottomColor: sheetBorder }]}>
        <Text style={[styles.headerTitle, { color: textPrimary }]}>
          {editingProduct ? 'Modifier le produit' : 'Nouveau produit'}
        </Text>
        <TouchableOpacity
          onPress={onClose}
          style={[styles.closeBtn, { backgroundColor: closeBg }]}
          activeOpacity={0.75}
        >
          <Ionicons name="close" size={20} color={textPrimary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        ref={scrollRef}
        style={styles.scrollView}
        contentContainerStyle={[styles.scrollContent, { paddingHorizontal: horizontalPad }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
      >
        <View style={styles.formGroup}>
          <Text style={[styles.label, { color: textSecondary }]}>
            Photos du produit * <Text style={styles.subLabel}>(au moins 1 obligatoire)</Text>
          </Text>
          <View style={[styles.imagesGrid, { gap: gridGap }]}>
            {form.images.map((img, index) => (
              <View
                key={`${img.uri}-${index}`}
                style={[
                  styles.imageWrapper,
                  { width: photoTileSize, height: photoTileSize, backgroundColor: inputBg },
                ]}
              >
                <Image source={{ uri: img.uri }} style={styles.gridImage} />
                <TouchableOpacity
                  style={styles.removeImageBtn}
                  onPress={() => onRemoveImage(index)}
                >
                  <MaterialCommunityIcons
                    name="close-circle"
                    size={22}
                    color={THEME.COLORS.danger}
                  />
                </TouchableOpacity>
              </View>
            ))}

            {form.images.length < 10 && (
              <TouchableOpacity
                style={[
                  styles.addImageCard,
                  {
                    width: photoTileSize,
                    height: photoTileSize,
                    borderColor: THEME.COLORS.primary,
                    backgroundColor: inputBg,
                  },
                ]}
                onPress={onPickImage}
                activeOpacity={0.8}
              >
                <MaterialCommunityIcons
                  name="camera-plus"
                  size={28}
                  color={THEME.COLORS.primary}
                />
                <Text style={styles.addImageText}>{form.images.length}/10</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        <View
          style={styles.formGroup}
          onLayout={(e) => {
            fieldOffsets.current.category = e.nativeEvent.layout.y;
          }}
        >
          <Text style={[styles.label, { color: textSecondary }]}>Catégorie *</Text>

          <View
            style={[
              styles.searchCatWrapper,
              { backgroundColor: inputBg, borderColor: sheetBorder },
            ]}
          >
            <MaterialCommunityIcons
              name="magnify"
              size={18}
              color={placeholderColor}
              style={styles.searchCatIcon}
            />
            <TextInput
              style={[styles.searchCatInput, { color: textPrimary }]}
              placeholder="Rechercher une catégorie..."
              placeholderTextColor={placeholderColor}
              value={catSearch}
              onChangeText={setCatSearch}
              onFocus={() => scrollFieldIntoView('category')}
            />
            {catSearch !== '' && (
              <TouchableOpacity onPress={() => setCatSearch('')} style={styles.clearSearchCatBtn}>
                <MaterialCommunityIcons name="close-circle" size={16} color={placeholderColor} />
              </TouchableOpacity>
            )}
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.catScroll}
            keyboardShouldPersistTaps="handled"
          >
            {filteredCategories.map((cat) => {
              const isSelected = form.category === cat.value;
              return (
                <TouchableOpacity
                  key={cat.value}
                  style={[
                    styles.catPill,
                    { backgroundColor: inputBg, borderColor: sheetBorder },
                    isSelected && styles.catPillActive,
                  ]}
                  onPress={() => setForm({ ...form, category: cat.value })}
                >
                  <Text style={[styles.catPillText, isSelected && styles.catPillTextActive]}>
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
            {filteredCategories.length === 0 && (
              <Text style={styles.noCatText}>Aucune catégorie trouvée</Text>
            )}
          </ScrollView>
        </View>

        <View
          style={styles.formGroup}
          onLayout={(e) => {
            fieldOffsets.current.name = e.nativeEvent.layout.y;
          }}
        >
          <Text style={[styles.label, { color: textSecondary }]}>Nom du produit *</Text>
          <TextInput
            style={[styles.input, { backgroundColor: inputBg, borderColor: sheetBorder, color: textPrimary }]}
            placeholder="Ex: Burger Spécial"
            placeholderTextColor={placeholderColor}
            value={form.name}
            onChangeText={(t) => setForm({ ...form, name: t })}
            onFocus={() => scrollFieldIntoView('name')}
          />
        </View>

        <View
          style={styles.formGroup}
          onLayout={(e) => {
            fieldOffsets.current.price = e.nativeEvent.layout.y;
          }}
        >
          <Text style={[styles.label, { color: textSecondary }]}>Prix (FCFA) *</Text>
          <TextInput
            style={[styles.input, { backgroundColor: inputBg, borderColor: sheetBorder, color: textPrimary }]}
            placeholder="Ex: 2500"
            placeholderTextColor={placeholderColor}
            keyboardType="numeric"
            value={form.price}
            onChangeText={(t) => setForm({ ...form, price: t })}
            onFocus={() => scrollFieldIntoView('price')}
          />
        </View>

        {form.category !== 'Food' && (
          <View
            style={styles.formGroup}
            onLayout={(e) => {
              fieldOffsets.current.stockCount = e.nativeEvent.layout.y;
            }}
          >
            <Text style={[styles.label, { color: textSecondary }]}>Quantité en stock *</Text>
            <TextInput
              style={[styles.input, { backgroundColor: inputBg, borderColor: sheetBorder, color: textPrimary }]}
              placeholder="Ex: 50"
              placeholderTextColor={placeholderColor}
              keyboardType="numeric"
              value={form.stockCount}
              onChangeText={(t) => setForm({ ...form, stockCount: t })}
              onFocus={() => scrollFieldIntoView('stockCount')}
            />
          </View>
        )}

        <View
          style={styles.formGroup}
          onLayout={(e) => {
            fieldOffsets.current.description = e.nativeEvent.layout.y;
          }}
        >
          <Text style={[styles.label, { color: textSecondary }]}>Description</Text>
          <TextInput
            style={[
              styles.input,
              styles.textArea,
              { backgroundColor: inputBg, borderColor: sheetBorder, color: textPrimary },
            ]}
            placeholder="Détails du produit..."
            placeholderTextColor={placeholderColor}
            multiline
            numberOfLines={3}
            value={form.description}
            onChangeText={(t) => setForm({ ...form, description: t })}
            onFocus={() => scrollFieldIntoView('description')}
          />
        </View>
      </ScrollView>

      <View
        style={[
          styles.footer,
          {
            borderTopColor: sheetBorder,
            paddingBottom: Math.max(insets.bottom, THEME.SPACING.md),
          },
        ]}
      >
        <TouchableOpacity
          style={[styles.submitBtn, isSubmitting && styles.submitBtnDisabled]}
          onPress={onSubmit}
          disabled={isSubmitting}
          activeOpacity={0.85}
        >
          {isSubmitting ? (
            <ActivityIndicator color={THEME.PALETTE.pureBlack} />
          ) : (
            <Text style={styles.submitBtnText}>
              {editingProduct ? 'METTRE À JOUR' : 'PUBLIER LE PRODUIT'}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View
        style={[styles.backdrop, { paddingBottom: androidKbPadding }]}
        onLayout={(e) => setBackdropHeight(e.nativeEvent.layout.height)}
      >
        {Platform.OS === 'ios' ? (
          <KeyboardAvoidingView behavior="padding" style={styles.iosAvoid}>
            {sheetContent}
          </KeyboardAvoidingView>
        ) : (
          sheetContent
        )}
      </View>
    </Modal>
  );
};

export default ProductFormModal;
