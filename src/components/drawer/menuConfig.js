// src/components/drawer/menuConfig.js
// CONFIGURATION DU MENU (Données & Utilitaires)
// CSCSM Level: Bank Grade

const MENU_ITEMS = {
  rider: [
    { route: 'RiderHome', label: 'Accueil', icon: 'home' },
    { route: 'ClientOrders', label: 'Mes commandes', icon: 'receipt' },
    { route: 'DeliveryGuide', label: 'Guide livraison', icon: 'book' },
    { route: 'History', label: 'Historique', icon: 'time' },
    { route: 'Notifications', label: 'Notifications', icon: 'notifications' },
    { route: 'HelpModal', label: 'Aide & Tutoriels', icon: 'help-circle' },
    { route: 'SettingsModal', label: 'Paramètres', icon: 'settings' },
  ],
  driver: [
    { route: 'DriverHome', label: 'Radar VTC', icon: 'compass' },
    { route: 'DriverDebts', label: 'Mes Reversements', icon: 'wallet' },
    { route: 'MarketplaceHub', label: 'Achats & Repas', icon: 'bag-handle' },
    { route: 'Subscription', label: 'Abonnement', icon: 'card' },
    { route: 'ClientOrders', label: 'Mes commandes', icon: 'receipt' },
    { route: 'DeliveryGuide', label: 'Guide livraison', icon: 'book' },
    { route: 'History', label: 'Historique', icon: 'time' },
    { route: 'Notifications', label: 'Notifications', icon: 'notifications' },
    { route: 'HelpModal', label: 'Aide & Tutoriels', icon: 'help-circle' },
    { route: 'SettingsModal', label: 'Paramètres', icon: 'settings' },
  ],
  courier: [
    { route: 'CourierHome', label: 'Radar Livreur', icon: 'bicycle' },
    { route: 'DriverDebts', label: 'Mes Reversements', icon: 'wallet' },
    { route: 'MarketplaceHub', label: 'Achats & Repas', icon: 'bag-handle' },
    { route: 'Subscription', label: 'Abonnement', icon: 'card' },
    { route: 'ClientOrders', label: 'Mes commandes', icon: 'receipt' },
    { route: 'DeliveryGuide', label: 'Guide livraison', icon: 'book' },
    { route: 'History', label: 'Historique', icon: 'time' },
    { route: 'Notifications', label: 'Notifications', icon: 'notifications' },
    { route: 'HelpModal', label: 'Aide & Tutoriels', icon: 'help-circle' },
    { route: 'SettingsModal', label: 'Paramètres', icon: 'settings' },
  ],
  seller: [
    { route: 'SellerHome', label: 'Ma Boutique', icon: 'storefront' },
    { route: 'RiderHome', label: 'Commander une course', icon: 'car-sport' },
    { route: 'Subscription', label: 'Abonnement', icon: 'card' },
    { route: 'ClientOrders', label: 'Mes commandes', icon: 'receipt' },
    { route: 'DeliveryGuide', label: 'Guide livraison', icon: 'book' },
    { route: 'History', label: 'Historique', icon: 'time' },
    { route: 'Notifications', label: 'Notifications', icon: 'notifications' },
    { route: 'HelpModal', label: 'Aide & Tutoriels', icon: 'help-circle' },
    { route: 'SettingsModal', label: 'Paramètres', icon: 'settings' },
  ],
  admin: [
    { route: 'AdminDashboard', label: 'Dashboard', icon: 'grid' },
    { route: 'Validations', label: 'Validations', icon: 'shield-checkmark' },
    { route: 'Drivers', label: 'Chauffeurs', icon: 'people' },
    { route: 'Notifications', label: 'Notifications', icon: 'notifications' },
    { route: 'HelpModal', label: 'Aide & Tutoriels', icon: 'help-circle' },
    { route: 'SettingsModal', label: 'Paramètres', icon: 'settings' },
  ],
  superadmin: [
    { route: 'AdminDashboard', label: 'Dashboard', icon: 'grid' },
    { route: 'Validations', label: 'Validations', icon: 'shield-checkmark' },
    { route: 'Drivers', label: 'Chauffeurs', icon: 'people' },
    { route: 'Finance', label: 'Finance', icon: 'wallet' },
    { route: 'MapManagement', label: 'Gestion Carte', icon: 'map' },
    { route: 'Notifications', label: 'Notifications', icon: 'notifications' },
    { route: 'HelpModal', label: 'Aide & Tutoriels', icon: 'help-circle' },
    { route: 'SettingsModal', label: 'Paramètres', icon: 'settings' },
  ],
};

export const getMenuItems = (role) => {
  return MENU_ITEMS[role] || MENU_ITEMS.rider;
};

export const getRoleLabel = (role) => {
  switch (role) {
    case 'seller': return 'Vendeur';
    case 'driver': return 'Chauffeur';
    case 'courier': return 'Livreur';
    case 'admin': return 'Administrateur';
    case 'superadmin': return 'Super Admin';
    default: return 'Passager';
  }
};

export const getInitials = (name) => {
  if (!name) return '?';
  const parts = name.trim().split(' ');
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return parts[0][0].toUpperCase();
};

export default MENU_ITEMS;
