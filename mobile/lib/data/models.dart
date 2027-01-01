import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:flutter/material.dart' show IconData, Icons;

/// Days as stored in doctors/{id}.schedule (same keys the website reads).
const weekdays = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const weekdayNames = {
  'mon': 'Monday', 'tue': 'Tuesday', 'wed': 'Wednesday', 'thu': 'Thursday',
  'fri': 'Friday', 'sat': 'Saturday', 'sun': 'Sunday',
};

String two(int n) => n.toString().padLeft(2, '0');

/// 'YYYY-MM-DD' in local time: the format bookings use.
String ymd(DateTime d) => '${d.year}-${two(d.month)}-${two(d.day)}';
String todayYmd() => ymd(DateTime.now());
DateTime parseYmd(String s) {
  final p = s.split('-').map(int.parse).toList();
  return DateTime(p[0], p[1], p[2]);
}

int minutesOf(String hhmm) {
  final p = hhmm.split(':');
  return int.parse(p[0]) * 60 + int.parse(p[1]);
}

String hhmmOf(int minutes) => '${two(minutes ~/ 60)}:${two(minutes % 60)}';

/// '14:30' → '2:30 PM'
String niceTime(String hhmm) {
  if (!RegExp(r'^\d{2}:\d{2}$').hasMatch(hhmm)) return hhmm;
  final m = minutesOf(hhmm);
  final h = m ~/ 60;
  final h12 = h % 12 == 0 ? 12 : h % 12;
  return '$h12:${two(m % 60)} ${h < 12 ? 'AM' : 'PM'}';
}

const _months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const _days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/// '2027-01-05' → 'Tue 5 Jan 2027'
String niceDate(String s) {
  try {
    final d = parseYmd(s);
    return '${_days[d.weekday - 1]} ${d.day} ${_months[d.month - 1]} ${d.year}';
  } catch (_) {
    return s;
  }
}

String money(num? n) {
  final v = (n ?? 0).round();
  final s = v.abs().toString().replaceAllMapped(RegExp(r'\B(?=(\d{3})+(?!\d))'), (_) => ',');
  return 'Rs $s';
}

/// Pakistani mobile numbers: 03XXXXXXXXX, 923XXXXXXXXX or +923XXXXXXXXX.
bool isPkPhone(String v) => RegExp(r'^(\+92|92|0)3\d{9}$').hasMatch(v.replaceAll(RegExp(r'[\s-]'), ''));

/// One working span on one weekday.
class Span {
  const Span(this.start, this.end);
  final String start;
  final String end;
  Map<String, dynamic> toMap() => {'start': start, 'end': end};
  static Span? from(Object? v) {
    if (v is Map && v['start'] is String && v['end'] is String) return Span(v['start'] as String, v['end'] as String);
    return null;
  }
}

/// The appointment times a doctor offers on [date] (before removing booked ones).
List<String> slotsFor({required Map<String, Span> schedule, required int slotMinutes, required List<String> offDates, required DateTime date}) {
  if (offDates.contains(ymd(date))) return const [];
  final span = schedule[weekdays[date.weekday - 1]];
  if (span == null || slotMinutes <= 0) return const [];
  final out = <String>[];
  for (var t = minutesOf(span.start); t + slotMinutes <= minutesOf(span.end); t += slotMinutes) {
    out.add(hhmmOf(t));
  }
  return out;
}

class Service {
  Service(this.id, this.data);
  final String id;
  final Map<String, dynamic> data;
  String get name => (data['name'] is Map ? data['name']['en'] : data['name'])?.toString() ?? id;
  String get nameUr => (data['name'] is Map ? data['name']['ur'] : '')?.toString() ?? '';
  num get fee => (data['fee'] as num?) ?? 0;
  String get unit => (data['unit'] is Map ? data['unit']['en'] : data['unit'])?.toString() ?? '';
  bool get active => data['active'] == true;
  bool get online => data['online'] == true;
  int get order => (data['order'] as num?)?.toInt() ?? 99;
  String get icon => data['icon']?.toString() ?? '•';
  static Service of(DocumentSnapshot<Map<String, dynamic>> d) => Service(d.id, d.data() ?? {});
}

/// The three ways a parent can pay (booking.paymentMethod): label and icon.
const payMethods = <String, (String, IconData)>{
  'bank': ('Online to the clinic', Icons.account_balance_outlined),
  'doctor': ('Online to the doctor', Icons.medical_services_outlined),
  'clinic': ('At the clinic', Icons.storefront_outlined),
};
String payLabel(String method) => (payMethods[method] ?? payMethods['clinic']!).$1;

/// Online payments (to the clinic or to the doctor) come with a screenshot that staff check.
bool hasProof(String method) => method == 'bank' || method == 'doctor';

class Doctor {
  Doctor(this.id, this.data);
  final String id;
  final Map<String, dynamic> data;
  String get name => data['name']?.toString() ?? '';
  String get title => data['title']?.toString() ?? '';
  String get bio => data['bio']?.toString() ?? '';
  List<String> get qualifications => List<String>.from(data['qualifications'] ?? const []);
  bool get active => data['active'] == true;
  List<String> get services => List<String>.from(data['services'] ?? const []);
  List<String> get offDates => List<String>.from(data['offDates'] ?? const [])..sort();

  /// Their own account for "online transfer to the doctor" (bankName, accountTitle, accountNumber, iban).
  Map<String, String> get payAccount {
    final a = data['payAccount'];
    return {for (final k in ['bankName', 'accountTitle', 'accountNumber', 'iban']) k: a is Map ? '${a[k] ?? ''}' : ''};
  }

  bool get hasPayAccount => payAccount['accountNumber']!.isNotEmpty;
  int get slotMinutes => (data['slotMinutes'] as num?)?.toInt() ?? 60;
  int get order => (data['order'] as num?)?.toInt() ?? 99;
  Map<String, Span> get schedule {
    final raw = data['schedule'];
    final out = <String, Span>{};
    if (raw is Map) {
      for (final d in weekdays) {
        final s = Span.from(raw[d]);
        if (s != null) out[d] = s;
      }
    }
    return out;
  }

  String get scheduleSummary {
    final s = schedule;
    if (s.isEmpty) return 'No timings set';
    return weekdays.where(s.containsKey).map((d) => '${d[0].toUpperCase()}${d.substring(1)} ${niceTime(s[d]!.start)}–${niceTime(s[d]!.end)}').join(' · ');
  }

  static Doctor of(DocumentSnapshot<Map<String, dynamic>> d) => Doctor(d.id, d.data() ?? {});
}

class StaffUser {
  StaffUser(this.id, this.data);
  final String id;
  final Map<String, dynamic> data;
  String get role => data['role']?.toString() ?? '';
  String get name => data['name']?.toString() ?? '';
  String get email => data['email']?.toString() ?? '';
  String get phone => data['phone']?.toString() ?? '';
  bool get active => data['active'] == true;
  DateTime? get createdAt => (data['createdAt'] as Timestamp?)?.toDate();
  static StaffUser of(DocumentSnapshot<Map<String, dynamic>> d) => StaffUser(d.id, d.data() ?? {});
}

const bookingStatuses = ['pending', 'confirmed', 'completed', 'no_show', 'cancelled', 'rejected'];
const statusLabels = {
  'pending': 'Waiting for you', 'confirmed': 'Confirmed', 'completed': 'Completed',
  'no_show': 'No-show', 'cancelled': 'Cancelled', 'rejected': 'Rejected',
};
const paymentLabels = {
  'unpaid': 'Pay at clinic', 'submitted': 'Proof to check', 'verified': 'Paid', 'rejected': 'Proof rejected',
};

class Booking {
  Booking(this.id, this.data);
  final String id;
  final Map<String, dynamic> data;
  String s(String k) => data[k]?.toString() ?? '';
  String get reference => s('reference');
  String get service => s('service');
  String get doctorId => s('doctorId');
  String get doctorName => s('doctorName');
  String get mode => s('mode');
  String get date => s('date');
  String get time => s('time');
  String get childName => s('childName');
  String get childAge => s('childAge');
  String get parentName => s('parentName');
  String get phone => s('phone');
  String get notes => s('notes');
  String get staffNote => s('staffNote');
  num get fee => (data['fee'] as num?) ?? 0;
  String get paymentMethod => s('paymentMethod');
  String get paymentStatus => s('paymentStatus');
  String get paymentProofPath => s('paymentProofPath');
  String get status => s('status');
  String? get patientUid => data['patientUid'] as String?;
  DateTime? get createdAt => (data['createdAt'] as Timestamp?)?.toDate();

  /// Still holds its time slot (so cancelling/rejecting must free it).
  bool get holdsSlot => status == 'pending' || status == 'confirmed';
  bool get isPast => date.compareTo(todayYmd()) < 0;

  static Booking of(DocumentSnapshot<Map<String, dynamic>> d) => Booking(d.id, d.data() ?? {});
}

/// Article sections ({h, p, list} per language) → the plain text the admin edits:
/// blocks separated by a blank line, "## " heading, "- " list items. The website reads it back (parseBody).
String sectionsToText(List<Map<String, dynamic>> sections, String lang) {
  String? pick(Object? v) => v is Map ? (v[lang] ?? v['en'])?.toString() : v?.toString();
  final blocks = <String>[];
  for (final s in sections) {
    final lines = <String>[];
    final h = pick(s['h']);
    if (h != null && h.isNotEmpty) lines.add('## $h');
    final p = pick(s['p']);
    if (p != null && p.isNotEmpty) lines.add(p);
    final list = s['list'];
    final items = list is Map ? (list[lang] ?? list['en']) : list;
    if (items is List) lines.addAll(items.map((x) => '- $x'));
    if (lines.isNotEmpty) blocks.add(lines.join('\n'));
  }
  return blocks.join('\n\n');
}

/// Same digits regardless of how the parent typed them: 03001234567.
String normalPhone(String v) {
  final d = v.replaceAll(RegExp(r'[^\d]'), '');
  if (d.startsWith('92') && d.length == 12) return '0${d.substring(2)}';
  return d;
}

/// All the forms a number may have been saved in, for finding a returning patient.
List<String> phoneVariants(String v) {
  final local = normalPhone(v);
  if (!local.startsWith('0')) return [v];
  final rest = local.substring(1);
  return {v, local, '92$rest', '+92$rest'}.toList();
}

/// One stretch of time for the wallet: dates as 'YYYY-MM-DD', both ends included.
class Period {
  const Period(this.key, this.label, this.from, this.to);
  final String key;
  final String label;
  final String from;
  final String to;
  bool has(String date) => date.compareTo(from) >= 0 && date.compareTo(to) <= 0;
}

/// Today, this week (Monday–Sunday), this month and all time.
/// A paid fee counts on its appointment date (bookings keep no separate "paid on" date).
List<Period> walletPeriods([DateTime? now]) {
  final n = now ?? DateTime.now();
  final day = DateTime(n.year, n.month, n.day);
  final monday = day.subtract(Duration(days: day.weekday - 1));
  return [
    Period('today', 'Today', ymd(day), ymd(day)),
    Period('week', 'This week', ymd(monday), ymd(monday.add(const Duration(days: 6)))),
    Period('month', 'This month', ymd(DateTime(day.year, day.month, 1)), ymd(DateTime(day.year, day.month + 1, 0))),
    const Period('total', 'All time', '0000-00-00', '9999-12-31'),
  ];
}

/// Money and number of payments in a period.
class Earning {
  const Earning(this.period, this.sum, this.count);
  final Period period;
  final num sum;
  final int count;
}

List<Earning> earnings(List<Booking> paid, [DateTime? now]) => [
      for (final p in walletPeriods(now))
        Earning(p, paid.where((b) => p.has(b.date)).fold<num>(0, (a, b) => a + b.fee), paid.where((b) => p.has(b.date)).length),
    ];
