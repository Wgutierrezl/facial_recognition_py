import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { colors } from '@/constants/theme';
import { styles } from '@/styles/LoginScreenStyles';

// Indigo gradient with large translucent circles behind the login hero. Purely decorative.
const HeroBackground: React.FC = () => (
  <View style={StyleSheet.absoluteFill} pointerEvents="none" importantForAccessibility="no-hide-descendants">
    <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
      <Defs>
        <LinearGradient id="heroGradient" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={colors.primary} />
          <Stop offset="1" stopColor={colors.primaryDark} />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="100%" height="100%" fill="url(#heroGradient)" />
    </Svg>
    <View style={[styles.circle, styles.circleLarge]} />
    <View style={[styles.circle, styles.circleMedium]} />
    <View style={[styles.circle, styles.circleSmall]} />
  </View>
);

export default HeroBackground;
