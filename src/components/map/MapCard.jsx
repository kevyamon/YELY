// src/components/map/MapCard.jsx
// COMPOSANT ORCHESTRATEUR CARTE MOBILE - MAPLIBRE NATIVE
// CSCSM Level: Bank Grade (Avec Cinematic Focus UX)

import { Ionicons } from '@expo/vector-icons';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';

const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
let MapLibreGL = null;
if (!isExpoGo) {
  MapLibreGL = require('@maplibre/maplibre-react-native').default;
}
import { Animated, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import useMapFitter from '../../hooks/useMapFitter';
import usePoiSocketEvents from '../../hooks/usePoiSocketEvents';
import useRouteManager from '../../hooks/useRouteManager';
import { useGetAllPOIsQuery } from '../../store/api/poiApiSlice';
import THEME from '../../theme/theme';
import { MAFERE_CENTER } from '../../utils/mafereZone';
import UniversalIcon from '../ui/UniversalIcon';
import {
  AnimatedDestinationMarker,
  AnimatedPickupMarker,
  PoiMarker,
  SmoothDriverMarker,
  TrackedMarker,
} from './markers/MobileMarkers';
import UserLocationMarker from './markers/UserLocationMarker';

const LOCATIONIQ_KEY = process.env.EXPO_PUBLIC_LOCATIONIQ_TOKEN || 'pk.4e174e5a5b55092ab9d70c29533077b2';
const LIGHT_TILE_URL = `https://tiles.locationiq.com/v3/streets/r/{z}/{x}/{y}.png?key=${LOCATIONIQ_KEY}`;
const DARK_TILE_URL = `https://tiles.locationiq.com/v3/dark/r/{z}/{x}/{y}.png?key=${LOCATIONIQ_KEY}`;

// Algorithme de désambiguïsation géographique & dispersion des boutiques en immeubles
const resolvePoiCollisions = (pois) => {
  if (!pois || pois.length === 0) return [];
  const LAT_LNG_THRESHOLD = 0.0006; // environ 70 mètres

  // 1. Détection des doublons géographiques stricts (Immeubles / Centres commerciaux multi-boutiques)
  const exactLocationBuckets = new Map();
  for (const poi of pois) {
    const lat = Number(poi.latitude);
    const lng = Number(poi.longitude);
    if (isNaN(lat) || isNaN(lng)) continue;

    const locKey = `${Math.round(lat * 4500)}_${Math.round(lng * 4500)}`;
    if (!exactLocationBuckets.has(locKey)) {
      exactLocationBuckets.set(locKey, []);
    }
    exactLocationBuckets.get(locKey).push({ ...poi, originalLatitude: lat, originalLongitude: lng });
  }

  const dispersedPois = [];
  exactLocationBuckets.forEach((bucket) => {
    if (bucket.length === 1) {
      dispersedPois.push(bucket[0]);
    } else {
      // Micro-dispersion radiale (Spiderfy) pour rendre chaque boutique d'un même immeuble sélectionnable
      const count = bucket.length;
      const radiusDeg = 0.00014; // ~15 mètres de décalage
      bucket.forEach((item, index) => {
        const angle = (2 * Math.PI * index) / count;
        item.latitude = Number(item.latitude) + radiusDeg * Math.sin(angle);
        item.longitude = Number(item.longitude) + (radiusDeg / Math.cos((Number(item.latitude) * Math.PI) / 180)) * Math.cos(angle);
        dispersedPois.push(item);
      });
    }
  });

  // 2. Gestion intelligente des labels sans superposition
  const processed = [];
  for (let i = 0; i < dispersedPois.length; i++) {
    const current = dispersedPois[i];
    const curLat = Number(current.latitude);
    const curLng = Number(current.longitude);

    let hasCollision = false;
    for (const p of processed) {
      if (p.showLabel === false) continue;
      const pLat = Number(p.latitude);
      const pLng = Number(p.longitude);

      if (Math.abs(curLat - pLat) < LAT_LNG_THRESHOLD && Math.abs(curLng - pLng) < LAT_LNG_THRESHOLD) {
        hasCollision = true;
        break;
      }
    }
    current.showLabel = !hasCollision;
    processed.push(current);
  }
  return processed;
};

const MapCard = forwardRef(({
  location,
  driverLocation,
  markers = [],
  isDriver = false,
  rideStatus = null,
  showUserMarker = true,
  showRecenterButton = true,
  floating = false,
  mapTopPadding = 140,
  mapBottomPadding = 240,
  onMapReady,
  onPress,
  onLongPress,
  onMarkerPress,
  onRegionDidChange,
  style,
  hidePOIs = false,
  showAllPois = false,
  children,
}, ref) => {
  const cameraRef = useRef(null);
  const [isMapReady, setIsMapReady] = useState(false);

  const [isUserInteracting, setIsUserInteracting] = useState(false);
  const interactionTimeout = useRef(null);

  const buttonOpacity = useRef(new Animated.Value(1)).current;
  const [isButtonActive, setIsButtonActive] = useState(true);
  const buttonSleepTimeout = useRef(null);

  const wakeUpButton = () => {
    setIsButtonActive(true);
    Animated.timing(buttonOpacity, {
      toValue: 1,
      duration: 200,
      useNativeDriver: true,
    }).start();

    clearTimeout(buttonSleepTimeout.current);
    buttonSleepTimeout.current = setTimeout(() => {
      Animated.timing(buttonOpacity, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }).start(() => setIsButtonActive(false));
    }, 10000); 
  };

  useEffect(() => {
    wakeUpButton();
    return () => clearTimeout(buttonSleepTimeout.current);
  }, []);

  const isMapDark = false; 
  const mapBackgroundColor = '#FAFAFA';

  const safeLocation = location?.latitude && location?.longitude ? location : MAFERE_CENTER;
  const { visibleRoutePoints } = useRouteManager(location, driverLocation, markers);

  const routeCoordinates = visibleRoutePoints.map(p => [p.longitude, p.latitude]);
  
  const safeRouteCoordinates = routeCoordinates
    .filter(p => p && p.length === 2 && !isNaN(parseFloat(p[0])) && !isNaN(parseFloat(p[1])))
    .map(p => [parseFloat(p[0]), parseFloat(p[1])])
    .reduce((acc, current) => {
       if (acc.length === 0) return [current];
       const prev = acc[acc.length - 1];
       if (prev[0] !== current[0] || prev[1] !== current[1]) {
           acc.push(current);
       }
       return acc;
    }, []);

  const isRouteValid = safeRouteCoordinates.length > 1;

  const routeDrawTimestampRef = useRef(0);
  const prevRouteValidRef = useRef(false);

  useEffect(() => {
    if (isRouteValid && !prevRouteValidRef.current) {
      setIsUserInteracting(false);
      routeDrawTimestampRef.current = Date.now();
    }
    prevRouteValidRef.current = isRouteValid;
  }, [isRouteValid]);

  usePoiSocketEvents(hidePOIs);
  const { data: poiResponse } = useGetAllPOIsQuery(undefined, { skip: hidePOIs });
  const mapPOIs = hidePOIs ? [] : (poiResponse?.data || []);

  const handleMapInteraction = (e) => {
    const isHumanInteraction = e?.properties?.isUserInteraction === true || e?.isUserInteraction === true;
    if (isHumanInteraction) {
      wakeUpButton();
      setIsUserInteracting(true);
      clearTimeout(interactionTimeout.current);
      interactionTimeout.current = setTimeout(() => {
        setIsUserInteracting(false);
      }, 2500);
    }
  };

  useMapFitter({
    isMapReady,
    cameraRef,
    location,
    driverLocation,
    markers,
    routePoints: visibleRoutePoints,
    mapTopPadding,
    mapBottomPadding,
    isUserInteracting,
    rideStatus,
  });

  const isOngoingRide = rideStatus === 'in_progress' || rideStatus === 'ongoing';
  const destMarker = markers.find((m) => m.type === 'destination');
  const isDestMode = !isOngoingRide && !isDriver && !!destMarker;

  const handleRecenter = () => {
    wakeUpButton();
    setIsUserInteracting(false);
    if (!isMapReady || !cameraRef.current) return;

    if (isDestMode && destMarker?.latitude && destMarker?.longitude && safeLocation?.latitude) {
      const coords = visibleRoutePoints.length >= 2
        ? visibleRoutePoints
        : [safeLocation, { latitude: Number(destMarker.latitude), longitude: Number(destMarker.longitude) }];
      
      const lats = coords.map((c) => Number(c.latitude)).filter((n) => !isNaN(n));
      const lngs = coords.map((c) => Number(c.longitude)).filter((n) => !isNaN(n));
      if (lats.length >= 2 && lngs.length >= 2) {
        cameraRef.current.setCamera({
          bounds: {
            ne: [Math.max(...lngs) + 0.003, Math.max(...lats) + 0.003],
            sw: [Math.min(...lngs) - 0.003, Math.min(...lats) - 0.003],
            paddingTop: Math.max(Number(mapTopPadding) || 120, 130),
            paddingBottom: Math.max(Number(mapBottomPadding) || 240, 370),
            paddingLeft: 35,
            paddingRight: 35,
          },
          pitch: 0,
          animationDuration: 600,
        });
        return;
      }
    }

    if (safeLocation?.latitude && safeLocation?.longitude) {
      cameraRef.current.setCamera({
        centerCoordinate: [safeLocation.longitude, safeLocation.latitude],
        zoomLevel: 15,
        padding: {
          paddingTop: mapTopPadding + 20,
          paddingBottom: mapBottomPadding + 20,
          paddingLeft: 0,
          paddingRight: 0,
        },
        animationDuration: 600,
      });
    }
  };

  useImperativeHandle(ref, () => ({
    animateToRegion: (region, duration = 600) => {
      if (isMapReady && cameraRef.current) {
        cameraRef.current.setCamera({
          centerCoordinate: [region.longitude, region.latitude],
          animationDuration: duration,
        });
      }
    },
    fitToCoordinates: () => {},
    centerOnUser: handleRecenter,
  }));

  const isCinematicMode = hidePOIs || isRouteValid || rideStatus !== null;
  // Décluttering : Seules les vraies boutiques marchandes ont un marqueur superposé
  const partnerShops = showAllPois
    ? mapPOIs.filter(Boolean)
    : mapPOIs.filter(poi => poi && (poi.type === 'SHOP' || poi.sellerId || poi.isShop === true));
  const visiblePOIs = isCinematicMode ? [] : resolvePoiCollisions(partnerShops);
  
  const displayUserMarker = showUserMarker && !isOngoingRide && location && location.latitude && !isDriver;
  const actualDriverLocation = isDriver ? safeLocation : driverLocation;

  const handleMapReady = () => {
    setIsMapReady(true);
    if (onMapReady) onMapReady();
  };

  const handleNativeLongPress = (e) => {
    if (!onLongPress) return;
    const coords = e?.geometry?.coordinates || e?.coordinates;
    if (coords && coords.length >= 2) {
      onLongPress({
        latitude: parseFloat(coords[1]),
        longitude: parseFloat(coords[0]),
      });
    }
  };

  if (isExpoGo) {
    return (
      <View style={[styles.container, floating && styles.floating, style, { backgroundColor: THEME.COLORS.glassDark, justifyContent: 'center', alignItems: 'center' }]}>
        <Ionicons name="map-outline" size={64} color={THEME.COLORS.champagneGold} />
        <Text style={{ color: THEME.COLORS.textSecondary, marginTop: 16, textAlign: 'center', paddingHorizontal: 20 }}>
          Carte désactivée dans Expo Go.{'\n'}
          Mode Développement
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, floating && styles.floating, style, { backgroundColor: mapBackgroundColor }]}>
      <View style={[styles.mapClip, !floating && styles.mapClipEdge, { backgroundColor: mapBackgroundColor }]}>
        
        <MapLibreGL.MapView
          style={styles.map}
          compassEnabled={false}
          logoEnabled={false}
          attributionEnabled={false}
          pitchEnabled={true}
          rotateEnabled={true}
          scrollEnabled={true}
          zoomEnabled={true}
          onDidFinishLoadingMap={handleMapReady}
          onRegionWillChange={handleMapInteraction}
          onRegionDidChange={onRegionDidChange}
          onPress={onPress}
          onLongPress={handleNativeLongPress}
          styleJSON={JSON.stringify({ version: 8, sources: {}, layers: [] })}
        >
          <MapLibreGL.Camera
            ref={cameraRef}
            defaultSettings={{
              centerCoordinate: [safeLocation.longitude, safeLocation.latitude],
              zoomLevel: 14,
            }}
          />

          <MapLibreGL.RasterSource
            id="cartodb-source"
            tileUrlTemplates={[isMapDark ? DARK_TILE_URL : LIGHT_TILE_URL]}
            tileSize={256}
          >
            <MapLibreGL.RasterLayer
              id="cartodb-layer"
              sourceID="cartodb-source"
            />
          </MapLibreGL.RasterSource>

          {isRouteValid && (
            <MapLibreGL.ShapeSource
              id="route-source"
              shape={{
                type: 'FeatureCollection',
                features: [{
                  type: 'Feature',
                  properties: {},
                  geometry: {
                    type: 'LineString',
                    coordinates: safeRouteCoordinates,
                  },
                }],
              }}
            >
              <MapLibreGL.LineLayer
                id="route-layer"
                style={{
                  lineColor: THEME.COLORS.champagneGold,
                  lineWidth: 4,
                  lineJoin: 'round',
                  lineCap: 'round',
                }}
              />
            </MapLibreGL.ShapeSource>
          )}

          {visiblePOIs.map((poi) => (
            <PoiMarker
              key={`map-poi-${poi._id || poi.id}-${poi.name}-${poi.latitude}-${poi.longitude}`}
              coordinate={{ latitude: poi.latitude, longitude: poi.longitude }}
              name={poi.name}
              icon={poi.icon}
              color={poi.iconColor}
              showLabel={poi.showLabel}
              onPress={() => onMarkerPress?.(poi)}
            />
          ))}

          {displayUserMarker && (
            <UserLocationMarker coordinate={safeLocation} />
          )}

          {actualDriverLocation && !isNaN(Number(actualDriverLocation.latitude)) && !isNaN(Number(actualDriverLocation.longitude)) && (
            <SmoothDriverMarker
              coordinate={{ latitude: Number(actualDriverLocation.latitude), longitude: Number(actualDriverLocation.longitude) }}
              heading={Number(actualDriverLocation.heading) || 0}
            />
          )}

          {markers.map((marker, index) => {
            const mLat = Number(marker.latitude);
            const mLng = Number(marker.longitude);
            if (isNaN(mLat) || isNaN(mLng) || !marker.latitude || !marker.longitude) return null;

            if (marker.type === 'pickup') {
              if (isDriver) {
                return (
                  <TrackedMarker
                    identifier="pickup_loc"
                    key={marker.id || `marker-${index}`}
                    coordinate={{ latitude: marker.latitude, longitude: marker.longitude }}
                    zIndex={120}
                  >
                    <AnimatedPickupMarker color={marker.iconColor || THEME.COLORS.info || '#2196F3'} />
                  </TrackedMarker>
                );
              }
              return null;
            }

            if (marker.type === 'destination') {
              if (isOngoingRide) {
                return (
                  <TrackedMarker
                    identifier="dest_loc"
                    key={marker.id || `marker-${index}`}
                    coordinate={{ latitude: marker.latitude, longitude: marker.longitude }}
                    zIndex={110}
                  >
                    <AnimatedDestinationMarker color={marker.iconColor || THEME.COLORS.danger} />
                  </TrackedMarker>
                );
              } else {
                return (
                  <PoiMarker
                    key={marker.id || `marker-${index}`}
                    coordinate={{ latitude: marker.latitude, longitude: marker.longitude }}
                    name={marker.name || "Destination"}
                    icon={marker.icon || "Ionicons/location"} 
                    color={marker.iconColor || THEME.COLORS.danger} 
                    onPress={() => onMarkerPress?.(marker)}
                  />
                );
              }
            }

            if (marker.type === 'pickup_origin') return null;

            return (
              <TrackedMarker
                key={marker.id || `marker-${index}`}
                coordinate={{ latitude: marker.latitude, longitude: marker.longitude }}
                zIndex={90}
              >
                <TouchableOpacity activeOpacity={0.8} onPress={() => onMarkerPress?.(marker)} style={styles.customMarkerWrapper}>
                  {marker.customView || (
                    <View style={[styles.defaultMarker, marker.style]}>
                      <UniversalIcon
                        iconString={marker.icon || 'Ionicons/location'}
                        size={marker.iconSize || 20}
                        color={marker.iconColor || THEME.COLORS.champagneGold}
                      />
                    </View>
                  )}
                  {marker.name && (
                    <Text style={styles.markerLabel}>{marker.name}</Text>
                  )}
                </TouchableOpacity>
              </TrackedMarker>
            );
          })}

          {children}
        </MapLibreGL.MapView>
      </View>

      {showRecenterButton && (
        <Animated.View 
          style={[styles.recenterButtonWrapper, { bottom: mapBottomPadding + 16, opacity: buttonOpacity }]}
          pointerEvents={isButtonActive ? 'auto' : 'none'}
        >
          <TouchableOpacity
            style={styles.recenterButton}
            activeOpacity={0.8}
            onPress={handleRecenter}
          >
            <Ionicons name="locate-outline" size={24} color={THEME.COLORS.champagneGold} />
          </TouchableOpacity>
        </Animated.View>
      )}
    </View>
  );
});

MapCard.displayName = 'MapCard';

const styles = StyleSheet.create({
  container: { flex: 1, position: 'relative' },
  floating: { marginHorizontal: THEME.SPACING.md, marginVertical: THEME.SPACING.sm, borderRadius: THEME.BORDERS.radius.xxl, borderWidth: THEME.BORDERS.width.thin, borderColor: THEME.COLORS.glassBorder, overflow: 'hidden', ...THEME.SHADOWS.medium },
  mapClip: { ...StyleSheet.absoluteFillObject, borderRadius: THEME.BORDERS.radius.xxl, overflow: 'hidden', zIndex: 1 },
  mapClipEdge: { borderRadius: 0 },
  map: { flex: 1 },
  customMarkerWrapper: { alignItems: 'center', justifyContent: 'center' },
  defaultMarker: { width: 36, height: 36, borderRadius: 18, backgroundColor: THEME.COLORS.glassDark, justifyContent: 'center', alignItems: 'center', borderWidth: THEME.BORDERS.width.thin, borderColor: THEME.COLORS.glassBorder },
  markerLabel: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 11, backgroundColor: 'rgba(18, 20, 24, 0.75)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, overflow: 'hidden', marginTop: 4, textAlign: 'center' },
  recenterButtonWrapper: { position: 'absolute', right: THEME.SPACING.lg, zIndex: 999, elevation: 999 },
  recenterButton: { width: 52, height: 52, borderRadius: 26, backgroundColor: THEME.COLORS.glassDark, justifyContent: 'center', alignItems: 'center', borderWidth: 1.5, borderColor: THEME.COLORS.champagneGold },
});

const arePropsEqual = (prevProps, nextProps) => {
  const isSameLocation = (loc1, loc2) => {
    if (!loc1 && !loc2) return true;
    if (!loc1 || !loc2) return false;
    return loc1.latitude?.toFixed(4) === loc2.latitude?.toFixed(4) && 
           loc1.longitude?.toFixed(4) === loc2.longitude?.toFixed(4);
  };

  const areMarkersEqual = (m1 = [], m2 = []) => {
    if (!m1 && !m2) return true;
    if (!m1 || !m2 || m1.length !== m2.length) return false;
    for (let i = 0; i < m1.length; i++) {
      if (
        m1[i]?.type !== m2[i]?.type ||
        m1[i]?.latitude?.toFixed(4) !== m2[i]?.latitude?.toFixed(4) ||
        m1[i]?.longitude?.toFixed(4) !== m2[i]?.longitude?.toFixed(4)
      ) {
        return false;
      }
    }
    return true;
  };

  return (
    isSameLocation(prevProps.location, nextProps.location) &&
    isSameLocation(prevProps.driverLocation, nextProps.driverLocation) &&
    areMarkersEqual(prevProps.markers, nextProps.markers) &&
    prevProps.mapBottomPadding === nextProps.mapBottomPadding &&
    prevProps.mapTopPadding === nextProps.mapTopPadding &&
    prevProps.showUserMarker === nextProps.showUserMarker &&
    prevProps.isDriver === nextProps.isDriver &&
    prevProps.rideStatus === nextProps.rideStatus &&
    prevProps.hidePOIs === nextProps.hidePOIs &&
    prevProps.showAllPois === nextProps.showAllPois &&
    prevProps.onPress === nextProps.onPress &&
    prevProps.onMarkerPress === nextProps.onMarkerPress
  );
};

export default React.memo(MapCard, arePropsEqual);