// src/components/ui/ShopLocationModal.jsx
// MODALE DE LOCALISATION BOUTIQUE VENDEUR - Carte interactive, Multi-Boutiques/POI & GPS
// CSCSM Level: Bank Grade

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  FlatList,
  Keyboard,
  ScrollView,
  useColorScheme,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useDispatch, useSelector } from 'react-redux';
import * as Location from 'expo-location';

import THEME from '../../theme/theme';
import GlassModal from './GlassModal';
import GlassInput from './GlassInput';
import MapCard from '../map/MapCard';
import MapService from '../../services/mapService';
import { isLocationInMafereZone, MAFERE_CENTER } from '../../utils/mafereZone';
import { updateUserInfo } from '../../store/slices/authSlice';
import { useUpdateShopLocationMutation } from '../../store/api/usersApiSlice';
import { useGetAllPOIsQuery } from '../../store/api/poiApiSlice';
import { showToast, showErrorToast } from '../../store/slices/uiSlice';

const { height: screenHeight } = Dimensions.get('window');

const getPositionWithTimeout = (accuracy, timeoutMs) =>
  Promise.race([
    Location.getCurrentPositionAsync({ accuracy }),
    new Promise((_, reject) => setTimeout(() => reject(new Error('GPS_TIMEOUT')), timeoutMs)),
  ]);

const extractCoordsFromMapEvent = (event) => {
  const raw = event?.geometry?.coordinates || event?.coordinates;
  if (Array.isArray(raw) && raw.length >= 2) {
    const longitude = Number(raw[0]);
    const latitude = Number(raw[1]);
    if (!isNaN(latitude) && !isNaN(longitude)) return { latitude, longitude };
  }
  if (event?.latitude !== undefined && event?.longitude !== undefined) {
    const latitude = Number(event.latitude);
    const longitude = Number(event.longitude);
    if (!isNaN(latitude) && !isNaN(longitude)) return { latitude, longitude };
  }
  return null;
};

const ShopLocationModal = ({ visible, onClose, initialCoords, initialAddress, initialPrecision }) => {
  const dispatch = useDispatch();
  const currentUser = useSelector((state) => state.auth?.user);
  const userPhone = currentUser?.phone;
  const userId = currentUser?._id;
  const isDarkMode = useColorScheme() === 'dark';
  const mapRef = useRef(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  const [selectedCoords, setSelectedCoords] = useState(null);
  const [resolvedAddress, setResolvedAddress] = useState('');
  const [locationPrecision, setLocationPrecision] = useState('');
  const [isResolvingAddress, setIsResolvingAddress] = useState(false);
  const [isLocatingGPS, setIsLocatingGPS] = useState(false);

  const [updateShopLocation, { isLoading: isSaving }] = useUpdateShopLocationMutation();
  const { data: poisResponse } = useGetAllPOIsQuery(undefined, { skip: !visible });

  // Initialisation avec séparation propre de l'adresse de base et de la précision d'étage/repère
  useEffect(() => {
    if (!visible) return;
    const savedPrecision = String(initialPrecision || currentUser?.locationPrecision || '').trim();
    const rawAddr = String(initialAddress || '').trim();
    let baseAddr = rawAddr;
    let derivedPrecision = savedPrecision;

    if (!derivedPrecision && rawAddr.includes(' — ')) {
      const parts = rawAddr.split(' — ');
      baseAddr = parts[0].trim();
      derivedPrecision = parts.slice(1).join(' — ').trim();
    } else if (derivedPrecision && rawAddr.endsWith(` — ${derivedPrecision}`)) {
      baseAddr = rawAddr.slice(0, -(` — ${derivedPrecision}`).length).trim();
    }

    if (initialCoords && initialCoords[0] !== 0 && initialCoords[1] !== 0) {
      setSelectedCoords({ longitude: initialCoords[0], latitude: initialCoords[1] });
      setResolvedAddress(baseAddr || 'Boutique localisée');
    } else {
      setSelectedCoords(null);
      setResolvedAddress('');
    }
    setLocationPrecision(derivedPrecision);
    setSearchQuery('');
    setSuggestions([]);
  }, [visible, initialCoords, initialAddress, initialPrecision, currentUser?.locationPrecision]);

  useEffect(() => {
    if (visible && selectedCoords && mapRef.current) {
      const timer = setTimeout(() => {
        mapRef.current?.animateToRegion(
          { latitude: selectedCoords.latitude, longitude: selectedCoords.longitude },
          800
        );
      }, 450);
      return () => clearTimeout(timer);
    }
  }, [visible, selectedCoords]);

  useEffect(() => {
    if (!searchQuery || searchQuery.trim().length < 2) {
      setSuggestions([]);
      return;
    }

    const delayDebounce = setTimeout(async () => {
      setIsSearching(true);
      try {
        const results = await MapService.searchPlaces(searchQuery);
        const validResults = (results || []).filter(
          (item) =>
            item.latitude &&
            item.longitude &&
            isLocationInMafereZone({ latitude: item.latitude, longitude: item.longitude }, userPhone)
        );
        setSuggestions(validResults);
      } catch (err) {
        console.warn('[ShopLocationModal] Suggestions error:', err);
      } finally {
        setIsSearching(false);
      }
    }, 350);

    return () => clearTimeout(delayDebounce);
  }, [searchQuery, userPhone]);

  // Sélection générique d'un point (carte, marqueur POI/boutique existant, suggestion ou GPS)
  const applyCoordinates = useCallback(async (coords, instantLabel) => {
    setSelectedCoords(coords);
    const fallback = instantLabel || MapService.getFastBaseAddress(coords.latitude, coords.longitude);
    setResolvedAddress(fallback);
    mapRef.current?.animateToRegion?.(coords, 700);

    setIsResolvingAddress(true);
    try {
      const addr = await MapService.getAddressFromCoordinates(coords.latitude, coords.longitude);
      if (addr && addr.trim()) {
        setResolvedAddress(addr);
      }
    } catch (err) {
      console.warn('[ShopLocationModal] Reverse geocode warning:', err);
    } finally {
      setIsResolvingAddress(false);
    }
  }, []);

  const handleSelectSuggestion = useCallback(
    (item) => {
      Keyboard.dismiss();
      setSuggestions([]);
      setSearchQuery('');
      applyCoordinates(
        { latitude: Number(item.latitude), longitude: Number(item.longitude) },
        item.mainText || item.description
      );
    },
    [applyCoordinates]
  );

  // Tapping directement sur la carte (même sur un bâtiment occupé)
  const handleMapPress = useCallback(
    (event) => {
      Keyboard.dismiss();
      const coords = extractCoordsFromMapEvent(event);
      if (!coords) return;
      if (!isLocationInMafereZone(coords, userPhone)) {
        dispatch(
          showErrorToast({
            title: 'Hors Zone',
            message: 'Cet emplacement se trouve en dehors de la zone de service Yély.',
          })
        );
        return;
      }
      applyCoordinates(coords);
    },
    [applyCoordinates, dispatch, userPhone]
  );

  // Tapping un POI (banque, marché) ou une autre boutique partageant le même bâtiment/étage
  const handleMarkerPress = useCallback(
    (poi) => {
      Keyboard.dismiss();
      const lat = Number(poi?.originalLatitude ?? poi?.latitude);
      const lng = Number(poi?.originalLongitude ?? poi?.longitude);
      if (isNaN(lat) || isNaN(lng)) return;

      const coords = { latitude: lat, longitude: lng };
      if (!isLocationInMafereZone(coords, userPhone)) {
        dispatch(
          showErrorToast({
            title: 'Hors Zone',
            message: 'Cet emplacement se trouve en dehors de la zone de service Yély.',
          })
        );
        return;
      }
      const nearLabel = poi?.name ? `Maféré (au niveau de ${poi.name})` : undefined;
      applyCoordinates(coords, nearLabel);
    },
    [applyCoordinates, dispatch, userPhone]
  );

  const handleGPSLocation = async () => {
    setIsLocatingGPS(true);
    try {
      const servicesEnabled = await Location.hasServicesEnabledAsync();
      if (!servicesEnabled) {
        dispatch(
          showToast({
            type: 'warning',
            title: 'GPS désactivé',
            message: 'Veuillez activer la localisation (GPS) dans les paramètres de votre téléphone.',
          })
        );
        return;
      }

      let { status } = await Location.getForegroundPermissionsAsync();
      if (status !== 'granted') {
        const req = await Location.requestForegroundPermissionsAsync();
        status = req.status;
      }
      if (status !== 'granted') {
        dispatch(
          showToast({
            type: 'warning',
            title: 'Permission GPS',
            message: "L'accès à la position a été refusé. Veuillez activer les permissions GPS.",
          })
        );
        return;
      }

      let loc = null;
      try {
        loc = await getPositionWithTimeout(Location.Accuracy.High, 8000);
      } catch {
        try {
          loc = await getPositionWithTimeout(Location.Accuracy.Balanced, 6000);
        } catch {
          try {
            loc = await getPositionWithTimeout(Location.Accuracy.Low, 4000);
          } catch {
            loc = await Location.getLastKnownPositionAsync({ maxAge: 600000 });
          }
        }
      }

      if (!loc?.coords) {
        dispatch(
          showErrorToast({
            title: 'Signal GPS introuvable',
            message: 'Impossible de capter votre position. Touchez la carte ou recherchez un lieu.',
          })
        );
        return;
      }

      const coords = { latitude: loc.coords.latitude, longitude: loc.coords.longitude };
      if (!isLocationInMafereZone(coords, userPhone)) {
        dispatch(
          showErrorToast({
            title: 'Hors Zone',
            message: 'Votre position actuelle se trouve en dehors de la zone de service Yély.',
          })
        );
        return;
      }

      await applyCoordinates(coords);
    } catch (err) {
      console.warn('[ShopLocationModal] GPS error:', err);
      dispatch(
        showErrorToast({
          title: 'Erreur GPS',
          message: 'Impossible de capter le signal GPS. Vérifiez vos paramètres.',
        })
      );
    } finally {
      setIsLocatingGPS(false);
    }
  };

  // Détection purement informative de boutiques ou POI partageant le même bâtiment (<= 40m)
  const sharedLocationNames = useMemo(() => {
    if (!selectedCoords) return [];
    const allPois = poisResponse?.data || [];
    const names = [];
    for (const poi of allPois) {
      if (!poi || poi.isActive === false) continue;
      if (userId && poi.sellerId && String(poi.sellerId) === String(userId)) continue;
      const dist = MapService.calculateDistance(selectedCoords, {
        latitude: Number(poi.latitude),
        longitude: Number(poi.longitude),
      });
      if (dist <= 40 && poi.name) {
        names.push(poi.name);
      }
    }
    return names;
  }, [selectedCoords, poisResponse?.data, userId]);

  const handleConfirm = async () => {
    if (!selectedCoords) return;

    if (!resolvedAddress || resolvedAddress.trim() === '') {
      dispatch(showErrorToast({ message: "Veuillez patienter pendant la résolution de l'adresse." }));
      return;
    }

    try {
      const res = await updateShopLocation({
        coordinates: [selectedCoords.longitude, selectedCoords.latitude],
        address: resolvedAddress.trim(),
        locationPrecision: locationPrecision.trim(),
      }).unwrap();

      onClose();

      setTimeout(() => {
        dispatch(
          updateUserInfo({
            currentLocation: res.data.currentLocation,
            address: res.data.address,
            locationPrecision: res.data.locationPrecision || '',
          })
        );

        dispatch(
          showToast({
            type: 'success',
            title: 'Localisation enregistrée',
            message: "L'emplacement de votre boutique a été défini avec succès.",
          })
        );
      }, 300);
    } catch (error) {
      console.error('[ShopLocationModal] Save error:', error);
      const msg = error.data?.message || 'Erreur lors de la sauvegarde de la localisation.';
      dispatch(showErrorToast({ message: msg }));
    }
  };

  const markers = useMemo(() => {
    if (!selectedCoords) return [];
    return [
      {
        id: 'shop_marker',
        latitude: selectedCoords.latitude,
        longitude: selectedCoords.longitude,
        type: 'destination',
        name: 'Ma boutique',
        icon: 'storefront',
        iconColor: THEME.COLORS.primary,
      },
    ];
  }, [selectedCoords]);

  const modalBgColor = isDarkMode ? THEME.PALETTE.charcoal : THEME.PALETTE.pureWhite;
  const surfaceBoxBg = isDarkMode ? THEME.PALETTE.richBlack : THEME.PALETTE.offWhite;
  const textPrimary = isDarkMode ? THEME.PALETTE.pureWhite : THEME.PALETTE.richBlack;
  const textSecondary = isDarkMode ? THEME.PALETTE.softGray : THEME.PALETTE.charcoal;
  const boxBorder = isDarkMode ? THEME.COLORS.border : THEME.PALETTE.softGray;

  return (
    <GlassModal
      visible={visible}
      onClose={onClose}
      position="center"
      fullWidth={true}
      style={[styles.modalStyle, { backgroundColor: modalBgColor }]}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: textPrimary }]}>Localisation de ma boutique</Text>
          <TouchableOpacity
            onPress={onClose}
            style={[styles.closeBtn, { backgroundColor: surfaceBoxBg, borderColor: boxBorder }]}
          >
            <Ionicons name="close" size={22} color={THEME.COLORS.champagneGold} />
          </TouchableOpacity>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          nestedScrollEnabled={true}
          style={styles.bodyScroll}
        >
          <View style={styles.searchWrapper}>
            <GlassInput
              placeholder="Rechercher un lieu, banque, marché..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              icon="search-outline"
            />
            {isSearching && (
              <ActivityIndicator
                size="small"
                color={THEME.COLORS.champagneGold}
                style={styles.searchLoader}
              />
            )}

            {suggestions.length > 0 && (
              <View style={[styles.suggestionsContainer, { backgroundColor: modalBgColor, borderColor: boxBorder }]}>
                <FlatList
                  data={suggestions}
                  keyExtractor={(item, index) => item.placeId || item.id || String(index)}
                  renderItem={({ item }) => (
                    <TouchableOpacity
                      style={[styles.suggestionItem, { borderBottomColor: boxBorder }]}
                      onPress={() => handleSelectSuggestion(item)}
                    >
                      <Ionicons
                        name="location-outline"
                        size={16}
                        color={THEME.COLORS.champagneGold}
                        style={{ marginRight: 8 }}
                      />
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.suggestionTextMain, { color: textPrimary }]} numberOfLines={1}>
                          {item.mainText}
                        </Text>
                        <Text style={styles.suggestionTextSub} numberOfLines={1}>
                          {item.secondaryText}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  )}
                  keyboardShouldPersistTaps="handled"
                  nestedScrollEnabled={true}
                />
              </View>
            )}
          </View>

          <View style={[styles.recommendationBox, { borderColor: THEME.PALETTE.goldDark }]}>
            <Ionicons name="information-circle" size={17} color={THEME.COLORS.champagneGold} style={styles.infoIcon} />
            <Text style={[styles.recommendationText, { color: textSecondary }]}>
              <Text style={{ fontWeight: 'bold', color: THEME.COLORS.primary }}>Astuce :</Text> Touchez la carte, un lieu existant ou « Ma position actuelle » même si vous partagez le même bâtiment ou étage qu'un autre commerce.
            </Text>
          </View>

          <View style={[styles.mapContainer, { borderColor: boxBorder }]}>
            <MapCard
              ref={mapRef}
              location={selectedCoords || MAFERE_CENTER}
              markers={markers}
              showUserMarker={!selectedCoords}
              showRecenterButton={true}
              mapTopPadding={10}
              mapBottomPadding={10}
              style={styles.map}
              hidePOIs={false}
              showAllPois={true}
              onPress={handleMapPress}
              onMarkerPress={handleMarkerPress}
            />

            {isLocatingGPS && (
              <View style={styles.mapOverlay}>
                <ActivityIndicator size="large" color={THEME.COLORS.champagneGold} />
                <Text style={styles.mapOverlayText}>Acquisition du signal GPS...</Text>
              </View>
            )}
          </View>

          {sharedLocationNames.length > 0 && (
            <View style={[styles.sharedNoticeBox, { backgroundColor: surfaceBoxBg, borderColor: THEME.COLORS.champagneGold }]}>
              <Ionicons name="layers-outline" size={16} color={THEME.COLORS.champagneGold} style={{ marginRight: 8 }} />
              <Text style={[styles.sharedNoticeText, { color: textSecondary }]}>
                Lieu partagé avec {sharedLocationNames.slice(0, 2).join(', ')}. Vous pouvez confirmer ici et ajouter votre étage ou repère ci-dessous pour lever toute ambiguïté.
              </Text>
            </View>
          )}

          <View style={[styles.addressDisplayBox, { backgroundColor: surfaceBoxBg, borderColor: boxBorder }]}>
            <Text style={styles.addressDisplayLabel}>Adresse détectée :</Text>
            {isResolvingAddress ? (
              <View style={styles.loaderRow}>
                <ActivityIndicator size="small" color={THEME.COLORS.champagneGold} />
                <Text style={[styles.loaderRowText, { color: textSecondary }]}>Résolution de l'adresse...</Text>
              </View>
            ) : (
              <Text style={[styles.addressDisplayText, { color: textPrimary }]} numberOfLines={2}>
                {resolvedAddress || 'Touchez la carte ou utilisez votre GPS...'}
              </Text>
            )}
          </View>

          <View style={[styles.precisionBox, { backgroundColor: surfaceBoxBg, borderColor: boxBorder }]}>
            <Text style={styles.addressDisplayLabel}>
              Précision : étage, porte, stand ou repère (optionnel)
            </Text>
            <TextInput
              style={[styles.precisionInput, { color: textPrimary }]}
              placeholder="Ex: 2e étage, porte 4 / au-dessus de la banque"
              placeholderTextColor={THEME.COLORS.textTertiary}
              value={locationPrecision}
              onChangeText={setLocationPrecision}
              maxLength={140}
            />
          </View>
        </ScrollView>

        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={styles.gpsBtn}
            onPress={handleGPSLocation}
            disabled={isLocatingGPS || isSaving}
            activeOpacity={0.8}
          >
            {isLocatingGPS ? (
              <ActivityIndicator size="small" color={THEME.COLORS.champagneGold} style={{ marginRight: 5 }} />
            ) : (
              <Ionicons name="navigate" size={14} color={THEME.COLORS.champagneGold} style={{ marginRight: 4 }} />
            )}
            <Text
              style={styles.gpsBtnText}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.7}
              ellipsizeMode="tail"
            >
              Ma position actuelle
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.confirmBtn,
              (!selectedCoords || isSaving || isResolvingAddress) && styles.confirmBtnDisabled,
            ]}
            onPress={handleConfirm}
            disabled={!selectedCoords || isSaving || isResolvingAddress}
            activeOpacity={0.85}
          >
            {isSaving ? (
              <ActivityIndicator size="small" color={THEME.PALETTE.pureBlack} />
            ) : (
              <>
                <Ionicons name="checkmark-circle" size={16} color={THEME.PALETTE.pureBlack} style={{ marginRight: 6 }} />
                <Text style={styles.confirmBtnText} numberOfLines={1}>Confirmer</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </GlassModal>
  );
};

const styles = StyleSheet.create({
  modalStyle: {
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: THEME.COLORS.champagneGold,
    width: '95%',
    maxWidth: 500,
    padding: 16,
    alignSelf: 'center',
    ...THEME.SHADOWS.strong,
  },
  container: {
    width: '100%',
    maxHeight: screenHeight * 0.84,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  title: {
    fontSize: 16.5,
    fontWeight: '900',
    flex: 1,
  },
  closeBtn: {
    padding: 4,
    borderRadius: 14,
    borderWidth: 1,
  },
  bodyScroll: {
    flexGrow: 0,
  },
  searchWrapper: {
    marginBottom: 8,
    position: 'relative',
    zIndex: 100,
    elevation: 20,
  },
  searchLoader: {
    position: 'absolute',
    right: 14,
    top: 14,
  },
  suggestionsContainer: {
    position: 'absolute',
    top: 50,
    left: 0,
    right: 0,
    borderRadius: 12,
    borderWidth: 1,
    maxHeight: 160,
    overflow: 'hidden',
    elevation: 10,
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: 0.5,
  },
  suggestionTextMain: {
    fontSize: 13,
    fontWeight: '700',
  },
  suggestionTextSub: {
    color: THEME.COLORS.textTertiary,
    fontSize: 10.5,
    marginTop: 1,
  },
  recommendationBox: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 10,
    padding: 8,
    marginBottom: 10,
    alignItems: 'center',
  },
  infoIcon: {
    marginRight: 8,
  },
  recommendationText: {
    fontSize: 11,
    flex: 1,
    lineHeight: 15,
  },
  mapContainer: {
    height: Math.min(220, screenHeight * 0.25),
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    marginBottom: 10,
    position: 'relative',
  },
  map: {
    flex: 1,
  },
  mapOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: THEME.COLORS.overlayDark,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 999,
  },
  mapOverlayText: {
    color: THEME.COLORS.champagneGold,
    marginTop: 10,
    fontSize: 12,
    fontWeight: '700',
  },
  sharedNoticeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    borderWidth: 1,
    padding: 8,
    marginBottom: 8,
  },
  sharedNoticeText: {
    flex: 1,
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '600',
  },
  addressDisplayBox: {
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    marginBottom: 8,
  },
  precisionBox: {
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1,
    marginBottom: 12,
  },
  addressDisplayLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.COLORS.textTertiary,
    marginBottom: 4,
  },
  addressDisplayText: {
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  precisionInput: {
    fontSize: 13,
    paddingVertical: 4,
    fontWeight: '500',
  },
  loaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  loaderRowText: {
    fontSize: 12,
    marginLeft: 6,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    paddingTop: 6,
  },
  gpsBtn: {
    flex: 1,
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: THEME.COLORS.glassSurface,
    borderWidth: 1.5,
    borderColor: THEME.COLORS.champagneGold,
    borderRadius: 14,
    paddingHorizontal: 6,
  },
  gpsBtnText: {
    color: THEME.COLORS.champagneGold,
    fontWeight: '800',
    fontSize: 12,
    textAlign: 'center',
    flexShrink: 1,
  },
  confirmBtn: {
    flex: 1,
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: THEME.COLORS.primary,
    borderRadius: 14,
    paddingHorizontal: 8,
  },
  confirmBtnDisabled: {
    opacity: 0.5,
  },
  confirmBtnText: {
    color: THEME.PALETTE.pureBlack,
    fontWeight: '900',
    fontSize: 13,
    textAlign: 'center',
  },
});

export default ShopLocationModal;
