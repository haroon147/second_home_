import 'package:firebase_auth/firebase_auth.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/material.dart';

import 'data/models.dart';
import 'data/repo.dart';
import 'firebase_options.dart';
import 'notify.dart';
import 'screens/admin_home.dart';
import 'screens/doctor_home.dart';
import 'screens/login.dart';
import 'theme.dart';
import 'ui.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await Firebase.initializeApp(options: DefaultFirebaseOptions.currentPlatform);
  await Notify.init();
  runApp(const StaffApp());
}

/// The one admin account. Its password is set in Firebase Authentication (and can be changed in the app).
const adminEmail = 'admin@secondhome.com';

/// Second Home staff app: the doctor panel and the admin panel. Parents use the website.
class StaffApp extends StatelessWidget {
  const StaffApp({super.key, this.home});

  /// Tests pass a screen here so Firebase is not needed.
  final Widget? home;

  @override
  Widget build(BuildContext context) => MaterialApp(
        title: 'Second Home Staff',
        debugShowCheckedModeBanner: false,
        theme: buildTheme(false),
        home: home ?? const AuthGate(),
      );
}

/// Signed out → login (or first-run setup). Signed in → the panel for the account's role.
class AuthGate extends StatelessWidget {
  const AuthGate({super.key});

  @override
  Widget build(BuildContext context) => StreamBuilder<User?>(
        stream: FirebaseAuth.instance.authStateChanges(),
        builder: (c, auth) {
          if (auth.connectionState == ConnectionState.waiting) return const Scaffold(body: Loading());
          final user = auth.data;
          if (user == null) return const LoginScreen();
          // The clinic has ONE admin: this fixed account. Everyone else must be a doctor added by the admin.
          if ((user.email ?? '').toLowerCase() == adminEmail) {
            return AdminHome(me: StaffUser(user.uid, {'role': 'admin', 'name': 'Clinic admin', 'email': adminEmail, 'active': true}));
          }
          return StreamBuilder<StaffUser?>(
            key: ValueKey(user.uid),
            stream: Repo.me(user.uid),
            builder: (c, me) {
              if (me.hasError) return NotStaff(message: friendlyError(me.error!));
              if (!me.hasData && me.connectionState != ConnectionState.active) return const Scaffold(body: Loading());
              final profile = me.data;
              if (profile == null) return const NotStaff(message: 'This account is not set up as clinic staff. Ask the admin to add you as a doctor.');
              if (!profile.active) return const NotStaff(message: 'This account has been switched off by the clinic admin.');
              return switch (profile.role) {
                'doctor' => DoctorHome(me: profile),
                _ => const NotStaff(message: 'This is a parent account. Parents book on the Second Home website; this app is for clinic staff.'),
              };
            },
          );
        },
      );
}

class NotStaff extends StatelessWidget {
  const NotStaff({super.key, required this.message});
  final String message;
  @override
  Widget build(BuildContext context) => Scaffold(
        body: SafeArea(
          child: Center(
            child: Padding(
              padding: const EdgeInsets.all(28),
              child: Column(mainAxisSize: MainAxisSize.min, children: [
                const BrandHeader(subtitle: 'Staff app'),
                const SizedBox(height: 28),
                Text(message, textAlign: TextAlign.center),
                const SizedBox(height: 20),
                OutlinedButton(onPressed: () => FirebaseAuth.instance.signOut(), child: const Text('Sign out')),
              ]),
            ),
          ),
        ),
      );
}
