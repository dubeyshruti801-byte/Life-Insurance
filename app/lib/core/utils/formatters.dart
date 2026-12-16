import 'package:intl/intl.dart';

/// Indian numbering & ISO date formatters matching backend/web conventions.
abstract final class NbFormatters {
  static final NumberFormat _inrFormat = NumberFormat.currency(
    locale: 'en_IN',
    symbol: '₹',
    decimalDigits: 2,
  );

  static final NumberFormat _inrWholeFormat = NumberFormat.currency(
    locale: 'en_IN',
    symbol: '₹',
    decimalDigits: 0,
  );

  static final DateFormat _isoDate = DateFormat('yyyy-MM-dd');

  static String inr(num? value, {bool showZero = true}) {
    if (value == null) return showZero ? '₹0.00' : '—';
    return _inrFormat.format(value);
  }

  static String inrCompact(num? value) {
    if (value == null) return '₹0';
    return _inrWholeFormat.format(value);
  }

  static String isoDate(DateTime date) => _isoDate.format(date);

  static String dateLabel(String? iso) {
    if (iso == null || iso.trim().isEmpty) return '—';
    return iso.length >= 10 ? iso.substring(0, 10) : iso;
  }

  static String maskPan(String? pan) {
    if (pan == null || pan.length < 6) return pan ?? '—';
    return '${pan.substring(0, 2)}XXXXX${pan.substring(pan.length - 3)}';
  }

  static String humanizeEnum(String? value) {
    if (value == null || value.isEmpty) return '—';
    return value
        .replaceAll('_', ' ')
        .toLowerCase()
        .split(' ')
        .map((w) => w.isEmpty ? '' : '${w[0].toUpperCase()}${w.substring(1)}')
        .join(' ');
  }

  static num? toNum(dynamic value) {
    if (value == null) return null;
    if (value is num) return value;
    return num.tryParse(value.toString());
  }

  static int toInt(dynamic value, {int fallback = 0}) {
    if (value == null) return fallback;
    if (value is int) return value;
    if (value is num) return value.toInt();
    return int.tryParse(value.toString()) ?? fallback;
  }

  static double toDouble(dynamic value, {double fallback = 0.0}) {
    if (value == null) return fallback;
    if (value is num) return value.toDouble();
    return double.tryParse(value.toString()) ?? fallback;
  }
}
