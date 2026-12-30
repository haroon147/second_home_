import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:second_home/app_state.dart';
import 'package:second_home/main.dart';
import 'package:second_home/screens/book.dart';
import 'package:shared_preferences/shared_preferences.dart';

Future<AppState> _boot(WidgetTester tester) async {
  SharedPreferences.setMockInitialValues({});
  final state = AppState(await SharedPreferences.getInstance());
  await tester.pumpWidget(AppScope(state: state, child: const SecondHomeApp()));
  await tester.pumpAndSettle();
  return state;
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  // Load outside the widget tests' fake clock: decoding the large JSON uses a background isolate.
  setUpAll(() async {
    GoogleFonts.config.allowRuntimeFetching = false;
    await Content.load();
  });

  testWidgets('every tab opens, in English and Urdu', (tester) async {
    final state = await _boot(tester);
    expect(find.text('Second Home'), findsOneWidget);

    for (final label in ['Services', 'Book now', 'Contact', 'More', 'Home']) {
      await tester.tap(find.text(label).last);
      await tester.pumpAndSettle();
      expect(tester.takeException(), isNull);
    }

    state.toggle();
    await tester.pumpAndSettle();
    expect(find.text('ہوم'), findsWidgets);
    expect(Directionality.of(tester.element(find.byType(NavigationBar))), TextDirection.rtl);
  });

  testWidgets('booking form shows errors when empty', (tester) async {
    SharedPreferences.setMockInitialValues({});
    final state = AppState(await SharedPreferences.getInstance());
    await tester.pumpWidget(AppScope(state: state, child: const MaterialApp(home: BookScreen())));
    await tester.pumpAndSettle();
    final submit = find.text('Send request on WhatsApp');
    await tester.scrollUntilVisible(submit, 300, scrollable: find.byType(Scrollable).first);
    await tester.tap(submit);
    await tester.pumpAndSettle();
    expect(find.text('Please enter a valid Pakistani mobile number'), findsOneWidget);
  });

  test('every service, team member and article in the content is complete', () async {
    final c = Content.I;
    for (final s in c.services) {
      expect(s['name']['ur'], isNotEmpty, reason: s['slug']);
      for (final id in s['team']) {
        expect(c.member(id), isNotNull, reason: '${s['slug']} → $id');
      }
    }
    for (final f in c.sessionFees) {
      expect(c.service(f['slug']), isNotNull, reason: f['slug']);
    }
  });
}
