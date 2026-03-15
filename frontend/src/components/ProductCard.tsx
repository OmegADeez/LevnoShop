import React from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity } from 'react-native';
import { Product } from '../types';
import { getImageUrl } from '../services/api';

interface Props {
  product: Product;
  onPress?: () => void;
}

export default function ProductCard({ product, onPress }: Props) {
  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.7}>
      <Image
        source={{ uri: getImageUrl(product.image_url) }}
        style={styles.image}
        resizeMode="cover"
      />
      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>
          {product.name}
        </Text>
        <View style={styles.metaRow}>
          {product.category && (
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryText}>{product.category}</Text>
            </View>
          )}
          <View style={[styles.qtyBadge, product.quantity === 0 && styles.qtyBadgeEmpty]}>
            <Text style={[styles.qtyText, product.quantity === 0 && styles.qtyTextEmpty]}>
              Qty: {product.quantity}
            </Text>
          </View>
        </View>
        {product.shelf_location && (
          <Text style={styles.shelfText}>Shelf: {product.shelf_location}</Text>
        )}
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
              ? 'Ready for matching'
              : product.embedding_status === 'pending'
              ? 'Processing...'
              : 'Embedding failed'}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 12,
    marginHorizontal: 16,
    marginVertical: 6,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  image: {
    width: 80,
    height: 80,
    borderRadius: 8,
    backgroundColor: '#f3f4f6',
  },
  info: {
    flex: 1,
    marginLeft: 12,
    justifyContent: 'center',
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
    flexWrap: 'wrap',
  },
  categoryBadge: {
    backgroundColor: '#eff6ff',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  categoryText: {
    fontSize: 12,
    color: '#3b82f6',
    fontWeight: '500',
  },
  qtyBadge: {
    backgroundColor: '#f0fdf4',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  qtyBadgeEmpty: {
    backgroundColor: '#fef2f2',
  },
  qtyText: {
    fontSize: 12,
    color: '#16a34a',
    fontWeight: '600',
  },
  qtyTextEmpty: {
    color: '#ef4444',
  },
  shelfText: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 2,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  statusText: {
    fontSize: 11,
    color: '#9ca3af',
  },
});
