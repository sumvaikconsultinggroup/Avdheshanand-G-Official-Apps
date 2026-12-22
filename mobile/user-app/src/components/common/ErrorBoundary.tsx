import React, { Component, type ErrorInfo, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import i18n from '../../i18n';
import { photos } from './photos';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
}
interface State {
  error: Error | null;
}

/** Shown when a page fails to draw. It uses no theme, fonts or shared pieces, since any of those may be what failed. */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    this.props.onError?.(error, errorInfo);
    console.error('[ErrorBoundary] Caught error:', error, errorInfo);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    if (this.props.fallback) return <>{this.props.fallback}</>;

    return (
      <View style={styles.page}>
        <StatusBar style="light" />
        <Image source={photos.lotusWater} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} />
        <View style={styles.shade} />
        <View style={styles.words}>
          <Text style={styles.title} accessibilityRole="header">{i18n.t('common.somethingWentWrong')}</Text>
          <Text style={styles.text}>{i18n.t('common.unexpectedError')}</Text>
          <Pressable style={styles.button} onPress={() => this.setState({ error: null })} accessibilityRole="button">
            <Text style={styles.label}>{`${i18n.t('common.tryAgain')} `}</Text>
          </Pressable>
          {__DEV__ ? (
            <ScrollView style={styles.trace}><Text style={styles.traceText}>{error.stack?.slice(0, 500) ?? error.message}</Text></ScrollView>
          ) : null}
        </View>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  page: { flex: 1, justifyContent: 'flex-end', backgroundColor: '#1E0806' },
  shade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(30,8,6,0.66)' },
  words: { padding: 24, paddingBottom: 56, gap: 12 },
  title: { fontSize: 28, fontWeight: '700', color: '#FFFFFF' },
  text: { fontSize: 17, color: '#FBEDE4' },
  button: { minHeight: 56, borderRadius: 28, marginTop: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' },
  label: { fontSize: 17, fontWeight: '700', color: '#9D1F1C' },
  trace: { maxHeight: 160, marginTop: 8 },
  traceText: { fontSize: 11, color: '#FBEDE4' },
});
