import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'app_state.dart';
import 'screens/book.dart';
import 'screens/contact.dart';
import 'screens/home.dart';
import 'screens/more.dart';
import 'screens/services.dart';
import 'theme.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await Content.load();
  final state = AppState(await SharedPreferences.getInstance());
  runApp(AppScope(state: state, child: const SecondHomeApp()));
}

class SecondHomeApp extends StatelessWidget {
  const SecondHomeApp({super.key});

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    return MaterialApp(
      title: 'Second Home',
      debugShowCheckedModeBanner: false,
      theme: buildTheme(app.ur),
      // Urdu switches the whole app to right-to-left, as on the website.
      locale: Locale(app.lang),
      supportedLocales: const [Locale('en'), Locale('ur')],
      localizationsDelegates: GlobalMaterialLocalizations.delegates,
      home: const Shell(),
    );
  }
}

/// Bottom tabs: Home, Services, Book, Contact, More.
class Shell extends StatefulWidget {
  const Shell({super.key});

  static void goTo(BuildContext context, int tab) => context.findAncestorStateOfType<_ShellState>()?.select(tab);

  @override
  State<Shell> createState() => _ShellState();
}

class _ShellState extends State<Shell> {
  int _index = 0;

  void select(int i) => setState(() => _index = i);

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    return Scaffold(
      body: IndexedStack(
        index: _index,
        children: const [HomeScreen(), ServicesScreen(), BookScreen(asTab: true), ContactScreen(), MoreScreen()],
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _index,
        onDestinationSelected: select,
        destinations: [
          NavigationDestination(icon: const Icon(Icons.home_outlined), selectedIcon: const Icon(Icons.home_rounded), label: app.t('nav.home')),
          NavigationDestination(icon: const Icon(Icons.extension_outlined), selectedIcon: const Icon(Icons.extension_rounded), label: app.t('nav.services')),
          NavigationDestination(icon: const Icon(Icons.event_available_outlined), selectedIcon: const Icon(Icons.event_available_rounded), label: app.t('nav.book')),
          NavigationDestination(icon: const Icon(Icons.call_outlined), selectedIcon: const Icon(Icons.call_rounded), label: app.t('nav.contact')),
          NavigationDestination(icon: const Icon(Icons.menu_rounded), label: app.t('app.more')),
        ],
      ),
    );
  }
}
