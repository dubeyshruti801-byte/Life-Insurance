import 'package:flutter_secure_storage/flutter_secure_storage.dart';

/// Persists the Bearer session token in native Keystore/Keychain via
/// `flutter_secure_storage` v11+ (no deprecated `encryptedSharedPreferences`).
class TokenStorage {
  static const _tokenKey = 'li_auth_bearer_token';
  static const _onboardingKey = 'li_onboarding_seen';

  final FlutterSecureStorage _storage;

  TokenStorage([FlutterSecureStorage? storage])
      : _storage = storage ??
            const FlutterSecureStorage(
              aOptions: AndroidOptions(
                storageNamespace: 'life_insurance_secure_store',
              ),
              iOptions: IOSOptions(
                accessibility: KeychainAccessibility.first_unlock,
              ),
              mOptions: MacOsOptions(
                accessibility: KeychainAccessibility.first_unlock,
              ),
            );

  Future<String?> readToken() => _storage.read(key: _tokenKey);

  Future<void> saveToken(String token) =>
      _storage.write(key: _tokenKey, value: token);

  Future<void> clearToken() => _storage.delete(key: _tokenKey);

  Future<bool> hasSeenOnboarding() async {
    final val = await _storage.read(key: _onboardingKey);
    return val == 'true';
  }

  Future<void> markOnboardingSeen() =>
      _storage.write(key: _onboardingKey, value: 'true');
}
