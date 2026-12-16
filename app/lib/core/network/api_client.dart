import 'dart:convert';
import 'package:dio/dio.dart';
import '../config/app_config.dart';
import 'api_exception.dart';
import 'token_storage.dart';

typedef UnauthorizedCallback = Future<void> Function();

/// HTTP client for `/api/v1` using Dio with Bearer authentication,
/// uniform envelope unwrapping, and typed error normalization.
class ApiClient {
  final Dio _dio;
  final TokenStorage tokenStorage;
  UnauthorizedCallback? onUnauthorized;

  ApiClient({
    required this.tokenStorage,
    Dio? dio,
    this.onUnauthorized,
  }) : _dio = dio ??
            Dio(
              BaseOptions(
                baseUrl: AppConfig.apiBaseUrl,
                connectTimeout: const Duration(seconds: 12),
                receiveTimeout: const Duration(seconds: 20),
                headers: const {
                  'Content-Type': 'application/json',
                  'Accept': 'application/json',
                },
              ),
            ) {
    _dio.interceptors.add(
      InterceptorsWrapper(
        onRequest: (options, handler) async {
          final token = await tokenStorage.readToken();
          if (token != null && token.isNotEmpty) {
            options.headers['Authorization'] = 'Bearer $token';
          }
          handler.next(options);
        },
        onError: (error, handler) async {
          final statusCode = error.response?.statusCode;
          final path = error.requestOptions.path;
          final skipAuthCallback = path.contains('/auth/login');
          if (statusCode == 401 && !skipAuthCallback && onUnauthorized != null) {
            await onUnauthorized!.call();
          }
          handler.next(error);
        },
      ),
    );
  }

  Future<T> get<T>(
    String path, {
    Map<String, dynamic>? queryParameters,
    T Function(dynamic data)? parser,
  }) async {
    return _request(
      () => _dio.get<dynamic>(path, queryParameters: queryParameters),
      parser: parser,
    );
  }

  Future<String> getText(
    String path, {
    Map<String, dynamic>? queryParameters,
  }) async {
    try {
      final response = await _dio.get<String>(
        path,
        queryParameters: queryParameters,
        options: Options(
          responseType: ResponseType.plain,
          headers: const {'Accept': 'text/csv, text/plain, */*'},
        ),
      );
      return response.data ?? '';
    } on ApiException {
      rethrow;
    } on DioException catch (e) {
      throw _mapDioException(e);
    } catch (e) {
      throw ApiException.fromError(
        e,
        fallback: 'Could not download exported text. Please try again.',
      );
    }
  }

  Future<T> post<T>(
    String path, {
    dynamic data,
    Map<String, dynamic>? queryParameters,
    T Function(dynamic data)? parser,
  }) async {
    return _request(
      () => _dio.post<dynamic>(
        path,
        data: data,
        queryParameters: queryParameters,
      ),
      parser: parser,
    );
  }

  Future<T> put<T>(
    String path, {
    dynamic data,
    T Function(dynamic data)? parser,
  }) async {
    return _request(
      () => _dio.put<dynamic>(path, data: data),
      parser: parser,
    );
  }

  Future<T> patch<T>(
    String path, {
    dynamic data,
    T Function(dynamic data)? parser,
  }) async {
    return _request(
      () => _dio.patch<dynamic>(path, data: data),
      parser: parser,
    );
  }

  Future<T> _request<T>(
    Future<Response<dynamic>> Function() call, {
    T Function(dynamic data)? parser,
  }) async {
    try {
      final response = await call();
      final body = response.data;
      if (body is Map<String, dynamic>) {
        if (body['success'] == false) {
          throw _mapServerError(response.statusCode, body);
        }
        final data = body.containsKey('data') ? body['data'] : body;
        return parser != null ? parser(data) : data as T;
      }
      return parser != null ? parser(body) : body as T;
    } on ApiException {
      rethrow;
    } on DioException catch (e) {
      throw _mapDioException(e);
    } catch (e) {
      throw ApiException(
        code: 'CLIENT_PARSE_ERROR',
        message: 'Unexpected response from server: $e',
      );
    }
  }

  ApiException _mapDioException(DioException e) {
    if (e.type == DioExceptionType.connectionError ||
        e.type == DioExceptionType.connectionTimeout ||
        e.type == DioExceptionType.receiveTimeout ||
        e.type == DioExceptionType.sendTimeout) {
      return ApiException(
        code: 'OFFLINE_OR_UNREACHABLE',
        message:
            'Unable to reach the server (${_dio.options.baseUrl}). Check your network or confirm the backend is running.',
        isOffline: true,
      );
    }

    final status = e.response?.statusCode;
    var data = e.response?.data;
    if (data is String && data.trimLeft().startsWith('{')) {
      try {
        final decoded = jsonDecode(data);
        if (decoded is Map<String, dynamic>) {
          data = decoded;
        }
      } catch (_) {}
    }
    if (data is Map<String, dynamic>) {
      return _mapServerError(status, data);
    }

    if (status == 501) {
      return const ApiException(
        statusCode: 501,
        code: 'NOT_IMPLEMENTED',
        message: 'This feature endpoint is not yet enabled on the server.',
      );
    }

    return ApiException(
      statusCode: status,
      code: 'HTTP_${status ?? 'ERROR'}',
      message: e.message ?? 'Request failed. Please try again.',
    );
  }

  ApiException _mapServerError(int? status, Map<String, dynamic> body) {
    final err = body['error'];
    if (err is Map<String, dynamic>) {
      final rawFields = err['fields'];
      final mappedFields = <String, String>{};
      if (rawFields is Map) {
        for (final entry in rawFields.entries) {
          if (entry.value != null) {
            mappedFields[entry.key.toString()] = entry.value.toString();
          }
        }
      }
      final msg = err['message']?.toString();
      return ApiException(
        statusCode: status,
        code: err['code']?.toString() ?? 'API_ERROR',
        message: (msg != null && msg.isNotEmpty)
            ? msg
            : 'Request could not be completed.',
        fields: mappedFields,
      );
    }
    final fallbackMsg = body['message']?.toString();
    return ApiException(
      statusCode: status,
      code: 'API_ERROR',
      message: (fallbackMsg != null && fallbackMsg.isNotEmpty)
          ? fallbackMsg
          : 'Request could not be completed.',
    );
  }
}
