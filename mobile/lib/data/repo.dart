import 'dart:convert';
import 'dart:typed_data';

import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/services.dart' show rootBundle;

import '../firebase_options.dart';
import 'models.dart';

/// Every Firestore read and write the staff app makes. The matching rules are in backend/firestore.rules.
class Repo {
  Repo._();
  static final db = FirebaseFirestore.instance;
  static final auth = FirebaseAuth.instance;
  static String get uid => auth.currentUser!.uid;

  // ---------- references ----------
  static DocumentReference<Map<String, dynamic>> get clinicRef => db.doc('config/clinic');
  static CollectionReference<Map<String, dynamic>> get bookings => db.collection('bookings');
  static CollectionReference<Map<String, dynamic>> get doctors => db.collection('doctors');
  static CollectionReference<Map<String, dynamic>> get services => db.collection('services');
  static CollectionReference<Map<String, dynamic>> get users => db.collection('users');
  static CollectionReference<Map<String, dynamic>> get concessions => db.collection('concessions');

  // ---------- streams ----------
  static Stream<StaffUser?> me(String uid) =>
      users.doc(uid).snapshots().map((d) => d.exists ? StaffUser.of(d) : null);

  static Stream<List<Service>> servicesStream() => services.snapshots().map(
      (q) => q.docs.map(Service.of).toList()..sort((a, b) => a.order.compareTo(b.order)));

  static Stream<List<Doctor>> doctorsStream() => doctors.snapshots().map(
      (q) => q.docs.map(Doctor.of).toList()..sort((a, b) => a.order != b.order ? a.order.compareTo(b.order) : a.name.compareTo(b.name)));

  static Stream<Doctor?> doctorStream(String id) => doctors.doc(id).snapshots().map((d) => d.exists ? Doctor.of(d) : null);

  static Stream<Booking> bookingStream(String id) => bookings.doc(id).snapshots().map(Booking.of);

  static List<Booking> _sorted(QuerySnapshot<Map<String, dynamic>> q, {bool newestFirst = false}) {
    final list = q.docs.map(Booking.of).toList()
      ..sort((a, b) {
        final c = '${a.date} ${a.time}'.compareTo('${b.date} ${b.time}');
        return newestFirst ? -c : c;
      });
    return list;
  }

  /// A doctor's bookings from today on, soonest first.
  static Stream<List<Booking>> doctorUpcoming(String doctorId) => bookings
      .where('doctorId', isEqualTo: doctorId)
      .where('date', isGreaterThanOrEqualTo: todayYmd())
      .orderBy('date')
      .limit(300)
      .snapshots()
      .map(_sorted);

  /// A doctor's past bookings, latest first.
  static Stream<List<Booking>> doctorPast(String doctorId) => bookings
      .where('doctorId', isEqualTo: doctorId)
      .where('date', isLessThan: todayYmd())
      .orderBy('date', descending: true)
      .limit(100)
      .snapshots()
      .map((q) => _sorted(q, newestFirst: true));

  /// Admin list. [filter]: 'all', 'today', 'upcoming' or a status.
  static Stream<List<Booking>> adminBookings(String filter) {
    Query<Map<String, dynamic>> q = bookings;
    if (filter == 'today') {
      return q.where('date', isEqualTo: todayYmd()).snapshots().map(_sorted);
    }
    if (filter == 'upcoming') {
      return q.where('date', isGreaterThanOrEqualTo: todayYmd()).orderBy('date').limit(300).snapshots().map(_sorted);
    }
    if (filter != 'all') q = q.where('status', isEqualTo: filter);
    return q.orderBy('createdAt', descending: true).limit(150).snapshots().map((s) => s.docs.map(Booking.of).toList());
  }

  /// Newest bookings, used to notify staff. Doctor: own only. Admin: all.
  static Query<Map<String, dynamic>> newestBookings({String? doctorId}) {
    Query<Map<String, dynamic>> q = bookings;
    if (doctorId != null) q = q.where('doctorId', isEqualTo: doctorId);
    return q.orderBy('createdAt', descending: true).limit(20);
  }

  /// Every booking made with this phone number (any doctor), newest first.
  static Future<List<Booking>> history(String phone) async {
    final q = await bookings.where('phone', whereIn: phoneVariants(phone)).orderBy('createdAt', descending: true).limit(50).get();
    return q.docs.map(Booking.of).toList();
  }

  static Stream<List<StaffUser>> usersByRole(String role) => users
      .where('role', isEqualTo: role)
      .orderBy('createdAt', descending: true)
      .limit(500)
      .snapshots()
      .map((q) => q.docs.map(StaffUser.of).toList());

  /// Paid bookings (all, or one doctor's), latest appointment first – for the wallet.
  static Stream<List<Booking>> paidStream({String? doctorId}) {
    Query<Map<String, dynamic>> q = bookings.where('paymentStatus', isEqualTo: 'verified');
    if (doctorId != null) q = bookings.where('doctorId', isEqualTo: doctorId).where('paymentStatus', isEqualTo: 'verified');
    return q.snapshots().map((s) => _sorted(s, newestFirst: true));
  }

  static Stream<QuerySnapshot<Map<String, dynamic>>> concessionsStream() =>
      concessions.orderBy('createdAt', descending: true).limit(200).snapshots();

  // ---------- booking actions ----------
  /// Changes a booking's status and/or payment. Frees the time slot when the booking stops holding it.
  static Future<void> updateBooking(Booking b, {String? status, String? paymentStatus, String? staffNote}) async {
    final batch = db.batch();
    batch.update(bookings.doc(b.id), {
      'status': ?status,
      'paymentStatus': ?paymentStatus,
      'staffNote': ?staffNote,
      'updatedAt': FieldValue.serverTimestamp(),
      'updatedBy': uid,
    });
    final next = status ?? b.status;
    if (b.holdsSlot && (next == 'cancelled' || next == 'rejected')) {
      batch.set(db.doc('slots/${b.doctorId}_${b.date}'), {'taken': FieldValue.arrayRemove([b.time])}, SetOptions(merge: true));
    }
    await batch.commit();
  }

  /// Reads a file saved by the website: uploads/{id} (details) + uploads/{id}/chunks/n (base64 text).
  static Future<(Map<String, dynamic>, Uint8List)> loadFile(String path) async {
    final meta = await db.doc(path).get();
    if (!meta.exists) throw StateError('The file was not found.');
    final chunks = await db.doc(path).collection('chunks').get();
    final parts = chunks.docs.toList()..sort((a, b) => int.parse(a.id).compareTo(int.parse(b.id)));
    return (meta.data()!, base64Decode(parts.map((d) => d['data'] as String).join()));
  }

  // ---------- dashboard ----------
  // Only simple counts and single-field filters here, so the dashboard needs no composite index.
  // Revenue is added up in the app from the paid bookings (a clinic has at most a few thousand a year).
  static Future<List<Booking>> _paidBookings({String? doctorId}) async {
    final q = await bookings.where('paymentStatus', isEqualTo: 'verified').get();
    final all = q.docs.map(Booking.of);
    return (doctorId == null ? all : all.where((b) => b.doctorId == doctorId)).toList();
  }

  static Future<Stats> stats() async {
    final today = todayYmd();
    final month = today.substring(0, 7);
    final r = await Future.wait([
      users.where('role', isEqualTo: 'patient').count().get(),
      bookings.count().get(),
      bookings.where('date', isEqualTo: today).count().get(),
      bookings.where('status', isEqualTo: 'pending').count().get(),
      bookings.where('paymentStatus', isEqualTo: 'submitted').count().get(),
      concessions.where('status', isEqualTo: 'new').count().get(),
    ]);
    final paid = await _paidBookings();
    double total(Iterable<Booking> list) => list.fold(0.0, (a, b) => a + b.fee);
    return Stats(
      patients: r[0].count ?? 0,
      bookings: r[1].count ?? 0,
      today: r[2].count ?? 0,
      pending: r[3].count ?? 0,
      proofsToCheck: r[4].count ?? 0,
      newConcessions: r[5].count ?? 0,
      revenue: total(paid),
      paidBookings: paid.length,
      monthRevenue: total(paid.where((b) => b.date.startsWith(month))),
    );
  }

  /// Bookings and paid fees for one doctor.
  static Future<(int, double)> doctorTotals(String doctorId) async {
    final count = await bookings.where('doctorId', isEqualTo: doctorId).count().get();
    final paid = await _paidBookings(doctorId: doctorId);
    return (count.count ?? 0, paid.fold(0.0, (a, b) => a + b.fee));
  }
  // ---------- admin: people ----------
  /// Creates a doctor's login without signing the admin out (uses a second Firebase app instance),
  /// plus their public profile in doctors/{uid} built from [profile]. There is only one admin.
  static Future<String> createStaffAccount({String role = 'doctor', required String email, required String password, required String name, String phone = '', Map<String, dynamic>? profile}) async {
    final second = Firebase.apps.where((a) => a.name == 'staff-create').firstOrNull ??
        await Firebase.initializeApp(name: 'staff-create', options: DefaultFirebaseOptions.currentPlatform);
    final otherAuth = FirebaseAuth.instanceFor(app: second);
    final cred = await otherAuth.createUserWithEmailAndPassword(email: email.trim(), password: password);
    final newUid = cred.user!.uid;
    await otherAuth.signOut();

    final batch = db.batch();
    batch.set(users.doc(newUid), {
      'role': role, 'name': name, 'email': email.trim().toLowerCase(), 'phone': phone, 'active': true,
      'createdAt': FieldValue.serverTimestamp(), 'createdBy': uid,
    });
    if (role == 'doctor') batch.set(doctors.doc(newUid), {...?profile, 'name': name, 'active': true, 'offDates': <String>[], 'updatedAt': FieldValue.serverTimestamp()});
    await batch.commit();
    return newUid;
  }

  static Future<void> setActive(String uid, bool active, {bool isDoctor = true}) async {
    final batch = db.batch();
    batch.update(users.doc(uid), {'active': active, 'updatedAt': FieldValue.serverTimestamp()});
    if (isDoctor) batch.set(doctors.doc(uid), {'active': active, 'updatedAt': FieldValue.serverTimestamp()}, SetOptions(merge: true));
    await batch.commit();
  }

  static Future<void> saveDoctor(String doctorId, Map<String, dynamic> profile) async {
    final batch = db.batch();
    batch.set(doctors.doc(doctorId), {...profile, 'updatedAt': FieldValue.serverTimestamp()}, SetOptions(merge: true));
    if (profile['name'] != null) batch.update(users.doc(doctorId), {'name': profile['name'], 'updatedAt': FieldValue.serverTimestamp()});
    await batch.commit();
  }

  /// The doctor's own account for "online transfer to the doctor".
  static Future<void> setPayAccount(String doctorId, Map<String, String> a) => doctors.doc(doctorId).update({
        'payAccount': {for (final k in ['bankName', 'accountTitle', 'accountNumber', 'iban']) k: (a[k] ?? '').trim()},
        'updatedAt': FieldValue.serverTimestamp(),
      });

  /// Days one way to pay is switched off (busy days), saved straight away.
  static Future<void> setPayOff(String method, List<String> dates) => clinicRef.set({
        'payOff': {method: (dates.toSet().toList()..sort())},
        'updatedAt': FieldValue.serverTimestamp(),
      }, SetOptions(merge: true));

  static Future<void> setOffDates(String doctorId, List<String> dates) =>
      doctors.doc(doctorId).update({'offDates': (dates.toSet().toList()..sort()), 'updatedAt': FieldValue.serverTimestamp()});

  // ---------- website content ----------
  /// Deletes a service, article, FAQ or package. It is also written down in config/clinic → removed,
  /// so "Fill in missing website content" never brings it back. A deleted service is taken off every
  /// doctor; bookings already made keep their record (they show the service id).
  static Future<void> deleteContent(String collection, String id) async {
    final batch = db.batch();
    batch.delete(db.collection(collection).doc(id));
    batch.set(clinicRef, {'removed': {collection: FieldValue.arrayUnion([id])}}, SetOptions(merge: true));
    if (collection == 'services') {
      for (final d in (await doctors.where('services', arrayContains: id).get()).docs) {
        batch.update(d.reference, {'services': FieldValue.arrayRemove([id]), 'updatedAt': FieldValue.serverTimestamp()});
      }
    }
    await batch.commit();
  }

  /// Future bookings still waiting or confirmed for a service (shown before deleting it).
  static Future<int> openBookingsFor(String serviceId) async {
    final q = await bookings.where('service', isEqualTo: serviceId).get();
    final today = ymd(DateTime.now());
    return q.docs.where((d) => ['pending', 'confirmed'].contains(d['status']) && '${d['date']}'.compareTo(today) >= 0).length;
  }

  static Future<Map<String, dynamic>> bundledContent() async =>
      jsonDecode(await rootBundle.loadString('assets/data/content.json')) as Map<String, dynamic>;

  /// Copies the built-in website content into Firestore. Only fills in what is missing:
  /// anything already in Firestore (e.g. edited fees or texts) is kept. Returns how many items were added.
  static Future<int> importContent() async {
    final content = await bundledContent();
    final fees = {for (final f in content['sessionFees'] as List) f['slug']: f};
    final existing = {
      for (final c in ['services', 'articles', 'faqs', 'packages'])
        c: {for (final d in (await db.collection(c).get()).docs) d.id: d.data()},
    };
    final clinic = await clinicRef.get();
    final removed = (clinic.data()?['removed'] as Map?) ?? {};
    final batch = db.batch();
    var added = 0;
    void put(String col, String id, Map<String, dynamic> full) {
      if ((removed[col] as List?)?.contains(id) ?? false) return; // the admin deleted it on purpose
      final have = existing[col]![id];
      final missing = have == null ? full : {for (final e in full.entries) if (!have.containsKey(e.key)) e.key: e.value};
      if (missing.isEmpty) return;
      if (have == null) added++;
      batch.set(db.collection(col).doc(id), missing, SetOptions(merge: true));
    }

    var i = 0;
    for (final s in content['services'] as List) {
      final fee = fees[s['slug']];
      put('services', s['slug'] as String, {
        'name': s['name'], 'unit': fee?['unit'] ?? {'en': 'per session', 'ur': 'فی سیشن'},
        'icon': s['icon'], 'color': s['color'], 'online': s['online'] == true,
        'fee': num.tryParse('${fee?['fee']}'.replaceAll(RegExp(r'[^\d.]'), '')) ?? 0,
        'short': s['short'], 'intro': s['intro'], 'who': s['who'], 'offer': s['offer'], 'session': s['session'],
        'team': s['team'] ?? [], 'active': true, 'order': i++,
      });
    }
    i = 0;
    for (final a in content['articles'] as List) {
      final sections = List<Map<String, dynamic>>.from((a['sections'] as List).map((x) => Map<String, dynamic>.from(x as Map)));
      put('articles', a['slug'] as String, {
        'title': a['title'], 'excerpt': a['excerpt'], 'icon': a['icon'], 'color': a['color'], 'readTime': a['readTime'],
        'service': a['service'] ?? '',
        'body': {'en': sectionsToText(sections, 'en'), 'ur': sectionsToText(sections, 'ur')},
        'active': true, 'order': i++,
      });
    }
    i = 0;
    for (final q in content['faqs'] as List) {
      put('faqs', 'faq${two(i + 1)}', {'q': q['q'], 'a': q['a'], 'active': true, 'order': i++});
    }
    i = 0;
    for (final p in content['packages'] as List) {
      put('packages', p['id'] as String, {
        'icon': p['icon'], 'name': p['name'], 'price': p['price'], 'features': p['features'],
        'featured': p['featured'] == true, 'active': true, 'order': i++,
      });
    }

    final c = content['clinic'] as Map<String, dynamic>;
    final clinicDefaults = <String, dynamic>{
      'name': c['name'], 'phoneDisplay': c['phoneDisplay'], 'phoneHref': c['phoneHref'], 'whatsapp': c['whatsapp'],
      'email': c['email'], 'address': c['address'], 'mapQuery': c['mapQuery'], 'hours': c['hours'],
      'payAtClinic': true, 'bankTransfer': false, 'payToDoctor': false,
      'bank': {'bankName': '', 'accountTitle': '', 'accountNumber': '', 'iban': '', 'note': {'en': '', 'ur': ''}},
      'bookingDaysAhead': 30,
    };
    final haveClinic = clinic.data() ?? {};
    final missingClinic = {for (final e in clinicDefaults.entries) if (!haveClinic.containsKey(e.key)) e.key: e.value};
    if (missingClinic.isNotEmpty) batch.set(clinicRef, missingClinic, SetOptions(merge: true));
    await batch.commit();
    return added;
  }
}
class Stats {
  Stats({required this.patients, required this.bookings, required this.today, required this.pending, required this.revenue, required this.paidBookings, required this.monthRevenue, required this.proofsToCheck, required this.newConcessions});
  final int patients, bookings, today, pending, paidBookings, proofsToCheck, newConcessions;
  final double revenue, monthRevenue;
}
