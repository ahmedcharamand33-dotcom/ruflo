import { useState } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { DexcomShareClient } from '../dexcom/shareClient';
import { colors } from '../theme/colors';
import type { Credentials } from '../types';

export function LoginScreen({ onSignedIn, initialError }: { onSignedIn: (c: Credentials) => void; initialError?: string | null }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(initialError ?? null);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      const creds = { username: username.trim(), password };
      await new DexcomShareClient(creds).login(); // verify before saving
      onSignedIn(creds);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Text style={styles.h1}>Glucose Tracker</Text>
        <Text style={styles.lead}>Sign in with your Dexcom account to see live G7 readings.</Text>

        <View style={styles.steps}>
          <Text style={styles.stepsTitle}>Before you start</Text>
          <Text style={styles.step}>1. In the Dexcom G7 app, open Connections → Share and turn Share on.</Text>
          <Text style={styles.step}>2. Add at least one follower (you can invite your own email). Dexcom needs this for Share to run.</Text>
          <Text style={styles.step}>3. Sign in below with your own Dexcom login, not a follower’s.</Text>
        </View>

        <TextInput
          style={styles.input}
          placeholder="Dexcom username, email, or phone"
          autoCapitalize="none"
          autoCorrect={false}
          textContentType="username"
          value={username}
          onChangeText={setUsername}
        />
        <TextInput
          style={styles.input}
          placeholder="Password"
          secureTextEntry
          textContentType="password"
          value={password}
          onChangeText={setPassword}
          onSubmitEditing={submit}
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Pressable
          style={[styles.button, (busy || !username || !password) && styles.disabled]}
          onPress={submit}
          disabled={busy || !username || !password}
          accessibilityRole="button"
        >
          {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Sign in</Text>}
        </Pressable>

        <Text style={styles.fine}>
          Your login is stored only in this iPhone’s Keychain and is sent only to Dexcom. This app uses Dexcom Share,
          the service behind the Follow app. It isn’t made or supported by Dexcom and could stop working if Dexcom changes it.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.bg },
  container: { padding: 24, paddingTop: 80 },
  h1: { fontSize: 32, fontWeight: '700', color: colors.text },
  lead: { fontSize: 16, color: colors.muted, marginTop: 8, marginBottom: 24 },
  steps: { backgroundColor: colors.card, borderRadius: 12, padding: 16, marginBottom: 24, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  stepsTitle: { fontWeight: '600', marginBottom: 8, color: colors.text },
  step: { fontSize: 14, color: colors.muted, marginBottom: 6, lineHeight: 20 },
  input: { backgroundColor: colors.card, borderRadius: 10, padding: 14, fontSize: 16, marginBottom: 12, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  error: { color: colors.low, marginBottom: 12 },
  button: { backgroundColor: colors.accent, borderRadius: 10, padding: 16, alignItems: 'center' },
  disabled: { opacity: 0.5 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  fine: { fontSize: 12, color: colors.muted, marginTop: 24, lineHeight: 18 },
});
