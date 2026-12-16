import 'package:flutter_secure_storage/flutter_secure_storage.dart';

/// Persists the Bearer session token in native Keystore/Keychain via
/// `flutter_secure_storage` v11+ with an automatic in-memory fallback when
/// Web Crypto / platform keystore is unavailable (e.g. HTTP LAN IP on Web).
class TokenStorage {
  static const _tokenKey = 'li_auth_bearer_token';
  static const _onboardingKey = 'li_onboarding_seen';

  static String? _memToken;
  static bool _memSeenOnboarding = false;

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

  Future<String?> readToken() async {
    try {
      final stored = await _storage.read(key: _tokenKey);
      if (stored != null && stored.isNotEmpty) {
        _memToken = stored;
      }
      return stored ?? _memToken;
    } catch (_) {
      return _memToken;
    }
  }

  Future<void> saveToken(String token) async {
    _memToken = token;
    try {
      await _storage.write(key: _tokenKey, value: token);
    } catch (_) {
      // Fallback to in-memory token when secure storage/crypto is unavailable.
    }
  }

  Future<void> clearToken() async {
    _memToken = null;
    try {
      await _storage.delete(key: _tokenKey);
    } catch (_) {
      // In-memory token already cleared above.
    }
  }

  Future<bool> hasSeenOnboarding() async {
    try {
      final val = await _storage.read(key: _onboardingKey);
      if (val == 'true') {
        _memSeenOnboarding = true;
        return true;
      }
      return _memSeenOnboarding;
    } catch (_) {
      return _memSeenOnboarding;
    }
  }

  Future<void> markOnboardingSeen() async {
    _memSeenOnboarding = true;
    try {
      await _storage.write(key: _onboardingKey, value: 'true');
    } catch (_) {
      // Fallback to in-memory onboarding flag.
    }
  }
}
