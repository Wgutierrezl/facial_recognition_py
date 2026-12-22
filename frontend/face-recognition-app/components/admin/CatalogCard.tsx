import React, { useState } from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Plus } from 'lucide-react-native';
import { colors } from '@/constants/theme';
import { styles } from '@/styles/AdminDashboardStyles';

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
    <View style={styles.managementCard}>
      <View style={styles.managementCardHeader}>
        <View style={styles.managementCardTitleContainer}>
          {icon}
          <Text style={styles.managementCardTitle}>{title}</Text>
        </View>
        <TouchableOpacity
          onPress={() => setShowForm(true)}
          accessibilityLabel={addLabel}
          style={styles.addIconButton}
        >
          <Plus size={20} color={colors.blue600} />
        </TouchableOpacity>
      </View>
      <View style={styles.itemsContainer}>
        {items.map((item, index) => (
          <View key={item.id || `item-${index}`} style={styles.catalogItem}>
            <Text style={styles.catalogItemText}>{item.name}</Text>
          </View>
        ))}
      </View>
      {showForm && (
        <View style={styles.addFormContainer}>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder={placeholder}
            placeholderTextColor={colors.gray400}
            style={styles.formInput}
          />
          <View style={styles.formButtonsRow}>
            <TouchableOpacity onPress={handleAdd} style={styles.formSubmitButton}>
              <Text style={styles.formSubmitButtonText}>Agregar</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleCancel} style={styles.formCancelButton}>
              <Text style={styles.formCancelButtonText}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
};

export default CatalogCard;
