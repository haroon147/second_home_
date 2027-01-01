import 'dart:async';

import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';

import 'data/models.dart';
import 'data/repo.dart';

/// In-app alerts for new bookings (free plan: works while the app is open or in the background,
/// not after it is closed — that needs Cloud Functions + push).
class Notify {
  Notify._();
  static final _plugin = FlutterLocalNotificationsPlugin();
  static bool _ready = false;

  static const _channel = AndroidNotificationDetails(
    'bookings', 'New bookings',
    channelDescription: 'A parent booked an appointment',
    importance: Importance.high, priority: Priority.high,
  );

  static Future<void> init() async {
    if (_ready || kIsWeb) return;
    try {
      await _plugin.initialize(
        settings: const InitializationSettings(
          android: AndroidInitializationSettings('@mipmap/ic_launcher'),
          iOS: DarwinInitializationSettings(),
        ),
      );
      await _plugin.resolvePlatformSpecificImplementation<AndroidFlutterLocalNotificationsPlugin>()?.requestNotificationsPermission();
      _ready = true;
    } catch (e) {
      debugPrint('Notifications unavailable: $e');
    }
  }

  static Future<void> show(int id, String title, String body) async {
    if (!_ready) return;
    try {
      await _plugin.show(id: id, title: title, body: body, notificationDetails: const NotificationDetails(android: _channel, iOS: DarwinNotificationDetails()));
    } catch (e) {
      debugPrint('Could not show notification: $e');
    }
  }
}

/// Watches for bookings created after sign-in. [inbox] holds the ones not opened yet.
class BookingWatcher {
  BookingWatcher({String? doctorId}) {
    final started = DateTime.now().subtract(const Duration(minutes: 1));
    var first = true;
    _sub = Repo.newestBookings(doctorId: doctorId).snapshots().listen((q) {
      if (first) {
        first = false; // existing bookings are not "new"
        return;
      }
      for (final c in q.docChanges) {
        if (c.type != DocumentChangeType.added) continue;
        final b = Booking.of(c.doc);
        final at = b.createdAt;
        if (at != null && at.isBefore(started)) continue;
        if (inbox.value.any((x) => x.id == b.id)) continue;
        inbox.value = [b, ...inbox.value];
        Notify.show(b.id.hashCode & 0x7fffffff, 'New booking · ${niceTime(b.time)} ${niceDate(b.date)}',
            '${b.childName} with ${b.doctorName}${hasProof(b.paymentMethod) ? ' · payment proof attached' : ''}');
      }
    }, onError: (Object e) => debugPrint('Booking watcher: $e'));
  }

  late final StreamSubscription<QuerySnapshot<Map<String, dynamic>>> _sub;
  final inbox = ValueNotifier<List<Booking>>(const []);

  void seen(String id) => inbox.value = inbox.value.where((b) => b.id != id).toList();
  void clear() => inbox.value = const [];

  void dispose() {
    _sub.cancel();
    inbox.dispose();
  }
}
