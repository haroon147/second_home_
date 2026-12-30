import 'package:firebase_auth/firebase_auth.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import 'data/models.dart';
import 'theme.dart';

/// Small building blocks shared by the staff screens.

String friendlyError(Object e) {
  if (e is FirebaseAuthException) {
    return switch (e.code) {
      'invalid-credential' || 'wrong-password' || 'user-not-found' || 'invalid-login-credentials' => 'Email or password is wrong.',
      'invalid-email' => 'That email address is not valid.',
      'email-already-in-use' => 'An account with this email already exists.',
      'weak-password' => 'Password must be at least 6 characters.',
      'too-many-requests' => 'Too many tries. Wait a few minutes and try again.',
      'network-request-failed' => 'No internet connection.',
      'operation-not-allowed' => 'Email/password sign-in is not enabled in Firebase yet (Authentication → Sign-in method).',
      _ => e.message ?? e.code,
    };
  }
  if (e is FirebaseException) {
    return switch (e.code) {
      'permission-denied' => 'You do not have permission to do that.',
      'unavailable' => 'Cannot reach the server. Check the internet connection.',
      'failed-precondition' => 'The database needs an index for this list. Ask the admin to deploy firestore.indexes.json.\n${e.message ?? ''}',
      _ => e.message ?? e.code,
    };
  }
  return e.toString();
}

void toast(BuildContext context, String msg, {bool error = false}) {
  ScaffoldMessenger.of(context)
    ..hideCurrentSnackBar()
    ..showSnackBar(SnackBar(content: Text(msg), backgroundColor: error ? C.coralDeep : C.ink, behavior: SnackBarBehavior.floating));
}

/// Runs [action], showing a message if it fails. Returns true when it worked.
Future<bool> attempt(BuildContext context, Future<void> Function() action, {String? done}) async {
  try {
    await action();
    if (done != null && context.mounted) toast(context, done);
    return true;
  } catch (e) {
    if (context.mounted) toast(context, friendlyError(e), error: true);
    return false;
  }
}

Future<bool> confirm(BuildContext context, String title, String body, {String yes = 'Yes', bool danger = false}) async {
  final r = await showDialog<bool>(
    context: context,
    builder: (c) => AlertDialog(
      title: Text(title),
      content: Text(body),
      actions: [
        TextButton(onPressed: () => Navigator.pop(c, false), child: const Text('Back')),
        FilledButton(
          style: danger ? FilledButton.styleFrom(backgroundColor: C.coralDeep) : null,
          onPressed: () => Navigator.pop(c, true),
          child: Text(yes),
        ),
      ],
    ),
  );
  return r == true;
}

Future<String?> askText(BuildContext context, String title, {String initial = '', String hint = '', int lines = 3}) {
  final ctrl = TextEditingController(text: initial);
  return showDialog<String>(
    context: context,
    builder: (c) => AlertDialog(
      title: Text(title),
      content: TextField(controller: ctrl, autofocus: true, minLines: 1, maxLines: lines, decoration: InputDecoration(hintText: hint)),
      actions: [
        TextButton(onPressed: () => Navigator.pop(c), child: const Text('Back')),
        FilledButton(onPressed: () => Navigator.pop(c, ctrl.text.trim()), child: const Text('Save')),
      ],
    ),
  );
}

Future<void> openUrl(String url) => launchUrl(Uri.parse(url), mode: LaunchMode.externalApplication);

String waNumber(String phone) {
  final local = normalPhone(phone);
  return local.startsWith('0') ? '92${local.substring(1)}' : local;
}

(Color, Color) statusColors(String status) => switch (status) {
      'pending' => (const Color(0xFF8A5A00), C.sunSoft),
      'confirmed' => (C.tealDeep, C.tealSoft),
      'completed' => (C.leafDeep, C.leafSoft),
      'no_show' || 'cancelled' || 'rejected' => (C.coralDeep, C.coralSoft),
      'verified' => (C.leafDeep, C.leafSoft),
      'submitted' => (C.lavender, C.lavenderSoft),
      'unpaid' => (C.muted, C.line),
      _ => (C.muted, C.line),
    };

class Pill extends StatelessWidget {
  const Pill(this.label, {super.key, required this.colors, this.icon});
  final String label;
  final (Color, Color) colors;
  final IconData? icon;
  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
        decoration: BoxDecoration(color: colors.$2, borderRadius: BorderRadius.circular(99)),
        child: Row(mainAxisSize: MainAxisSize.min, children: [
          if (icon != null) ...[Icon(icon, size: 14, color: colors.$1), const SizedBox(width: 4)],
          Text(label, style: TextStyle(color: colors.$1, fontWeight: FontWeight.w800, fontSize: 12)),
        ]),
      );
}

class StatusPill extends StatelessWidget {
  const StatusPill(this.status, {super.key});
  final String status;
  @override
  Widget build(BuildContext context) => Pill(statusLabels[status] ?? status, colors: statusColors(status));
}

class PaymentPill extends StatelessWidget {
  const PaymentPill(this.status, {super.key});
  final String status;
  @override
  Widget build(BuildContext context) => Pill(paymentLabels[status] ?? status, colors: statusColors(status), icon: Icons.payments_outlined);
}

class Section extends StatelessWidget {
  const Section(this.title, {super.key, this.trailing});
  final String title;
  final Widget? trailing;
  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.fromLTRB(4, 18, 4, 8),
        child: Row(children: [
          Expanded(child: Text(title, style: Theme.of(context).textTheme.titleMedium)),
          ?trailing,
        ]),
      );
}

class Empty extends StatelessWidget {
  const Empty(this.text, {super.key, this.icon = Icons.inbox_outlined});
  final String text;
  final IconData icon;
  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 40, horizontal: 24),
        child: Column(children: [
          Icon(icon, size: 42, color: C.muted.withValues(alpha: .5)),
          const SizedBox(height: 10),
          Text(text, textAlign: TextAlign.center, style: const TextStyle(color: C.muted)),
        ]),
      );
}

class Loading extends StatelessWidget {
  const Loading({super.key});
  @override
  Widget build(BuildContext context) => const Center(child: Padding(padding: EdgeInsets.all(32), child: CircularProgressIndicator()));
}

class ErrorText extends StatelessWidget {
  const ErrorText(this.error, {super.key});
  final Object? error;
  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.all(24),
        child: Text(friendlyError(error ?? 'Something went wrong'), style: const TextStyle(color: C.coralDeep)),
      );
}

/// StreamBuilder with loading and error states built in.
class Live<T> extends StatelessWidget {
  const Live(this.stream, {super.key, required this.builder});
  final Stream<T> stream;
  final Widget Function(BuildContext, T) builder;
  @override
  Widget build(BuildContext context) => StreamBuilder<T>(
        stream: stream,
        builder: (c, s) {
          if (s.hasError) return ErrorText(s.error);
          if (!s.hasData) return const Loading();
          return builder(c, s.data as T);
        },
      );
}

class StatTile extends StatelessWidget {
  const StatTile({super.key, required this.label, required this.value, required this.icon, this.color = C.tealDeep, this.onTap});
  final String label;
  final String value;
  final IconData icon;
  final Color color;
  final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) => Card(
        child: InkWell(
          borderRadius: BorderRadius.circular(22),
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Icon(icon, color: color),
              const SizedBox(height: 8),
              FittedBox(child: Text(value, style: Theme.of(context).textTheme.headlineSmall?.copyWith(color: C.ink))),
              Text(label, style: const TextStyle(color: C.muted, fontWeight: FontWeight.w600, fontSize: 13)),
            ]),
          ),
        ),
      );
}

/// Button that shows a spinner while its action runs.
class BusyButton extends StatefulWidget {
  const BusyButton({super.key, required this.label, required this.onPressed, this.icon, this.outlined = false, this.color});
  final String label;
  final Future<void> Function()? onPressed;
  final IconData? icon;
  final bool outlined;
  final Color? color;
  @override
  State<BusyButton> createState() => _BusyButtonState();
}

class _BusyButtonState extends State<BusyButton> {
  bool busy = false;
  @override
  Widget build(BuildContext context) {
    final child = busy
        ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2.4))
        : Row(mainAxisSize: MainAxisSize.min, children: [
            if (widget.icon != null) ...[Icon(widget.icon, size: 18), const SizedBox(width: 8)],
            Flexible(child: Text(widget.label, overflow: TextOverflow.ellipsis)),
          ]);
    final onPressed = busy || widget.onPressed == null
        ? null
        : () async {
            setState(() => busy = true);
            try {
              await widget.onPressed!();
            } finally {
              if (mounted) setState(() => busy = false);
            }
          };
    if (widget.outlined) {
      return OutlinedButton(
        style: widget.color == null ? null : OutlinedButton.styleFrom(foregroundColor: widget.color, side: BorderSide(color: widget.color!, width: 1.6)),
        onPressed: onPressed,
        child: child,
      );
    }
    return FilledButton(style: widget.color == null ? null : FilledButton.styleFrom(backgroundColor: widget.color), onPressed: onPressed, child: child);
  }
}

class BrandHeader extends StatelessWidget {
  const BrandHeader({super.key, required this.subtitle});
  final String subtitle;
  @override
  Widget build(BuildContext context) => Column(children: [
        ClipRRect(borderRadius: BorderRadius.circular(28), child: Image.asset('assets/images/logo_badge.png', width: 120, height: 120)),
        const SizedBox(height: 14),
        Text('Second Home', style: Theme.of(context).textTheme.headlineMedium),
        const SizedBox(height: 4),
        Text(subtitle, textAlign: TextAlign.center, style: const TextStyle(color: C.muted)),
      ]);
}

/// Top-bar logout button (asks first).
class LogoutButton extends StatelessWidget {
  const LogoutButton({super.key});
  @override
  Widget build(BuildContext context) => IconButton(
        tooltip: 'Log out',
        icon: const Icon(Icons.logout),
        onPressed: () async {
          if (!await confirm(context, 'Log out?', 'You will need your email and password to sign in again.', yes: 'Log out')) return;
          if (context.mounted) Navigator.of(context).popUntil((r) => r.isFirst);
          await FirebaseAuth.instance.signOut();
        },
      );
}

/// Keeps Firebase from being touched in widget tests.
bool get firebaseReady => Firebase.apps.isNotEmpty;
