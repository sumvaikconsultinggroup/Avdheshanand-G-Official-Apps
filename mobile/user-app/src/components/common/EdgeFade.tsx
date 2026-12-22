import React from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';

export function EdgeFade({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flex: 1 }, style]}>{children}</View>;
}
