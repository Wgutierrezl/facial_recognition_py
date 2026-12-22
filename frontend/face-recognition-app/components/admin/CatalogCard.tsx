import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Plus } from 'lucide-react-native';
import { colors, radius, spacing } from '@/constants/theme';
import { card, input } from '@/styles/common';
import Button from '../ui/Button';

interface CatalogItem {
  id: number;
  name: string;
}

interface CatalogCardProps {
  title: string;
  icon: React.ReactNode;
  items: CatalogItem[];
  // Accessibility label of the "+" button, e.g. "Agregar sede".
  addLabel: string;
  placeholder: string;
  // Creates the item; a falsy result means it failed (the context already alerted).
  onAdd: (name: string) => Promise<unknown>;
  // Runs after a successful creation, once the form is closed.
  onAdded: () => Promise<void>;
}

// Card that lists places or areas and holds the form to add one.
const CatalogCard: React.FC<CatalogCardProps> = ({ title, icon, items, addLabel, placeholder, onAdd, onAdded }) => {
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');

  // On failure the form stays open to retry.
  const handleAdd = async () => {
    if (!name.trim()) return;
    if (await onAdd(name)) {
      setName('');
      setShowForm(false);
      await onAdded();
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setName('');
  };

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <View style={styles.iconTile}>{icon}</View>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.count}>{items.length}</Text>
        </View>
        <TouchableOpacity
          onPress={() => setShowForm(true)}
          accessibilityLabel={addLabel}
          accessibilityRole="button"
          style={styles.addButton}
        >
          <Plus size={20} color={colors.primaryDark} />
        </TouchableOpacity>
      </View>
      <View style={styles.items}>
        {items.map((item, index) => (
          <View key={item.id || `item-${index}`} style={styles.item}>
            <Text style={styles.itemText}>{item.name}</Text>
          </View>
        ))}
      </View>
      {showForm && (
        <View style={styles.form}>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder={placeholder}
            placeholderTextColor={colors.gray400}
            style={styles.input}
          />
          <View style={styles.formButtons}>
            <Button label="Agregar" onPress={handleAdd} style={styles.formButton} />
            <Button label="Cancelar" variant="secondary" onPress={handleCancel} style={styles.formButton} />
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    ...card,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexShrink: 1,
  },
  iconTile: {
    width: 32,
    height: 32,
    borderRadius: radius.sm,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
  },
  count: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textMuted,
  },
  // Soft primary pill, 44 px so it is easy to hit.
  addButton: {
    minWidth: 44,
    height: 44,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  items: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  item: {
    backgroundColor: colors.background,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  itemText: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.text,
  },
  form: {
    marginTop: spacing.lg,
    paddingTop: spacing.lg,
    borderTopColor: colors.border,
    borderTopWidth: 1,
    gap: spacing.md,
  },
  input: {
    ...input,
    minHeight: 48,
    paddingHorizontal: spacing.lg,
    fontSize: 15,
    color: colors.text,
  },
  formButtons: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  formButton: {
    flex: 1,
    minHeight: 48,
  },
});

export default CatalogCard;
