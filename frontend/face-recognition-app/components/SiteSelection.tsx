import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { useAuthContext } from './context/AuthContext';
import { MapPin, ArrowRight, Check } from 'lucide-react-native';
import { colors, radius, spacing } from '@/constants/theme';
import { iconCircle, panel, screen, shadows } from '@/styles/common';
import Button from './ui/Button';

interface SiteSelectionProps {
  onSelectSite: (placeId: number) => void;
  onCancel: () => void;
}

const SiteSelection: React.FC<SiteSelectionProps> = ({ onSelectSite, onCancel }) => {
  const { places } = useAuthContext();
  const [selectedPlaceId, setSelectedPlaceId] = useState<number>();

  const handleContinue = () => {
    if (selectedPlaceId) {
      onSelectSite(selectedPlaceId);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <View style={styles.headerSection}>
          <View style={styles.headerIcon}>
            <MapPin size={28} color={colors.primary} />
          </View>
          <Text style={styles.headerTitle}>Selecciona tu Sede</Text>
          <Text style={styles.headerSubtitle}>
            Antes de marcar entrada, confirma en qué sede te encuentras
          </Text>
        </View>

        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          <View style={styles.placesContainer}>
            {places.map((place) => {
              const selected = selectedPlaceId === place.id;
              return (
                <TouchableOpacity
                  key={place.id}
                  onPress={() => setSelectedPlaceId(place.id)}
                  accessibilityState={{ selected }}
                  style={[styles.placeButton, selected && styles.placeButtonSelected]}
                >
                  <View style={styles.placeContent}>
                    <View style={[styles.radioButton, selected && styles.radioButtonSelected]}>
                      {selected && <Check size={12} color={colors.white} strokeWidth={3} />}
                    </View>
                    <Text style={[styles.placeName, selected && styles.placeNameSelected]}>
                      {place.name}
                    </Text>
                  </View>
                  <MapPin size={20} color={selected ? colors.primary : colors.gray400} />
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>

        <View style={styles.buttonContainer}>
          <Button label="Cancelar" variant="secondary" onPress={onCancel} style={styles.button} />
          <Button
            label="Continuar"
            onPress={handleContinue}
            disabled={!selectedPlaceId}
            icon={<ArrowRight size={20} color={colors.white} />}
            style={styles.button}
          />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    ...screen,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  card: {
    ...panel,
    maxWidth: 400,
    width: '100%',
  },
  headerSection: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  headerIcon: iconCircle,
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.text,
    marginBottom: spacing.sm,
  },
  headerSubtitle: {
    fontSize: 14,
    color: colors.textMuted,
    textAlign: 'center',
  },
  scrollView: {
    marginBottom: spacing.xl,
  },
  placesContainer: {
    gap: spacing.md,
  },
  placeButton: {
    ...shadows.sm,
    minHeight: 56,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  placeButtonSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  placeContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flexShrink: 1,
  },
  radioButton: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.gray300,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioButtonSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  placeName: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    flexShrink: 1,
  },
  placeNameSelected: {
    color: colors.primaryDark,
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  button: {
    flex: 1,
  },
});

export default SiteSelection;