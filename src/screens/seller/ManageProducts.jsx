// src/screens/seller/ManageProducts.jsx
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import React, { useState, useRef } from 'react';
import ScrollToTopButton from '../../components/admin/ScrollToTopButton';
import { 
  ActivityIndicator, 
  Alert, 
  FlatList, 
  Image, 
  Platform, 
  StyleSheet, 
  Text, 
  TouchableOpacity, 
  View,
  StatusBar,
  useColorScheme
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { 
  useCreateProductMutation, 
  useDeleteProductMutation, 
  useGetMyProductsQuery, 
  useUpdateProductMutation,
  useToggleSoldOutMutation
} from '../../store/api/marketplaceApiSlice';
import { showToast, showErrorToast } from '../../store/slices/uiSlice';
import useMarketplaceSocketEvents from '../../hooks/useMarketplaceSocketEvents';
import ConfirmModal from '../../components/ui/ConfirmModal';
import GlassModal from '../../components/ui/GlassModal';
import ProductFormModal from '../../components/seller/ProductFormModal';
import { useDispatch, useSelector } from 'react-redux';
import { selectCurrentUser } from '../../store/slices/authSlice';
import THEME from '../../theme/theme';

const ManageProducts = ({ navigation }) => {
  const colorScheme = useColorScheme();
  const isDarkMode = colorScheme === 'dark';
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch();
  const currentUser = useSelector(selectCurrentUser);
  useMarketplaceSocketEvents();
  const { data: productsData, isLoading, refetch } = useGetMyProductsQuery();
  const [createProduct, { isLoading: isCreating }] = useCreateProductMutation();
  const [updateProduct, { isLoading: isUpdating }] = useUpdateProductMutation();
  const [deleteProduct] = useDeleteProductMutation();
  const [toggleSoldOut] = useToggleSoldOutMutation();
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [productToDelete, setProductToDelete] = useState(null);

  const [showScrollTop, setShowScrollTop] = useState(false);
  const listRef = useRef(null);

  const handleScroll = (event) => {
    setShowScrollTop(event.nativeEvent.contentOffset.y > 150);
  };

  const scrollToTop = () => {
    listRef.current?.scrollToOffset({ offset: 0, animated: true });
  };

  const [modalVisible, setModalVisible] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [catSearch, setCatSearch] = useState('');
  const [validationModalVisible, setValidationModalVisible] = useState(false);
  const [validationErrors, setValidationErrors] = useState([]);
  const [form, setForm] = useState({
    name: '',
    description: '',
    price: '',
    category: '', // Vierge au départ
    images: [], // Tableau d'images
    stockCount: '', // Stock initial pour les catégories concernées
  });

  const CATEGORIES = [
    { label: 'Nourriture', value: 'Food' },
    { label: 'Supermarché', value: 'Supermarket' },
    { label: 'Cosmétiques', value: 'Cosmetics' },
    { label: 'Électronique', value: 'Electronics' },
    { label: 'Maison & Déco', value: 'Home' },
    { label: 'Mode & Chaussures', value: 'Fashion' },
    { label: 'Sport & Loisirs', value: 'Sports' },
    { label: 'Bricolage & Outils', value: 'Tools' },
    { label: 'Jeux & Jouets', value: 'Toys' },
    { label: 'Auto & Accessoires', value: 'Automotive' },
    { label: 'Bureau & Papeterie', value: 'Office' },
    { label: 'Autres', value: 'Other' },
  ];

  const products = productsData?.data || [];

  const handlePickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      dispatch(showToast({ type: 'warning', title: 'Accès refusé', message: 'Nous avons besoin des permissions pour accéder à vos photos.' }));
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: 'images',
      allowsMultipleSelection: true,
      allowsEditing: false,
      selectionLimit: 10 - form.images.length, // Limite dynamique
      quality: 0.6,
    });

    if (!result.canceled) {
      const newImages = [...form.images, ...result.assets];
      setForm({ ...form, images: newImages.slice(0, 10) });
    }
  };

  const removeImage = (index) => {
    const newImages = [...form.images];
    newImages.splice(index, 1);
    setForm({ ...form, images: newImages });
  };

  const resetForm = () => {
    setForm({ name: '', description: '', price: '', category: '', images: [], stockCount: '' });
    setCatSearch('');
    setEditingProduct(null);
    setModalVisible(false);
  };

  const isLocationSet = currentUser?.currentLocation?.coordinates && 
    !(currentUser.currentLocation.coordinates[0] === 0 && currentUser.currentLocation.coordinates[1] === 0);

  const handleOpenAddModal = () => {
    if (!isLocationSet) {
      Alert.alert(
        "Localisation requise",
        "Veuillez définir la localisation de votre boutique sur le tableau de bord avant de publier un article. Cela permettra aux livreurs d'estimer et de récupérer vos colis correctement.",
        [
          { text: "Retour", style: "cancel" },
          { 
            text: "Définir maintenant", 
            onPress: () => navigation.goBack() 
          }
        ]
      );
      return;
    }
    resetForm();
    setModalVisible(true);
  };

  const handleEdit = (product) => {
    setEditingProduct(product);
    // On transforme l'image unique (ou le tableau d'images existant) en format compatible
    const existingImages = Array.isArray(product.images) 
      ? product.images.map(img => ({ uri: img })) 
      : (product.image ? [{ uri: product.image }] : []);

    setForm({
      name: product.name,
      description: product.description || '',
      price: product.price.toString(),
      category: product.category || '',
      images: existingImages,
      stockCount: product.stockCount !== undefined ? product.stockCount.toString() : '',
    });
    setModalVisible(true);
  };

  const handleSubmit = async () => {
    const errors = [];
    if (form.images.length === 0) {
      errors.push("Au moins une photo du produit est obligatoire.");
    }
    if (!form.category) {
      errors.push("La catégorie du produit est obligatoire.");
    }
    if (!form.name.trim()) {
      errors.push("Le nom du produit est obligatoire.");
    }
    if (!form.price.trim() || isNaN(Number(form.price)) || Number(form.price) <= 0) {
      errors.push("Un prix valide (supérieur à 0) est obligatoire.");
    }
    if (form.category && form.category !== 'Food' && (form.stockCount.trim() === '' || isNaN(Number(form.stockCount)) || Number(form.stockCount) < 0)) {
      errors.push("La quantité en stock valide (supérieure ou égale à 0) est obligatoire pour cette catégorie.");
    }

    if (errors.length > 0) {
      setValidationErrors(errors);
      setValidationModalVisible(true);
      return;
    }

    const formData = new FormData();
    formData.append('name', form.name);
    formData.append('description', form.description || 'Pas de description'); // Valeur par defaut si vide
    formData.append('price', Number(form.price)); // Forcer le type Number
    formData.append('category', form.category);
    
    if (form.category !== 'Food') {
      formData.append('stockCount', Number(form.stockCount));
    } else {
      formData.append('stockCount', 0);
    }

    if (__DEV__) console.log('[MARKETPLACE] Submitting FormData for category:', form.category, 'Stock:', form.stockCount);

    for (let index = 0; index < form.images.length; index++) {
      const img = form.images[index];
      if (img.uri) {
        if (!img.uri.startsWith('http')) {
          const filename = img.uri.split('/').pop() || `image_${index}.jpg`;
          const match = /\.(\w+)$/.exec(filename);
          const type = match ? `image/${match[1]}` : `image/jpeg`;

          if (Platform.OS === 'web') {
            try {
              const response = await fetch(img.uri);
              const blob = await response.blob();
              formData.append('images', blob, filename);
            } catch (err) {
              console.error('[MARKETPLACE] Web image conversion error:', err);
              // Fallback
              formData.append('images', { uri: img.uri, name: filename, type: type });
            }
          } else {
            formData.append('images', {
              uri: img.uri,
              name: filename,
              type: type,
            });
          }
        } else {
          // Pour les images déjà sur le serveur
          formData.append('existingImages', img.uri);
        }
      }
    }

    try {
      if (editingProduct) {
        await updateProduct({ id: editingProduct._id, data: formData }).unwrap();
        dispatch(showToast({ type: 'success', title: 'Mis à jour', message: 'Le produit a été modifié avec succès.' }));
      } else {
        await createProduct(formData).unwrap();
        dispatch(showToast({ type: 'success', title: 'Publié', message: 'Votre produit est désormais en ligne.' }));
      }
      resetForm();
    } catch (error) {
      console.error('[MANAGE_PRODUCTS] Submit error:', error);
      const msg = error.data?.message || error.message || 'Impossible d\'enregistrer le produit.';
      dispatch(showErrorToast({ message: msg }));
    }
  };

  const confirmDelete = async () => {
    if (!productToDelete) return;
    try {
      await deleteProduct(productToDelete).unwrap();
      dispatch(showToast({ type: 'success', title: 'Supprimé', message: 'Produit supprimé avec succès.' }));
      setShowDeleteModal(false);
    } catch (error) {
      dispatch(showErrorToast({ message: 'Impossible de supprimer ce produit.' }));
      setShowDeleteModal(false);
    }
  };

  const handleDelete = (id) => {
    setProductToDelete(id);
    setShowDeleteModal(true);
  };

  const renderProduct = ({ item }) => (
    <View style={[styles.productCard, item.isSoldOut && styles.soldOutCard]}>
      <Image 
        source={{ uri: item.image || (item.images && item.images[0]) || 'https://via.placeholder.com/150' }} 
        style={styles.productImage} 
        resizeMode="cover"
      />
      <View style={styles.productInfo}>
        <Text style={styles.productName}>{item.name}</Text>
        <Text style={styles.productPrice}>{item.price} FCFA</Text>
        
        {item.category === 'Food' ? (
          <View style={styles.stockStatusContainer}>
            <View style={[styles.stockDot, { backgroundColor: '#10B981' }]} />
            <Text style={[styles.stockStatusText, { color: '#10B981' }]}>Toujours dispo</Text>
          </View>
        ) : item.stockCount === 0 || item.isSoldOut ? (
          <View style={styles.stockStatusContainer}>
            <View style={[styles.stockDot, { backgroundColor: THEME.COLORS.danger }]} />
            <Text style={[styles.stockStatusText, { color: THEME.COLORS.danger, fontWeight: '800' }]}>Rupture de stock</Text>
          </View>
        ) : item.stockCount <= 5 ? (
          <View style={styles.stockStatusContainer}>
            <View style={[styles.stockDot, { backgroundColor: '#F59E0B' }]} />
            <Text style={[styles.stockStatusText, { color: '#F59E0B' }]}>Stock limité ({item.stockCount})</Text>
          </View>
        ) : (
          <View style={styles.stockStatusContainer}>
            <View style={[styles.stockDot, { backgroundColor: THEME.COLORS.primary }]} />
            <Text style={[styles.stockStatusText, { color: THEME.COLORS.primary }]}>En stock ({item.stockCount})</Text>
          </View>
        )}
      </View>
      <View style={styles.productActions}>
        <TouchableOpacity onPress={() => toggleSoldOut(item._id)} style={styles.actionBtn}>
          <MaterialCommunityIcons 
            name={item.isSoldOut ? "eye-outline" : "eye-off-outline"} 
            size={22} 
            color={THEME.COLORS.textSecondary} 
          />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => handleEdit(item)} style={styles.actionBtn}>
          <MaterialCommunityIcons name="pencil-outline" size={22} color={THEME.COLORS.primary} />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => handleDelete(item._id)} style={styles.actionBtn}>
          <MaterialCommunityIcons name="trash-can-outline" size={22} color={THEME.COLORS.danger} />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: THEME.COLORS.background }]}>
      <StatusBar barStyle={isDarkMode ? "light-content" : "dark-content"} translucent backgroundColor="transparent" />
      
      <View style={[styles.header, { paddingTop: insets.top + THEME.SPACING.md }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <MaterialCommunityIcons name="arrow-left" size={24} color={THEME.COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.title}>Mes Produits</Text>
        <TouchableOpacity 
          style={styles.addBtn}
          onPress={handleOpenAddModal}
        >
          <MaterialCommunityIcons name="plus" size={24} color={THEME.COLORS.textInverse} />
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={THEME.COLORS.primary} />
        </View>
      ) : (
        <FlatList
          ref={listRef}
          onScroll={handleScroll}
          scrollEventThrottle={16}
          data={products}
          renderItem={renderProduct}
          keyExtractor={item => item._id}
          contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + 20 }]}
          onRefresh={refetch}
          refreshing={isLoading}
          ListEmptyComponent={() => (
            <View style={styles.emptyContainer}>
              <MaterialCommunityIcons name="package-variant" size={64} color={THEME.COLORS.textTertiary} />
              <Text style={styles.emptyText}>Aucun produit en vente</Text>
              <TouchableOpacity style={styles.shopBtn} onPress={handleOpenAddModal}>
                <Text style={styles.shopBtnText}>Ajouter mon premier produit</Text>
              </TouchableOpacity>
            </View>
          )}
        />
      )}

      <ScrollToTopButton visible={showScrollTop} onPress={scrollToTop} />

      <ProductFormModal
        visible={modalVisible}
        editingProduct={editingProduct}
        form={form}
        setForm={setForm}
        categories={CATEGORIES}
        catSearch={catSearch}
        setCatSearch={setCatSearch}
        onPickImage={handlePickImage}
        onRemoveImage={removeImage}
        onSubmit={handleSubmit}
        onClose={resetForm}
        isSubmitting={isCreating || isUpdating}
      />

      <ConfirmModal 
        visible={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={confirmDelete}
        title="Supprimer le produit ?"
        message="Cette action est irréversible. Vos clients ne verront plus ce produit."
        confirmText="Oui, supprimer"
        type="danger"
      />

      {/* MODAL VALIDATION ERREURS */}
      <GlassModal 
        visible={validationModalVisible} 
        onClose={() => setValidationModalVisible(false)}
        position="center"
      >
        <View style={styles.validationModalContent}>
          <View style={styles.validationIconBg}>
            <MaterialCommunityIcons name="alert-decagram" size={44} color={THEME.COLORS.danger} />
          </View>
          
          <Text style={styles.validationTitle}>Données manquantes ou incorrectes</Text>
          
          <View style={styles.validationErrorsList}>
            {validationErrors.map((err, i) => (
              <View key={i} style={styles.validationErrorItem}>
                <MaterialCommunityIcons name="circle-medium" size={18} color={THEME.COLORS.danger} style={{ marginTop: 2 }} />
                <Text style={styles.validationErrorText}>{err}</Text>
              </View>
            ))}
          </View>

          <TouchableOpacity 
            style={styles.validationCloseBtn} 
            onPress={() => setValidationModalVisible(false)}
          >
            <Text style={styles.validationCloseBtnText}>D'ACCORD</Text>
          </TouchableOpacity>
        </View>
      </GlassModal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: THEME.SPACING.xl,
    paddingBottom: THEME.SPACING.md,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: THEME.COLORS.glassSurface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: THEME.FONTS.sizes.h3,
    fontWeight: THEME.FONTS.weights.bold,
    color: THEME.COLORS.textPrimary,
  },
  addBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: THEME.COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    ...THEME.SHADOWS.gold,
  },
  listContent: { padding: THEME.SPACING.xl },
  productCard: {
    flexDirection: 'row',
    backgroundColor: THEME.COLORS.glassSurface,
    borderRadius: 16,
    padding: THEME.SPACING.md,
    marginBottom: THEME.SPACING.md,
    borderWidth: 1,
    borderColor: THEME.COLORS.border,
    alignItems: 'center',
  },
  soldOutCard: { opacity: 0.5 },
  productImage: { width: 60, height: 60, borderRadius: 12, backgroundColor: THEME.COLORS.overlay },
  productInfo: { flex: 1, marginLeft: THEME.SPACING.md },
  productName: { fontSize: 16, fontWeight: 'bold', color: THEME.COLORS.textPrimary },
  productPrice: { color: THEME.COLORS.primary, fontWeight: 'bold', marginTop: 2 },
  soldOutText: { fontSize: 10, color: THEME.COLORS.danger, fontWeight: '900', marginTop: 4 },
  stockStatusContainer: { flexDirection: 'row', alignItems: 'center', marginTop: 6, gap: 5 },
  stockDot: { width: 6, height: 6, borderRadius: 3 },
  stockStatusText: { fontSize: 11, fontWeight: '600' },
  productActions: { flexDirection: 'row', gap: 8 },
  actionBtn: { padding: 8, backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 8 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyContainer: { alignItems: 'center', marginTop: 100 },
  emptyText: { color: THEME.COLORS.textTertiary, marginTop: 15 },
  shopBtn: { marginTop: 20, backgroundColor: THEME.COLORS.primary, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 25 },
  shopBtnText: { color: THEME.COLORS.textInverse, fontWeight: 'bold' },
  validationModalContent: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  validationIconBg: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: 'rgba(231, 76, 60, 0.12)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  validationTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: THEME.COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: 18,
  },
  validationErrorsList: {
    width: '100%',
    marginBottom: 24,
    gap: 8,
  },
  validationErrorItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  validationErrorText: {
    flex: 1,
    fontSize: 13.5,
    color: THEME.COLORS.textSecondary,
    lineHeight: 19,
  },
  validationCloseBtn: {
    width: '100%',
    backgroundColor: THEME.COLORS.primary,
    paddingVertical: 14,
    borderRadius: THEME.BORDERS.radius.pill,
    alignItems: 'center',
    ...THEME.SHADOWS.gold,
  },
  validationCloseBtnText: {
    color: THEME.COLORS.deepAsphalt,
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 1,
  },
});

export default ManageProducts;
