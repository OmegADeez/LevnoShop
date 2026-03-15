import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  StyleSheet,
  Alert,
  SafeAreaView,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { matchApi } from '../services/api';
import LoadingOverlay from '../components/LoadingOverlay';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Camera'>;
};

export default function CameraScreen({ navigation }: Props) {
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const captureImage = async (useCamera: boolean) => {
    const permissionResult = useCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permissionResult.granted) {
      Alert.alert('Permission needed', 'Please grant camera/gallery permission.');
      return;
    }

    const result = useCamera
      ? await ImagePicker.launchCameraAsync({
          mediaTypes: ['images'],
          quality: 0.8,
        })
      : await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          quality: 0.8,
        });

    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
    }
  };

  const submitForMatching = async () => {
    if (!imageUri) return;

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('image', {
        uri: imageUri,
        type: 'image/jpeg',
        name: 'query.jpg',
      } as any);

      const results = await matchApi.match(formData, 5, 0.3);
      navigation.replace('MatchResults', { results });
    } catch (error: any) {
      console.error('Match failed:', error);
      Alert.alert(
        'Error',
        'Failed to match product. Make sure the backend server is running.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {imageUri ? (
        // Preview mode
        <View style={styles.previewContainer}>
          <Image source={{ uri: imageUri }} style={styles.previewImage} resizeMode="contain" />

          <View style={styles.previewButtons}>
            <TouchableOpacity
              style={[styles.actionButton, styles.retakeButton]}
              onPress={() => setImageUri(null)}
            >
              <Text style={styles.actionButtonText}>Retake</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionButton, styles.matchButton]}
              onPress={submitForMatching}
              activeOpacity={0.8}
            >
              <Text style={styles.actionButtonText}>Find Match</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        // Capture mode
        <View style={styles.captureContainer}>
          <Text style={styles.captureIcon}>🔍</Text>
          <Text style={styles.captureTitle}>Scan a Product</Text>
          <Text style={styles.captureDesc}>
            Take a photo or select from gallery to find matches in your inventory
          </Text>

          <View style={styles.captureButtons}>
            <TouchableOpacity
              style={[styles.captureButton, styles.cameraButton]}
              onPress={() => captureImage(true)}
              activeOpacity={0.8}
            >
              <Text style={styles.captureButtonIcon}>📷</Text>
              <Text style={styles.captureButtonText}>Camera</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.captureButton, styles.galleryButton]}
              onPress={() => captureImage(false)}
              activeOpacity={0.8}
            >
              <Text style={styles.captureButtonIcon}>🖼️</Text>
              <Text style={styles.captureButtonText}>Gallery</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {loading && <LoadingOverlay message="Analyzing image with AI..." />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  // Capture mode
  captureContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  captureIcon: {
    fontSize: 60,
    marginBottom: 20,
  },
  captureTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 10,
  },
  captureDesc: {
    fontSize: 15,
    color: '#94a3b8',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 40,
  },
  captureButtons: {
    flexDirection: 'row',
    gap: 16,
  },
  captureButton: {
    paddingHorizontal: 32,
    paddingVertical: 20,
    borderRadius: 16,
    alignItems: 'center',
    gap: 8,
  },
  cameraButton: {
    backgroundColor: '#3b82f6',
  },
  galleryButton: {
    backgroundColor: '#6366f1',
  },
  captureButtonIcon: {
    fontSize: 28,
  },
  captureButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  // Preview mode
  previewContainer: {
    flex: 1,
  },
  previewImage: {
    flex: 1,
    backgroundColor: '#1e293b',
  },
  previewButtons: {
    flexDirection: 'row',
    padding: 20,
    gap: 16,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  retakeButton: {
    backgroundColor: '#475569',
  },
  matchButton: {
    backgroundColor: '#22c55e',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
});
