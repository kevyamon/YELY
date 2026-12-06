//src/components/auth/TermsModal.jsx
// MODALE CONDITIONS D'UTILISATION - Lecture obligatoire
// STANDARD: Industriel / Bank Grade

import { Ionicons } from '@expo/vector-icons';
import { ScrollView, StyleSheet, TouchableOpacity, useColorScheme, View } from 'react-native';
import { Text } from 'react-native-paper';
import THEME from '../../theme/theme';
import GlassModal from '../ui/GlassModal';
import GoldButton from '../ui/GoldButton';

const TermsModal = ({ visible, onClose, onAccept, isLoading }) => {
  const isDark = useColorScheme() === 'dark';

  const modalDynamicStyle = {
    backgroundColor: isDark ? THEME.PALETTE.charcoal : THEME.PALETTE.pureWhite,
    borderColor: isDark ? THEME.PALETTE.goldDark : THEME.PALETTE.softGray,
  };

  const scrollBoxDynamicStyle = {
    backgroundColor: isDark ? THEME.PALETTE.richBlack : THEME.PALETTE.offWhite,
    borderColor: isDark ? THEME.PALETTE.goldDark : THEME.PALETTE.softGray,
  };

  const headerTitleColor = isDark ? THEME.PALETTE.pureWhite : THEME.PALETTE.richBlack;
  const headerIconColor = isDark ? THEME.PALETTE.gold : THEME.PALETTE.goldDark;
  const headerBadgeBg = isDark ? THEME.PALETTE.richBlack : THEME.PALETTE.offWhite;
  const sectionTitleColor = isDark ? THEME.PALETTE.gold : THEME.PALETTE.richBlack;
  const paragraphColor = isDark ? THEME.PALETTE.softGray : THEME.PALETTE.charcoal;
  const cancelColor = isDark ? THEME.PALETTE.softGray : THEME.PALETTE.charcoal;

  return (
    <GlassModal
      visible={visible}
      onClose={onClose}
      style={modalDynamicStyle}
    >
      <View style={styles.headerRow}>
        <View style={[styles.headerIconBox, { backgroundColor: headerBadgeBg }]}>
          <Ionicons name="document-text-outline" size={20} color={headerIconColor} />
        </View>
        <Text style={[styles.headerTitle, { color: headerTitleColor }]}>
          Conditions d'utilisation
        </Text>
      </View>

      <View style={[styles.scrollContainer, scrollBoxDynamicStyle]}>
        <ScrollView 
          showsVerticalScrollIndicator={true}
          contentContainerStyle={styles.scrollContent}
          style={styles.scrollView}
          nestedScrollEnabled={true}
        >
          <Text style={[styles.sectionTitle, { color: sectionTitleColor }]}>
            1. Acceptation des conditions
          </Text>
          <Text style={[styles.paragraph, { color: paragraphColor }]}>
            En créant un compte sur Yely, vous acceptez de vous conformer aux présentes conditions d'utilisation et à notre politique de confidentialité. Si vous n'acceptez pas ces termes, veuillez ne pas utiliser l'application.
          </Text>

          <Text style={[styles.sectionTitle, { color: sectionTitleColor }]}>
            2. Utilisation du service
          </Text>
          <Text style={[styles.paragraph, { color: paragraphColor }]}>
            Yely met en relation des passagers avec des chauffeurs indépendants. Nous nous engageons à fournir une plateforme sécurisée et fiable. Vous acceptez d'utiliser le service uniquement à des fins légales et de manière respectueuse envers les autres utilisateurs.
          </Text>

          <Text style={[styles.sectionTitle, { color: sectionTitleColor }]}>
            3. Responsabilités
          </Text>
          <Text style={[styles.paragraph, { color: paragraphColor }]}>
            En tant qu'utilisateur, vous êtes responsable des informations fournies lors de l'inscription. Les chauffeurs sont responsables du respect du code de la route et de la validité de leurs documents professionnels.
          </Text>

          <Text style={[styles.sectionTitle, { color: sectionTitleColor }]}>
            4. Politique de confidentialité
          </Text>
          <Text style={[styles.paragraph, { color: paragraphColor }]}>
            Vos données personnelles sont traitées de manière sécurisée et ne sont utilisées que dans le cadre du fonctionnement de l'application (mise en relation, facturation, support).
          </Text>
          
          <Text style={[styles.sectionTitle, { color: sectionTitleColor }]}>
            5. Modifications
          </Text>
          <Text style={[styles.paragraph, { color: paragraphColor }]}>
            Yely se réserve le droit de modifier ces conditions à tout moment. Les utilisateurs seront informés des changements majeurs.
          </Text>
        </ScrollView>
      </View>

      <View style={styles.footer}>
        <GoldButton
          title="ACCEPTER ET M'INSCRIRE"
          onPress={onAccept}
          loading={isLoading}
          icon="checkmark-circle-outline"
          style={styles.acceptButton}
        />
        <TouchableOpacity
          onPress={onClose}
          disabled={isLoading}
          activeOpacity={0.7}
          style={styles.cancelButton}
        >
          <Text style={[styles.cancelText, { color: cancelColor }]}>
            Refuser et annuler
          </Text>
        </TouchableOpacity>
      </View>
    </GlassModal>
  );
};

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: THEME.SPACING.md,
  },
  headerIconBox: {
    width: 36,
    height: 36,
    borderRadius: THEME.BORDERS.radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: THEME.SPACING.sm,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    flex: 1,
  },
  scrollContainer: {
    maxHeight: 360,
    borderRadius: THEME.BORDERS.radius.md,
    marginBottom: THEME.SPACING.md,
    borderWidth: 1,
    overflow: 'hidden',
  },
  scrollView: {
    flexGrow: 0,
  },
  scrollContent: {
    padding: THEME.SPACING.md,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: THEME.SPACING.xs,
    marginTop: THEME.SPACING.sm,
  },
  paragraph: {
    fontSize: 14,
    lineHeight: 21,
    marginBottom: THEME.SPACING.sm,
  },
  footer: {
    alignItems: 'center',
    marginTop: THEME.SPACING.xs,
  },
  acceptButton: {
    width: '100%',
    marginBottom: THEME.SPACING.md,
  },
  cancelButton: {
    paddingVertical: THEME.SPACING.xs,
    paddingHorizontal: THEME.SPACING.md,
  },
  cancelText: {
    fontSize: 14,
    fontWeight: '600',
    textDecorationLine: 'underline',
  }
});

export default TermsModal;
