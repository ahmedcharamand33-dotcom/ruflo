import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { registerBackgroundRefresh, unregisterBackgroundRefresh } from './src/background/backgroundRefresh';
import { Dashboard } from './src/components/Dashboard';
import { LoginScreen } from './src/components/LoginScreen';
import { useGlucose } from './src/hooks/useGlucose';
import { clearCredentials, loadCredentials, saveCredentials } from './src/storage/credentials';
import { clearReadings } from './src/storage/readingsStore';
import { saveSettings } from './src/storage/settings';
import { syncSurfaces } from './src/surfaces/sync';
import { colors } from './src/theme/colors';
import type { Credentials } from './src/types';

export default function App() {
  const [credentials, setCredentials] = useState<Credentials | null | undefined>(undefined);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    void loadCredentials().then((c) => {
      setCredentials(c);
      if (c) void registerBackgroundRefresh();
    });
  }, []);

  const signIn = useCallback(async (c: Credentials) => {
    await saveCredentials(c);
    void registerBackgroundRefresh();
    setAuthError(null);
    setCredentials(c);
  }, []);

  // Full sign-out: forget the login and the saved history.
  const signOut = useCallback(async () => {
    await unregisterBackgroundRefresh();
    await clearCredentials();
    await clearReadings();
    await saveSettings({ liveActivity: false });
    await syncSurfaces([]); // ends the Live Activity and blanks the widgets
    setAuthError(null);
    setCredentials(null);
  }, []);

  // Dexcom rejected the saved login (e.g. password changed): ask again but keep history.
  const reauthenticate = useCallback(async (reason: string) => {
    await clearCredentials();
    setAuthError(reason);
    setCredentials(null);
  }, []);

  if (credentials === undefined) {
    return (
      <View style={styles.center}>
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <>
      <StatusBar style="dark" />
      {credentials ? (
        <SignedIn credentials={credentials} onSignOut={signOut} onAuthFailed={reauthenticate} />
      ) : (
        <LoginScreen onSignedIn={signIn} initialError={authError} />
      )}
    </>
  );
}

function SignedIn({
  credentials,
  onSignOut,
  onAuthFailed,
}: {
  credentials: Credentials;
  onSignOut: () => void;
  onAuthFailed: (reason: string) => void;
}) {
  const glucose = useGlucose(credentials);

  useEffect(() => {
    if (glucose.authFailed) onAuthFailed(glucose.error ?? 'Please sign in again.');
  }, [glucose.authFailed, glucose.error, onAuthFailed]);

  return <Dashboard glucose={glucose} onSignOut={onSignOut} />;
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg },
});
