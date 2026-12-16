/// Typed exception mapped from backend `{ success: false, error: { code, message, fields } }`
/// or transport/connectivity failures.
class ApiException implements Exception {
  final int? statusCode;
  final String code;
  final String message;
  final Map<String, String> fields;
  final bool isOffline;

  const ApiException({
    this.statusCode,
    required this.code,
    required this.message,
    this.fields = const {},
    this.isOffline = false,
  });

  bool get isUnauthorized => statusCode == 401;
  bool get isForbidden => statusCode == 403;
  bool get isNotFound => statusCode == 404;
  bool get isConflict => statusCode == 409;
  bool get isBusinessRule => statusCode == 422;
  bool get isNotImplemented => statusCode == 501;

  String? fieldError(String key) => fields[key];

  static ApiException fromError(
    Object err, {
    String fallback = 'Could not complete request. Please try again.',
  }) {
    if (err is ApiException) return err;
    return ApiException(code: 'CLIENT_ERROR', message: fallback);
  }

  static String userMessage(
    Object err, {
    String fallback = 'Something went wrong. Please try again.',
  }) {
    if (err is ApiException) return err.message;
    return fallback;
  }

  @override
  String toString() => message;
}
