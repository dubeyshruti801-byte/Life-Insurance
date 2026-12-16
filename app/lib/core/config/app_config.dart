import 'package:flutter/foundation.dart';

/// Environment configuration supplied via `--dart-define=API_URL=...`.
/// Never uses fake or stub fixture data.
abstract final class AppConfig {
  static const String _definedApiUrl = String.fromEnvironment('API_URL');

  static String get apiBaseUrl {
    if (_definedApiUrl.isNotEmpty) {
      return _definedApiUrl.endsWith('/')
          ? _definedApiUrl.substring(0, _definedApiUrl.length - 1)
          : _definedApiUrl;
    }
    if (kIsWeb && Uri.base.host.isNotEmpty) {
      final scheme = Uri.base.scheme == 'https' ? 'https' : 'http';
      return '$scheme://${Uri.base.host}:4000/api/v1';
    }
    if (!kIsWeb && defaultTargetPlatform == TargetPlatform.android) {
      return 'http://10.0.2.2:4000/api/v1';
    }
    return 'http://localhost:4000/api/v1';
  }
}
