import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { colors, radius, spacing } from '@/constants/theme';
import { input, shadows } from '@/styles/common';
import Button from '../ui/Button';

interface CatalogItem {
  id: number;
  name: string;
}

// One catalog the row can add to: places or areas.
export interface CatalogKind {
  items: CatalogItem[];
  // Count words, e.g. ['sede', 'sedes'].
  noun: [string, string];
  // Button text and its accessibility label, e.g. "+ Sede" / "Agregar sede".
  buttonLabel: string;
  addLabel: string;
  placeholder: string;
  // Creates the item; a falsy result means it failed (the context already alerted).
  onAdd: (name: string) => Promise<unknown>;
}

interface CatalogRowProps {
  places: CatalogKind;
  areas: CatalogKind;
  // Runs after a successful creation, once the form is closed.
  onAdded: () => Promise<void>;
}

type Kind = 'places' | 'areas';

const noun = (kind: CatalogKind) => (kind.items.length === 1 ? kind.noun[0] : kind.noun[1]);

// Compact "Sedes y áreas" card: "N sedes · M áreas" with the buttons to add a place
// or an area (each opens a dialog).
// Tapping a count lists the names of that catalog only.
const CatalogRow: React.FC<CatalogRowProps> = ({ places, areas, onAdded }) => {
  const [adding, setAdding] = useState<Kind | null>(null);
  const [name, setName] = useState('');
  const [shown, setShown] = useState<Kind | null>(null);
  const kinds: Record<Kind, CatalogKind> = { places, areas };

  // On failure the form stays open to retry.
  const handleAdd = async () => {
    if (!adding || !name.trim()) return;
    if (await kinds[adding].onAdd(name)) {
      setName('');
      setAdding(null);
      await onAdded();
    }
  };

  const handleCancel = () => {
    setAdding(null);
    setName('');
  };

  const open = (kind: Kind) => {
    setName('');
    setAdding(kind);
  };

  return (
    <View style={styles.card}>
      <Text style={styles.title} accessibilityRole="header">
        Sedes y áreas
      </Text>
      <View style={styles.row}>
        <View style={styles.counts}>
          {(['places', 'areas'] as Kind[]).map((kind, index) => (
            <React.Fragment key={kind}>
              {index > 0 && <Text style={styles.countText}>·</Text>}
              <TouchableOpacity
                onPress={() => setShown(shown === kind ? null : kind)}
                accessibilityRole="button"
                accessibilityLabel={`${shown === kind ? 'Ocultar' : 'Ver'} ${kinds[kind].noun[1]}`}
                accessibilityState={{ expanded: shown === kind }}
                style={styles.countButton}
              >
                <Text style={[styles.countText, shown === kind && styles.countTextActive]}>
                  <Text style={styles.strong}>{kinds[kind].items.length}</Text>
                  {` ${noun(kinds[kind])}`}
                </Text>
              </TouchableOpacity>
            </React.Fragment>
          ))}
        </View>
        {(['places', 'areas'] as Kind[]).map((kind) => (
          <TouchableOpacity
            key={kind}
            onPress={() => open(kind)}
            accessibilityRole="button"
            accessibilityLabel={kinds[kind].addLabel}
            style={styles.addButton}
          >
            <Text style={styles.addText}>{kinds[kind].buttonLabel}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {shown && (
        <View style={styles.names}>
          {kinds[shown].items.length === 0 ? (
            <Text style={styles.muted}>{`Sin ${kinds[shown].noun[1]}`}</Text>
          ) : (
            kinds[shown].items.map((item, index) => (
              <View key={`${shown}-${item.id || index}`} style={styles.nameChip}>
                <Text style={styles.nameText}>{item.name}</Text>
              </View>
            ))
          )}
        </View>
      )}

      {/* The form is a dialog pinned to the top of the screen: the keyboard rises
          from the bottom, so it never covers the input, wherever the row is scrolled. */}
      <Modal visible={adding !== null} transparent animationType="fade" onRequestClose={handleCancel}>
        <View style={styles.backdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={handleCancel} accessibilityLabel="Cerrar" />
          {adding && (
            <View style={styles.dialog}>
              <Text style={styles.dialogTitle}>{`Nueva ${kinds[adding].noun[0]}`}</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder={kinds[adding].placeholder}
                placeholderTextColor={colors.gray400}
                style={styles.input}
                returnKeyType="done"
                onSubmitEditing={handleAdd}
                autoFocus
              />
              <View style={styles.formButtons}>
                <Button label="Agregar" onPress={handleAdd} style={styles.formButton} />
                <Button label="Cancelar" variant="secondary" onPress={handleCancel} style={styles.formButton} />
              </View>
            </View>
          )}
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 14,
    ...shadows.sm,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  counts: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  countButton: {
    minHeight: 36,
    justifyContent: 'center',
  },
  countText: {
    fontSize: 13,
    color: colors.textMuted,
  },
  countTextActive: {
    color: colors.primaryDark,
    textDecorationLine: 'underline',
  },
  strong: {
    fontWeight: '700',
    color: colors.text,
  },
  addButton: {
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: radius.sm,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  names: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  muted: {
    fontSize: 13,
    color: colors.textMuted,
  },
  nameChip: {
    backgroundColor: colors.background,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  nameText: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.text,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(17,24,39,0.45)',
    justifyContent: 'flex-start',
    paddingTop: 96,
    paddingHorizontal: spacing.lg,
  },
  dialog: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: spacing.md,
    ...shadows.lg,
  },
  dialogTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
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

export default CatalogRow;
