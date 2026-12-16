import '../../../core/network/api_client.dart';
import '../../../core/network/api_exception.dart';
import 'auth_models.dart';

class AuthRepository {
  final ApiClient _api;

  AuthRepository(this._api);

  Future<LoginResult> login({
    required String email,
    required String password,
  }) async {
    final data = await _api.post<Map<String, dynamic>>(
      '/auth/login',
      data: {'email': email.trim(), 'password': password},
      parser: (d) => Map<String, dynamic>.from(d as Map),
    );

    final token = (data['token'] ?? data['accessToken'] ?? data['sessionToken'] ?? '').toString();
    final rawUser = data['user'] is Map
        ? Map<String, dynamic>.from(data['user'] as Map)
        : data;
    final user = AuthUser.fromJson(rawUser);

    if (token.isEmpty) {
      throw const ApiException(
        code: 'TOKEN_MISSING',
        message: 'Login response did not include a mobile session token.',
      );
    }

    return LoginResult(token: token, user: user);
  }

  Future<AuthUser> me() {
    return _api.get<AuthUser>(
      '/auth/me',
      parser: (d) {
        final map = Map<String, dynamic>.from(d as Map);
        final rawUser = map['user'] is Map
            ? Map<String, dynamic>.from(map['user'] as Map)
            : map;
        return AuthUser.fromJson(rawUser);
      },
    );
  }

  Future<void> logout() async {
    try {
      await _api.post<dynamic>('/auth/logout');
    } catch (_) {
      // Clear local session regardless of transport failure on logout.
    }
  }

  Future<void> changePassword({
    required String currentPassword,
    required String newPassword,
  }) {
    return _api.post<dynamic>(
      '/auth/changePassword',
      data: {
        'currentPassword': currentPassword,
        'newPassword': newPassword,
      },
    );
  }

  Future<Map<String, dynamic>> submitAccessRequest({
    required String fullName,
    required String email,
    required String mobile,
    required String requestedRole,
    required String message,
  }) {
    return _api.post<Map<String, dynamic>>(
      '/accessRequests',
      data: {
        'fullName': fullName.trim(),
        'email': email.trim(),
        'mobile': mobile.trim(),
        'requestedRole': requestedRole,
        'message': message.trim(),
      },
      parser: (d) => d is Map ? Map<String, dynamic>.from(d) : <String, dynamic>{},
    );
  }
}
