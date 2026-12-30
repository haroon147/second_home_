import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:second_home/data/models.dart';
import 'package:second_home/main.dart';
import 'package:second_home/screens/login.dart';
import 'package:second_home/ui.dart';

void main() {
  GoogleFonts.config.allowRuntimeFetching = false;

  group('wallet', () {
    // Wednesday 30 Dec 2026
    final now = DateTime(2026, 12, 30, 15);
    Booking paid(String date, num fee) => Booking('x$date$fee', {'date': date, 'fee': fee, 'paymentStatus': 'verified'});

    test('periods: week runs Monday to Sunday, month to its last day', () {
      final p = {for (final x in walletPeriods(now)) x.key: x};
      expect((p['today']!.from, p['today']!.to), ('2026-12-30', '2026-12-30'));
      expect((p['week']!.from, p['week']!.to), ('2026-12-28', '2027-01-03'));
      expect((p['month']!.from, p['month']!.to), ('2026-12-01', '2026-12-31'));
    });

    test('earnings add up fees per period', () {
      final list = [paid('2026-12-30', 3000), paid('2026-12-28', 2000), paid('2027-01-02', 1000), paid('2026-12-27', 500), paid('2026-11-30', 4000)];
      final e = {for (final x in earnings(list, now)) x.period.key: x};
      expect((e['today']!.sum, e['today']!.count), (3000, 1));
      expect((e['week']!.sum, e['week']!.count), (6000, 3)); // Mon 28 – Sun 3; Sun 27 is last week
      expect((e['month']!.sum, e['month']!.count), (5500, 3)); // December only
      expect((e['total']!.sum, e['total']!.count), (10500, 5));
    });

    test('a Sunday belongs to the week that started on Monday', () {
      final p = walletPeriods(DateTime(2027, 1, 3));
      expect((p[1].from, p[1].to), ('2026-12-28', '2027-01-03'));
    });
  });

  group('doctor timings', () {
    const week = {'mon': Span('09:00', '13:00'), 'sat': Span('10:00', '12:30')};
    final monday = DateTime(2027, 1, 4); // a Monday
    final sunday = DateTime(2027, 1, 10);

    test('hourly slots inside the working span', () {
      expect(slotsFor(schedule: week, slotMinutes: 60, offDates: const [], date: monday), ['09:00', '10:00', '11:00', '12:00']);
    });

    test('a slot that would run past closing is dropped', () {
      expect(slotsFor(schedule: week, slotMinutes: 60, offDates: const [], date: DateTime(2027, 1, 9)), ['10:00', '11:00']);
      expect(slotsFor(schedule: week, slotMinutes: 30, offDates: const [], date: DateTime(2027, 1, 9)), ['10:00', '10:30', '11:00', '11:30', '12:00']);
    });

    test('days off and leave days have no slots', () {
      expect(slotsFor(schedule: week, slotMinutes: 60, offDates: const [], date: sunday), isEmpty);
      expect(slotsFor(schedule: week, slotMinutes: 60, offDates: const ['2027-01-04'], date: monday), isEmpty);
    });
  });

  group('formatting', () {
    test('times, dates and money', () {
      expect(niceTime('09:00'), '9:00 AM');
      expect(niceTime('12:30'), '12:30 PM');
      expect(niceTime('00:15'), '12:15 AM');
      expect(niceTime('17:00'), '5:00 PM');
      expect(niceDate('2027-01-05'), 'Tue 5 Jan 2027');
      expect(money(1234567), 'Rs 1,234,567');
      expect(money(500), 'Rs 500');
    });

    test('phone numbers', () {
      expect(isPkPhone('0300 1234567'), isTrue);
      expect(isPkPhone('+923001234567'), isTrue);
      expect(isPkPhone('042123456'), isFalse);
      expect(normalPhone('+92 300-1234567'), '03001234567');
      expect(phoneVariants('03001234567'), containsAll(['03001234567', '923001234567', '+923001234567']));
      expect(waNumber('0300 1234567'), '923001234567');
    });
  });

  test('article sections become editable text the website can read back', () {
    final text = sectionsToText([
      {'p': {'en': 'Intro.', 'ur': 'تعارف'}},
      {'h': {'en': 'Signs', 'ur': 'علامات'}, 'list': {'en': ['a', 'b'], 'ur': ['ا', 'ب']}},
      {'h': {'en': 'Tip', 'ur': 'مشورہ'}, 'p': {'en': 'Do this.', 'ur': 'یہ کریں'}},
    ], 'en');
    expect(text, 'Intro.\n\n## Signs\n- a\n- b\n\n## Tip\nDo this.');
  });

  testWidgets('login screen shows sign in and reset password', (tester) async {
    await tester.pumpWidget(const StaffApp(home: LoginScreen()));
    await tester.pump();
    expect(find.text('Second Home'), findsOneWidget);
    expect(find.text('Sign in'), findsOneWidget);
    expect(find.text('Forgot password?'), findsOneWidget);

    await tester.tap(find.text('Sign in'));
    await tester.pump();
    expect(find.text('Enter your email'), findsOneWidget);
    expect(find.text('Enter your password'), findsOneWidget);
  });

  testWidgets('status pills use readable labels', (tester) async {
    await tester.pumpWidget(const MaterialApp(home: Scaffold(body: Row(children: [StatusPill('pending'), PaymentPill('submitted')]))));
    expect(find.text('Waiting for you'), findsOneWidget);
    expect(find.text('Proof to check'), findsOneWidget);
  });
}
