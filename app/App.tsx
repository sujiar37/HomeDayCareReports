import React from 'react';
import { SafeAreaView, StyleSheet } from 'react-native';
import DailyReport from './screens/DailyReport';

export default function App() {
  return (
    <SafeAreaView style={styles.container}>
      <DailyReport />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' }
});