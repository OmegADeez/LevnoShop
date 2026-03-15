import React, { useState } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  SafeAreaView,
} from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';
import { RootStackParamList, Product } from '../types';
import { productApi, getImageUrl } from '../services/api';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'ProductDetail'>;
  route: RouteProp<RootStackParamList, 'ProductDetail'>;
};

export default function ProductDetailScreen({ navigation, route }: Props) {
  const [product, setProduct] = useState<Product>(route.params.product);
  const [updatingStock, setUpdatingStock] = useState(false);

  const updateStock = async (delta: number) => {
    const newQty = Math.max(0, product.quantity + delta);
    setUpdatingStock(true);
    try {
      const updated = await productApi.updateStock(product.id, newQty);
      setProduct(updated);
    } catch (error) {
      Alert.alert('Error', 'Failed to update stock.');
    } finally {
      setUpdatingStock(false);
    }
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Product',
      `Are you sure you want to delete "${product.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await productApi.delete(product.id);
              navigation.goBack();
            } catch (error) {
              Alert.alert('Error', 'Failed to delete product.');
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Image
          source={{ uri: getImageUrl(product.image_url) }}
          style={styles.image}
          resizeMode="cover"
        />

        <View style={styles.content}>
          <Text style={styles.name}>{product.name}</Text>

          {product.category && (
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryText}>{product.category}</Text>
            </View>
          )}

          {/* Stock Section */}
          <Text style={styles.sectionTitle}>Stock</Text>
          <View style={styles.stockSection}>
            <TouchableOpacity
              style={styles.stockBtn}
              onPress={() => updateStock(-1)}
              disabled={updatingStock || product.quantity === 0}
            >
              <Text style={styles.stockBtnText}>-</Text>
            </TouchableOpacity>
            <View style={[styles.stockDisplay, product.quantity === 0 && styles.stockDisplayEmpty]}>
              <Text style={[styles.stockCount, product.quantity === 0 && styles.stockCountEmpty]}>
                {product.quantity}
              </Text>
              <Text style={styles.stockLabel}>in stock</Text>
            </View>
            <TouchableOpacity
              style={styles.stockBtn}
              onPress={() => updateStock(1)}
              disabled={updatingStock}
            >
              <Text style={styles.stockBtnText}>+</Text>
            </TouchableOpacity>
          </View>

          {/* Shelf Location */}
          <Text style={styles.sectionTitle}>Shelf Location</Text>
          <Text style={styles.shelfText}>
            {product.shelf_location || 'Not assigned'}
          </Text>

          {product.description && (
            <>
              <Text style={styles.sectionTitle}>Description</Text>
              <Text style={styles.description}>{product.description}</Text>
            </>
          )}

          <Text style={styles.sectionTitle}>Status</Text>
          <View style={styles.statusRow}>
            <View
              style={[
                styles.statusDot,
                {
                  backgroundColor:
                    product.embedding_status === 'ready'
                      ? '#22c55e'
                      : product.embedding_status === 'pending'
                      ? '#f59e0b'
                      : '#ef4444',
                },
              ]}
            />
            <Text style={styles.statusText}>
              {product.embedding_status === 'ready'
                ? 'AI embedding ready - product can be matched'
                : product.embedding_status === 'pending'
                ? 'Embedding is processing...'
                : 'Embedding failed - try re-uploading the image'}
            </Text>
          </View>

          <Text style={styles.sectionTitle}>Info</Text>
          <Text style={styles.infoText}>Added: {new Date(product.created_at).toLocaleDateString()}</Text>
          <Text style={styles.infoText}>Updated: {new Date(product.updated_at).toLocaleDateString()}</Text>
        </View>

        <TouchableOpacity style={styles.deleteButton} onPress={handleDelete}>
          <Text style={styles.deleteButtonText}>Delete Product</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  scroll: {
    paddingBottom: 40,
  },
  image: {
    width: '100%',
    height: 300,
    backgroundColor: '#f3f4f6',
  },
  content: {
    padding: 20,
  },
  name: {
    fontSize: 28,
    fontWeight: '800',
    color: '#1e293b',
  },
  categoryBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#eff6ff',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 8,
  },
  categoryText: {
    fontSize: 14,
    color: '#3b82f6',
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#6b7280',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 20,
    marginBottom: 8,
  },
  stockSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  stockBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#e5e7eb',
    justifyContent: 'center',
    alignItems: 'center',
  },
  stockBtnText: {
    fontSize: 24,
    fontWeight: '700',
    color: '#374151',
  },
  stockDisplay: {
    alignItems: 'center',
    backgroundColor: '#dcfce7',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 12,
    minWidth: 80,
  },
  stockDisplayEmpty: {
    backgroundColor: '#fee2e2',
  },
  stockCount: {
    fontSize: 28,
    fontWeight: '800',
    color: '#16a34a',
  },
  stockCountEmpty: {
    color: '#dc2626',
  },
  stockLabel: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 2,
  },
  shelfText: {
    fontSize: 16,
    color: '#374151',
  },
  description: {
    fontSize: 16,
    color: '#374151',
    lineHeight: 24,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 8,
  },
  statusText: {
    fontSize: 14,
    color: '#374151',
  },
  infoText: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 4,
  },
  deleteButton: {
    marginHorizontal: 20,
    marginTop: 20,
    backgroundColor: '#fee2e2',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  deleteButtonText: {
    color: '#ef4444',
    fontSize: 16,
    fontWeight: '600',
  },
});
