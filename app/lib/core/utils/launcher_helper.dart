import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:url_launcher/url_launcher.dart';

/// Native call, SMS, and text sharing helpers using `url_launcher` and `Clipboard`.
abstract final class LauncherHelper {
  static Future<bool> callPhone(String? mobile) async {
    final clean = _sanitizeMobile(mobile);
    if (clean == null) return false;
    final uri = Uri(scheme: 'tel', path: clean);
    return launchUrl(uri);
  }

  static Future<bool> sendSms(String? mobile, {String? body}) async {
    final clean = _sanitizeMobile(mobile);
    if (clean == null) return false;
    final uri = Uri(
      scheme: 'sms',
      path: clean,
      queryParameters: body != null ? {'body': body} : null,
    );
    return launchUrl(uri);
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
        action: SnackBarAction(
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

  static String? _sanitizeMobile(String? mobile) {
    if (mobile == null) return null;
    final digits = mobile.replaceAll(RegExp(r'[^0-9+]'), '');
    return digits.isEmpty ? null : digits;
  }
}
