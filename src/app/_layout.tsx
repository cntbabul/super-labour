import '../../global.css';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppContextProvider } from '../context/AppContext';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppContextProvider>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerStyle: {
              backgroundColor: '#111328',
            },
            headerTintColor: '#FFFFFF',
            headerTitleStyle: {
              fontWeight: 'bold',
            },
          }}
        >
          <Stack.Screen name="(auth)/login" options={{ headerShown: false }} />
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen
            name="create-site"
            options={{ title: 'Create Work Site', presentation: 'modal' }}
          />
          <Stack.Screen
            name="add-labor"
            options={{ title: 'Add New Worker', presentation: 'modal' }}
          />
          <Stack.Screen
            name="add-transaction"
            options={{ title: 'Add Transaction', presentation: 'modal' }}
          />
          <Stack.Screen
            name="labor-details"
            options={{ headerShown: false }}
          />
        </Stack>

      </AppContextProvider>
    </SafeAreaProvider>
  );
}
