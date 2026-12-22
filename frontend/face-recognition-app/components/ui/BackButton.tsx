import React from 'react';
import { StyleProp, Text, TouchableOpacity, ViewStyle } from 'react-native';
import { ArrowLeft } from 'lucide-react-native';
import { colors } from '@/constants/theme';
import { backButton } from '@/styles/common';

interface BackButtonProps {
  label: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}

// Arrow link that returns to the previous screen.
const BackButton: React.FC<BackButtonProps> = ({ label, onPress, style }) => (
  <TouchableOpacity onPress={onPress} style={[backButton.button, style]}>
    <ArrowLeft size={20} color={colors.gray600} />
    <Text style={backButton.text}>{label}</Text>
  </TouchableOpacity>
);

export default BackButton;
