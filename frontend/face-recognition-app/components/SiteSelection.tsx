import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { useAuthContext } from './context/AuthContext';
import { MapPin, ArrowRight, Check } from 'lucide-react-native';
import { colors, radius, spacing } from '@/constants/theme';
import { shadows } from '@/styles/common';
import Button from './ui/Button';
import ScreenHeader from './employee/ScreenHeader';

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
      <ScreenHeader
        title="Selecciona tu sede"
        subtitle="Confirma en qué sede estás antes de marcar entrada"
        backLabel="Volver"
        onBack={onCancel}
      />

      <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
        {places.map((place) => {
          const selected = selectedPlaceId === place.id;
          return (
            <TouchableOpacity
              key={place.id}
              onPress={() => setSelectedPlaceId(place.id)}
              accessibilityState={{ selected }}
              style={[styles.placeCard, selected && styles.placeCardSelected]}
            >
              <View style={[styles.placeIcon, selected && styles.placeIconSelected]}>
                <MapPin size={20} color={selected ? colors.white : colors.primaryDark} />
              </View>
              <Text style={[styles.placeName, selected && styles.placeNameSelected]}>
                {place.name}
              </Text>
              <View style={[styles.radio, selected && styles.radioSelected]}>
                {selected && <Check size={12} color={colors.white} strokeWidth={3} />}
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <View style={styles.footer}>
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
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  list: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: spacing.lg,
    gap: 10,
  },
  placeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 64,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: colors.surface,
    backgroundColor: colors.surface,
    ...shadows.sm,
  },
  placeCardSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  placeIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
  },
  placeIconSelected: {
    backgroundColor: colors.primary,
  },
  placeName: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  placeNameSelected: {
    color: colors.primaryDark,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: colors.gray300,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  footer: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingHorizontal: 20,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
  },
  button: {
    flex: 1,
  },
});

export default SiteSelection;
