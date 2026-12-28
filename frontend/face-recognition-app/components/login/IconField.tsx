import React, { forwardRef, useState } from 'react';
import { Text, TextInput, TextInputProps, View } from 'react-native';
import { colors } from '@/constants/theme';
import { styles } from '@/styles/LoginScreenStyles';

interface IconFieldProps extends TextInputProps {
  label: string;
  icon: React.ReactNode;
  // Optional control at the end of the field, such as the show-password eye.
  trailing?: React.ReactNode;
}

// Labeled text field with a leading icon; the border turns indigo while focused.
const IconField = forwardRef<TextInput, IconFieldProps>(
  ({ label, icon, trailing, onFocus, onBlur, ...inputProps }, ref) => {
    const [focused, setFocused] = useState(false);
    return (
      <View style={styles.field}>
        <Text style={styles.fieldLabel}>{label}</Text>
        <View style={[styles.fieldBox, focused && styles.fieldBoxFocused]}>
          {icon}
          <TextInput
            ref={ref}
            accessibilityLabel={label}
            placeholderTextColor={colors.gray400}
            style={styles.fieldInput}
            onFocus={(event) => {
              setFocused(true);
              onFocus?.(event);
            }}
            onBlur={(event) => {
              setFocused(false);
              onBlur?.(event);
            }}
            {...inputProps}
          />
          {trailing}
        </View>
      </View>
    );
  },
);

IconField.displayName = 'IconField';

export default IconField;
