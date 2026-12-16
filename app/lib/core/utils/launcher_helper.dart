import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:url_launcher/url_launcher.dart';

/// Native call, SMS, and text sharing helpers with Chrome/Web clipboard fallback.
abstract final class LauncherHelper {
  static Future<bool> callPhone(String? mobile, {BuildContext? context}) async {
    final clean = _sanitizeMobile(mobile);
    if (clean == null) return false;
    final uri = Uri(scheme: 'tel', path: clean);
    bool launched = false;
    if (!kIsWeb) {
      try {
        launched = await launchUrl(uri);
      } catch (_) {
        launched = false;
      }
    }
    if (!launched) {
      await Clipboard.setData(ClipboardData(text: clean));
      if (context != null && context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              kIsWeb
                  ? 'Copied phone number ($clean) — open phone app to call'
                  : 'Dialer unavailable — copied $clean to clipboard',
            ),
          ),
        );
      }
    }
    return launched;
  }

  static Future<bool> sendSms(
    String? mobile, {
    String? body,
    BuildContext? context,
  }) async {
    final clean = _sanitizeMobile(mobile);
    if (clean == null) return false;
    final uri = Uri(
      scheme: 'sms',
      path: clean,
      queryParameters: body != null ? {'body': body} : null,
    );
    bool launched = false;
    if (!kIsWeb) {
      try {
        launched = await launchUrl(uri);
      } catch (_) {
        launched = false;
      }
    }
    if (!launched) {
      final clip = body != null && body.isNotEmpty ? '$clean: $body' : clean;
      await Clipboard.setData(ClipboardData(text: clip));
      if (context != null && context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              kIsWeb
                  ? 'Copied SMS reminder for $clean to clipboard'
                  : 'SMS app unavailable — copied reminder for $clean',
            ),
          ),
        );
      }
    }
    return launched;
  }

  static Future<void> shareTextReceipt(
    BuildContext context, {
    required String title,
    required String text,
  }) async {
    await Clipboard.setData(ClipboardData(text: text));
    if (!context.mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text('$title copied to clipboard for sharing'),
        action: kIsWeb
            ? null
            : SnackBarAction(
                label: 'SMS',
                textColor: const Color(0xFFFFC229),
                onPressed: () {
                  final uri = Uri(
                    scheme: 'sms',
                    queryParameters: {'body': text},
                  );
                  launchUrl(uri);
                },
              ),
      ),
    );
  }

  static Future<void> shareCsvExport(
    BuildContext context, {
    required String filename,
    required String csvContent,
  }) async {
    await Clipboard.setData(ClipboardData(text: csvContent));
    if (!context.mounted) return;
    final lineCount = csvContent
        .trim()
        .split('\n')
        .where((l) => l.trim().isNotEmpty)
        .length;
    final rows = lineCount > 1 ? lineCount - 1 : 0;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text('$filename CSV ($rows rows) copied to clipboard'),
      ),
    );
  }

  static String? _sanitizeMobile(String? mobile) {
    if (mobile == null) return null;
    final digits = mobile.replaceAll(RegExp(r'[^0-9+]'), '');
    return digits.isEmpty ? null : digits;
  }
}
