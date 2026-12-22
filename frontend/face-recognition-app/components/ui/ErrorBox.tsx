import React from 'react';
import { Text, View } from 'react-native';
import { errorBox } from '@/styles/common';

interface ErrorBoxProps {
  message: string;
}

// Red box with a form error; renders nothing while there is no message.
const ErrorBox: React.FC<ErrorBoxProps> = ({ message }) =>
  message ? (
    <View style={errorBox.box}>
      <Text style={errorBox.text}>{message}</Text>
    </View>
  ) : null;

export default ErrorBox;
