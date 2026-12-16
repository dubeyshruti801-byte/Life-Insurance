import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/network/api_exception.dart';
import '../../../core/network/api_providers.dart';
import '../data/auth_models.dart';
import '../data/auth_repository.dart';

class AuthState {
  final bool initialized;
  final bool seenOnboarding;
  final AuthUser? user;
  final String? sessionNotice;

  const AuthState({
    this.initialized = false,
    this.seenOnboarding = false,
    this.user,
    this.sessionNotice,
  });

  bool get isAuthenticated => user != null && user!.isAllowedOnMobile;

  AuthState copyWith({
    bool? initialized,
    bool? seenOnboarding,
    AuthUser? user,
    bool clearUser = false,
    String? sessionNotice,
    bool clearNotice = false,
  }) {
    return AuthState(
      initialized: initialized ?? this.initialized,
      seenOnboarding: seenOnboarding ?? this.seenOnboarding,
      user: clearUser ? null : (user ?? this.user),
      sessionNotice: clearNotice ? null : (sessionNotice ?? this.sessionNotice),
    );
  }
}

final authRepositoryProvider = Provider<AuthRepository>((ref) {
  return AuthRepository(ref.watch(apiClientProvider));
});

final authProvider = NotifierProvider<AuthNotifier, AuthState>(AuthNotifier.new);

/// Listenable bridge so `go_router` refreshes cleanly on auth transitions.
class AuthRouterBridge extends ChangeNotifier {
  void notify() => notifyListeners();
}

final authRouterBridgeProvider = Provider<AuthRouterBridge>((ref) {
  final bridge = AuthRouterBridge();
  ref.listen<AuthState>(authProvider, (_, _) => bridge.notify());
  ref.onDispose(bridge.dispose);
  return bridge;
});

class AuthNotifier extends Notifier<AuthState> {
  @override
  AuthState build() {
    final api = ref.watch(apiClientProvider);
    api.onUnauthorized = handleUnauthorized;
    return const AuthState();
  }

  Future<void> initialize() async {
    final storage = ref.read(tokenStorageProvider);
    final repo = ref.read(authRepositoryProvider);

    bool seen = false;
    String? token;
    try {
      seen = await storage.hasSeenOnboarding();
      token = await storage.readToken();
    } catch (_) {
      seen = false;
      token = null;
    }
    if (token == null || token.isEmpty) {
      if (!ref.mounted) return;
      state = AuthState(initialized: true, seenOnboarding: seen);
      return;
    }

    try {
      final user = await repo.me();
      if (!user.isAllowedOnMobile) {
        try {
          await repo.logout();
        } catch (_) {}
        await storage.clearToken();
        if (!ref.mounted) return;
        state = AuthState(
          initialized: true,
          seenOnboarding: seen,
          sessionNotice: 'Please use the web portal',
        );
        return;
      }
      if (!ref.mounted) return;
      state = AuthState(initialized: true, seenOnboarding: seen, user: user);
    } catch (_) {
      await storage.clearToken();
      if (!ref.mounted) return;
      state = AuthState(initialized: true, seenOnboarding: seen);
    }
  }

  Future<void> completeOnboarding() async {
    await ref.read(tokenStorageProvider).markOnboardingSeen();
    if (!ref.mounted) return;
    state = state.copyWith(seenOnboarding: true);
  }

  Future<void> login({
    required String email,
    required String password,
  }) async {
    final storage = ref.read(tokenStorageProvider);
    final repo = ref.read(authRepositoryProvider);

    final result = await repo.login(email: email.trim(), password: password);
    await storage.saveToken(result.token);

    if (!result.user.isAllowedOnMobile) {
      try {
        await repo.logout();
      } catch (_) {}
      await storage.clearToken();
      throw const ApiException(
        statusCode: 403,
        code: 'STAFF_WEB_ONLY',
        message: 'Please use the web portal',
      );
    }

    if (!ref.mounted) return;
    state = state.copyWith(
      initialized: true,
      seenOnboarding: true,
      user: result.user,
      clearNotice: true,
    );
  }

  Future<void> logout() async {
    final storage = ref.read(tokenStorageProvider);
    final repo = ref.read(authRepositoryProvider);
    try {
      await repo.logout();
    } catch (_) {}
    await storage.clearToken();
    if (!ref.mounted) return;
    state = state.copyWith(clearUser: true, clearNotice: true);
  }

  Future<void> handleUnauthorized() async {
    await ref.read(tokenStorageProvider).clearToken();
    if (!ref.mounted) return;
    state = state.copyWith(
      clearUser: true,
      sessionNotice: 'Your session ended after inactivity. Please sign in again.',
    );
  }

  void clearNotice() {
    state = state.copyWith(clearNotice: true);
  }
}
