import React, { useState } from 'react';
import {
  View,
  Text,
  Image,
  FlatList,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  SafeAreaView,
  Alert,
} from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';
import { RootStackParamList, MatchCandidate } from '../types';
import { productApi, getImageUrl } from '../services/api';
import ConfidenceBadge from '../components/ConfidenceBadge';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'MatchResults'>;
  route: RouteProp<RootStackParamList, 'MatchResults'>;
};

export default function MatchResultsScreen({ navigation, route }: Props) {
  const { results } = route.params;
  const [candidates, setCandidates] = useState<MatchCandidate[]>(results.candidates);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editQty, setEditQty] = useState('');
  const [saving, setSaving] = useState(false);

  const startEditing = (candidate: MatchCandidate) => {
    setEditingId(candidate.product.id);
    setEditQty(String(candidate.product.quantity));
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditQty('');
  };

  const saveStock = async (productId: number) => {
    const qty = parseInt(editQty, 10);
    if (isNaN(qty) || qty < 0) {
      Alert.alert('Invalid', 'Please enter a valid quantity (0 or more).');
      return;
    }
    setSaving(true);
    try {
      const updated = await productApi.updateStock(productId, qty);
      setCandidates((prev) =>
        prev.map((c) =>
          c.product.id === productId ? { ...c, product: updated } : c
        )
      );
      setEditingId(null);
      setEditQty('');
    } catch (error) {
      Alert.alert('Error', 'Failed to update stock.');
    } finally {
      setSaving(false);
    }
  };

  const renderCandidate = ({ item }: { item: MatchCandidate }) => {
    const isEditing = editingId === item.product.id;

    return (
      <TouchableOpacity
        style={styles.candidateCard}
        onPress={() => navigation.navigate('ProductDetail', { product: item.product })}
        activeOpacity={0.7}
      >
        <View style={styles.rankBadge}>
          <Text style={styles.rankText}>#{item.rank}</Text>
        </View>
        <Image
          source={{ uri: getImageUrl(item.product.image_url) }}
          style={styles.candidateImage}
          resizeMode="cover"
        />
        <View style={styles.candidateInfo}>
          <Text style={styles.candidateName} numberOfLines={1}>
            {item.product.name}
          </Text>
          {item.product.category && (
            <Text style={styles.candidateCategory}>{item.product.category}</Text>
          )}

          {/* Stock & Shelf info */}
          <View style={styles.metaRow}>
            <View style={[styles.stockBadge, item.product.quantity === 0 && styles.stockBadgeEmpty]}>
              <Text style={[styles.stockText, item.product.quantity === 0 && styles.stockTextEmpty]}>
                {item.product.quantity} in stock
              </Text>
            </View>
            {item.product.shelf_location && (
              <Text style={styles.shelfText}>Shelf: {item.product.shelf_location}</Text>
            )}
          </View>

          <View style={styles.confidenceRow}>
            <ConfidenceBadge score={item.similarity_score} />
          </View>

          {/* Update Stock inline editor */}
          {isEditing ? (
            <View style={styles.editRow}>
              <TextInput
                style={styles.editInput}
                value={editQty}
                onChangeText={setEditQty}
                keyboardType="number-pad"
                autoFocus
                selectTextOnFocus
              />
              <TouchableOpacity
                style={styles.editSaveBtn}
                onPress={() => saveStock(item.product.id)}
                disabled={saving}
              >
                <Text style={styles.editSaveBtnText}>{saving ? '...' : 'Save'}</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={cancelEditing}>
                <Text style={styles.editCancelText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={styles.updateStockBtn}
              onPress={() => startEditing(item)}
            >
              <Text style={styles.updateStockBtnText}>Update Stock</Text>
            </TouchableOpacity>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header stats */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>
          {candidates.length > 0 ? 'Match Results' : 'No Matches Found'}
        </Text>
        <Text style={styles.headerStats}>
          Searched {results.total_products_searched} products in{' '}
          {results.match_time_ms.toFixed(0)}ms
        </Text>
      </View>

      {candidates.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>🔍</Text>
          <Text style={styles.emptyTitle}>No matching products</Text>
          <Text style={styles.emptyText}>
            This product wasn't found in your inventory. Try adding it first.
          </Text>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => navigation.navigate('AddProduct')}
          >
            <Text style={styles.addButtonText}>Add to Inventory</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={candidates}
          keyExtractor={(item) => item.product.id.toString()}
          renderItem={renderCandidate}
          contentContainerStyle={styles.list}
        />
      )}

      {/* Scan Again button */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.scanAgainButton}
          onPress={() => navigation.replace('Camera')}
          activeOpacity={0.8}
        >
          <Text style={styles.scanAgainText}>Scan Another Product</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1e293b',
  },
  headerStats: {
    fontSize: 13,
    color: '#94a3b8',
    marginTop: 4,
  },
  list: {
    padding: 16,
    paddingBottom: 100,
  },
  candidateCard: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  rankBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: '#1e293b',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
    zIndex: 1,
  },
  rankText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
  },
  candidateImage: {
    width: 90,
    height: 90,
    borderRadius: 12,
    backgroundColor: '#f3f4f6',
  },
  candidateInfo: {
    flex: 1,
    marginLeft: 14,
    justifyContent: 'center',
  },
  candidateName: {
    fontSize: 17,
    fontWeight: '600',
    color: '#1f2937',
  },
  candidateCategory: {
    fontSize: 13,
    color: '#6b7280',
    marginTop: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  stockBadge: {
    backgroundColor: '#dcfce7',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  stockBadgeEmpty: {
    backgroundColor: '#fee2e2',
  },
  stockText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#16a34a',
  },
  stockTextEmpty: {
    color: '#dc2626',
  },
  shelfText: {
    fontSize: 12,
    color: '#6b7280',
  },
  confidenceRow: {
    marginTop: 4,
  },
  editRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
  editInput: {
    width: 60,
    height: 32,
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 8,
    fontSize: 14,
    textAlign: 'center',
    color: '#1f2937',
    backgroundColor: '#fff',
  },
  editSaveBtn: {
    backgroundColor: '#22c55e',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  editSaveBtnText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 13,
  },
  editCancelText: {
    color: '#6b7280',
    fontSize: 13,
  },
  updateStockBtn: {
    alignSelf: 'flex-start',
    backgroundColor: '#eff6ff',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    marginTop: 6,
  },
  updateStockBtnText: {
    color: '#3b82f6',
    fontSize: 12,
    fontWeight: '600',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyIcon: {
    fontSize: 60,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#9ca3af',
    textAlign: 'center',
    marginBottom: 24,
  },
  addButton: {
    backgroundColor: '#3b82f6',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
  },
  addButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
  footer: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  scanAgainButton: {
    backgroundColor: '#3b82f6',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  scanAgainText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '700',
  },
});
