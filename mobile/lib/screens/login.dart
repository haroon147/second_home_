import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';

import '../theme.dart';
import '../ui.dart';

/// Sign-in for the clinic admin (one fixed account) and the doctors the admin has added.
class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});
  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final email = TextEditingController();
  final password = TextEditingController();
  final form = GlobalKey<FormState>();
  bool hide = true;

  Future<void> signIn() async {
    if (!form.currentState!.validate()) return;
    await attempt(context, () => FirebaseAuth.instance.signInWithEmailAndPassword(email: email.text.trim(), password: password.text));
  }

  Future<void> forgot() async {
    final e = email.text.trim();
    if (!e.contains('@')) return toast(context, 'Type your email above first.', error: true);
    await attempt(context, () => FirebaseAuth.instance.sendPasswordResetEmail(email: e), done: 'Password reset link sent to $e');
  }

  @override
  Widget build(BuildContext context) => Scaffold(
        body: SafeArea(
          child: Center(
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(24),
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 420),
                child: Form(
                  key: form,
                  child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                    const BrandHeader(subtitle: 'Staff app for doctors and the clinic admin'),
                    const SizedBox(height: 28),
                    TextFormField(
                      controller: email,
                      keyboardType: TextInputType.emailAddress,
                      autofillHints: const [AutofillHints.email],
                      decoration: const InputDecoration(labelText: 'Email', prefixIcon: Icon(Icons.mail_outline)),
                      validator: (v) => (v ?? '').contains('@') ? null : 'Enter your email',
                    ),
                    const SizedBox(height: 12),
                    TextFormField(
                      controller: password,
                      obscureText: hide,
                      autofillHints: const [AutofillHints.password],
                      onFieldSubmitted: (_) => signIn(),
                      decoration: InputDecoration(
                        labelText: 'Password',
                        prefixIcon: const Icon(Icons.lock_outline),
                        suffixIcon: IconButton(icon: Icon(hide ? Icons.visibility : Icons.visibility_off), onPressed: () => setState(() => hide = !hide)),
                      ),
                      validator: (v) => (v ?? '').isEmpty ? 'Enter your password' : null,
                    ),
                    const SizedBox(height: 20),
                    BusyButton(label: 'Sign in', icon: Icons.login, onPressed: signIn),
                    TextButton(onPressed: forgot, child: const Text('Forgot password?')),
                    const SizedBox(height: 12),
                    const Text('Doctors get their login from the clinic admin.', textAlign: TextAlign.center, style: TextStyle(color: C.muted)),
                  ]),
                ),
              ),
            ),
          ),
        ),
      );
}

/// Change the signed-in account's password (asks for the current one first).
class ChangePasswordScreen extends StatefulWidget {
  const ChangePasswordScreen({super.key});
  @override
  State<ChangePasswordScreen> createState() => _ChangePasswordScreenState();
}

class _ChangePasswordScreenState extends State<ChangePasswordScreen> {
  final form = GlobalKey<FormState>();
  final current = TextEditingController();
  final next = TextEditingController();
  final again = TextEditingController();

  Future<void> save() async {
    if (!form.currentState!.validate()) return;
    final user = FirebaseAuth.instance.currentUser!;
    final ok = await attempt(context, () async {
      await user.reauthenticateWithCredential(EmailAuthProvider.credential(email: user.email!, password: current.text));
      await user.updatePassword(next.text);
    }, done: 'Password changed. Use the new one next time you sign in.');
    if (ok && mounted) Navigator.pop(context);
  }

  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(title: const Text('Change password')),
        body: Form(
          key: form,
          child: ListView(padding: const EdgeInsets.all(16), children: [
            Text(FirebaseAuth.instance.currentUser?.email ?? '', style: const TextStyle(color: C.muted)),
            const SizedBox(height: 14),
            TextFormField(controller: current, obscureText: true, decoration: const InputDecoration(labelText: 'Current password'),
                validator: (v) => (v ?? '').isEmpty ? 'Required' : null),
            const SizedBox(height: 12),
            TextFormField(controller: next, obscureText: true, decoration: const InputDecoration(labelText: 'New password (at least 8 characters)'),
                validator: (v) => (v ?? '').length < 8 ? 'At least 8 characters' : null),
            const SizedBox(height: 12),
            TextFormField(controller: again, obscureText: true, decoration: const InputDecoration(labelText: 'New password again'),
                validator: (v) => v != next.text ? 'The two passwords are not the same' : null),
            const SizedBox(height: 20),
            BusyButton(label: 'Change password', icon: Icons.key_outlined, onPressed: save),
          ]),
        ),
      );
}
