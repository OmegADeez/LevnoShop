import React, { useState, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { productApi } from '../services/api';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Home'>;
};

export default function HomeScreen({ navigation }: Props) {
  const [productCount, setProductCount] = useState(0);

  useFocusEffect(
    useCallback(() => {
      productApi.list(1, 1).then((data) => setProductCount(data.total)).catch(() => {});
    }, [])
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>LevnoShop</Text>
        <Text style={styles.subtitle}>AI-Powered Inventory Management</Text>
      </View>

      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={[styles.button, styles.scanButton]}
          onPress={() => navigation.navigate('Camera')}
          activeOpacity={0.8}
        >
          <Text style={styles.buttonIcon}>📷</Text>
          <Text style={styles.buttonTitle}>Scan Product</Text>
          <Text style={styles.buttonDesc}>Scan & identify products instantly</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.inventoryButton]}
          onPress={() => navigation.navigate('InventoryList')}
          activeOpacity={0.8}
        >
          <Text style={styles.buttonIcon}>📦</Text>
          <View style={styles.inventoryTitleRow}>
            <Text style={styles.buttonTitle}>My Inventory</Text>
            {productCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{productCount}</Text>
              </View>
            )}
          </View>
          <Text style={styles.buttonDesc}>Manage stock, shelves & products</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.footer}>
        {productCount === 0
          ? 'Add products to your inventory to start matching'
          : `${productCount} product${productCount !== 1 ? 's' : ''} in inventory`}
      </Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    alignItems: 'center',
    paddingTop: 60,
    paddingBottom: 40,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: '#1e293b',
  },
  subtitle: {
    fontSize: 16,
    color: '#64748b',
    marginTop: 8,
  },
  buttonContainer: {
    flex: 1,
    paddingHorizontal: 24,
    gap: 20,
  },
  button: {
    borderRadius: 20,
    padding: 28,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 5,
  },
  scanButton: {
    backgroundColor: '#3b82f6',
  },
  inventoryButton: {
    backgroundColor: '#8b5cf6',
  },
  buttonIcon: {
    fontSize: 40,
    marginBottom: 12,
  },
  buttonTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#fff',
  },
  buttonDesc: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 6,
  },
  inventoryTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  badge: {
    backgroundColor: 'rgba(255,255,255,0.3)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
  footer: {
    textAlign: 'center',
    color: '#94a3b8',
    fontSize: 13,
    paddingBottom: 30,
  },
});
