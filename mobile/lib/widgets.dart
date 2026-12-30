import 'dart:math';

import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import 'app_state.dart';
import 'theme.dart';

/// Opens a link in its app (phone, WhatsApp, maps). Returns false and shows a message if it can't.
Future<bool> openLink(BuildContext context, Uri uri) async {
  final ok = await launchUrl(uri, mode: LaunchMode.externalApplication).catchError((_) => false);
  if (!ok && context.mounted) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(context.app.t('app.noApp', {'phone': Content.I.phoneDisplay}))),
    );
  }
  return ok;
}

bool isValidPkPhone(String v) => RegExp(r'^(\+92|92|0)3\d{9}$').hasMatch(v.replaceAll(RegExp(r'[\s-]'), ''));

String makeRef() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  final r = Random.secure();
  return 'SH-${List.generate(5, (_) => chars[r.nextInt(chars.length)]).join()}';
}

Future<T?> push<T>(BuildContext context, Widget page) => Navigator.of(context).push<T>(MaterialPageRoute(builder: (_) => page));

/// Language switch shown in every app bar ("اردو" / "English").
class LangButton extends StatelessWidget {
  const LangButton({super.key});

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    return Padding(
      padding: const EdgeInsetsDirectional.only(end: 8),
      child: TextButton.icon(
        onPressed: app.toggle,
        icon: const Icon(Icons.translate_rounded, size: 18),
        label: Text(app.t('nav.langSwitch'), style: const TextStyle(fontWeight: FontWeight.w800)),
        style: TextButton.styleFrom(foregroundColor: C.tealDeep),
      ),
    );
  }
}

/// Standard page: app bar + scrolling column with a title and lead paragraph.
class PageScaffold extends StatelessWidget {
  const PageScaffold({super.key, required this.title, this.lead, required this.children, this.showBack = true});

  final String title;
  final String? lead;
  final List<Widget> children;
  final bool showBack;

  @override
  Widget build(BuildContext context) {
    final tt = Theme.of(context).textTheme;
    return Scaffold(
      appBar: AppBar(automaticallyImplyLeading: showBack, actions: const [LangButton()]),
      body: SafeArea(
        top: false,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(20, 4, 20, 32),
          children: [
            Text(title, style: tt.headlineMedium),
            if (lead != null) ...[const SizedBox(height: 8), Text(lead!, style: tt.bodyLarge?.copyWith(color: C.muted))],
            const SizedBox(height: 22),
            ...children,
          ],
        ),
      ),
    );
  }
}

class SectionTitle extends StatelessWidget {
  const SectionTitle(this.title, {super.key, this.kicker, this.trailing});
  final String title;
  final String? kicker;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    final tt = Theme.of(context).textTheme;
    return Padding(
      padding: const EdgeInsets.only(top: 28, bottom: 12),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.end,
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                if (kicker != null) Text(kicker!.toUpperCase(), style: tt.labelMedium?.copyWith(color: C.coralDeep, fontWeight: FontWeight.w800, letterSpacing: context.app.ur ? 0 : 1.2)),
                Text(title, style: tt.titleLarge),
              ],
            ),
          ),
          if (trailing != null) trailing!,
        ],
      ),
    );
  }
}

/// Rounded tinted panel.
class SoftCard extends StatelessWidget {
  const SoftCard({super.key, required this.child, this.color = C.paper, this.padding = const EdgeInsets.all(20), this.onTap, this.border = true});
  final Widget child;
  final Color color;
  final EdgeInsets padding;
  final VoidCallback? onTap;
  final bool border;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: color,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22), side: border ? const BorderSide(color: C.line) : BorderSide.none),
      clipBehavior: Clip.antiAlias,
      child: InkWell(onTap: onTap, child: Padding(padding: padding, child: child)),
    );
  }
}

/// Emoji in a soft coloured circle.
class EmojiBadge extends StatelessWidget {
  const EmojiBadge(this.emoji, {super.key, this.color, this.size = 48});
  final String emoji;
  final String? color;
  final double size;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: size,
      height: size,
      alignment: Alignment.center,
      decoration: BoxDecoration(color: C.named(color).$2, borderRadius: BorderRadius.circular(size * 0.32)),
      child: Text(emoji, style: TextStyle(fontSize: size * 0.48)),
    );
  }
}

class Avatar extends StatelessWidget {
  const Avatar(this.member, {super.key, this.size = 64});
  final Map member;
  final double size;

  @override
  Widget build(BuildContext context) {
    final (strong, soft) = C.named(member['color']);
    return Container(
      width: size,
      height: size,
      alignment: Alignment.center,
      decoration: BoxDecoration(color: soft, shape: BoxShape.circle, border: Border.all(color: strong.withValues(alpha: .35), width: 2)),
      child: Text(member['initials'], style: TextStyle(color: strong, fontWeight: FontWeight.w800, fontSize: size * 0.3)),
    );
  }
}

class BulletList extends StatelessWidget {
  const BulletList(this.items, {super.key, this.icon = Icons.check_circle_rounded, this.color = C.leafDeep});
  final List<String> items;
  final IconData icon;
  final Color color;

  @override
  Widget build(BuildContext context) {
    final tt = Theme.of(context).textTheme;
    return Column(
      children: [
        for (final s in items)
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 5),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Padding(padding: const EdgeInsets.only(top: 3), child: Icon(icon, size: 20, color: color)),
                const SizedBox(width: 10),
                Expanded(child: Text(s, style: tt.bodyLarge)),
              ],
            ),
          ),
      ],
    );
  }
}

/// Numbered steps (1, 2, 3...) with optional titles.
class Steps extends StatelessWidget {
  const Steps(this.items, {super.key});
  final List<(String?, String)> items;

  @override
  Widget build(BuildContext context) {
    final tt = Theme.of(context).textTheme;
    const colors = [C.teal, C.coral, C.lavender, C.leafDeep];
    return Column(
      children: [
        for (var i = 0; i < items.length; i++)
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 7),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                CircleAvatar(radius: 16, backgroundColor: colors[i % colors.length], child: Text('${i + 1}', style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w800))),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      if (items[i].$1 != null) Text(items[i].$1!, style: tt.titleMedium),
                      Text(items[i].$2, style: tt.bodyLarge?.copyWith(color: items[i].$1 != null ? C.muted : C.ink)),
                    ],
                  ),
                ),
              ],
            ),
          ),
      ],
    );
  }
}

/// A service as a tappable list card.
class ServiceCard extends StatelessWidget {
  const ServiceCard(this.service, {super.key, required this.onTap});
  final Map service;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    final tt = Theme.of(context).textTheme;
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: SoftCard(
        onTap: onTap,
        padding: const EdgeInsets.all(16),
        child: Row(
          children: [
            EmojiBadge(service['icon'], color: service['color']),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(app.L(service['name']), style: tt.titleMedium),
                  const SizedBox(height: 2),
                  Text(app.L(service['short']), style: tt.bodyMedium?.copyWith(color: C.muted)),
                  if (service['online'] == true) ...[const SizedBox(height: 6), OnlineTag(app.t('common.availableOnline'))],
                ],
              ),
            ),
            const Icon(Icons.chevron_right_rounded, color: C.muted),
          ],
        ),
      ),
    );
  }
}

class OnlineTag extends StatelessWidget {
  const OnlineTag(this.label, {super.key});
  final String label;

  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
        decoration: BoxDecoration(color: C.tealSoft, borderRadius: BorderRadius.circular(999)),
        child: Row(mainAxisSize: MainAxisSize.min, children: [
          const Icon(Icons.videocam_rounded, size: 15, color: C.tealDeep),
          const SizedBox(width: 5),
          Text(label, style: Theme.of(context).textTheme.labelSmall?.copyWith(color: C.tealDeep, fontWeight: FontWeight.w800)),
        ]),
      );
}

/// WhatsApp + Call buttons.
class ContactButtons extends StatelessWidget {
  const ContactButtons({super.key});

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    return Wrap(
      spacing: 10,
      runSpacing: 10,
      children: [
        FilledButton.icon(
          style: FilledButton.styleFrom(backgroundColor: C.wa, foregroundColor: Colors.white),
          onPressed: () => openLink(context, Content.I.waUri()),
          icon: const Icon(Icons.chat_rounded),
          label: Text(app.t('common.whatsapp')),
        ),
        OutlinedButton.icon(
          onPressed: () => openLink(context, Content.I.phoneUri),
          icon: const Icon(Icons.call_rounded),
          label: Text(app.t('common.call')),
        ),
      ],
    );
  }
}

/// Field label with an optional "(optional)" note.
class FieldLabel extends StatelessWidget {
  const FieldLabel(this.text, {super.key, this.optional = false});
  final String text;
  final bool optional;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(top: 16, bottom: 6),
        child: Text.rich(TextSpan(children: [
          TextSpan(text: text, style: const TextStyle(fontWeight: FontWeight.w800)),
          if (optional) TextSpan(text: '  (${context.app.t('common.optional')})', style: const TextStyle(color: C.muted)),
        ])),
      );
}

class ErrorText extends StatelessWidget {
  const ErrorText(this.text, {super.key});
  final String? text;

  @override
  Widget build(BuildContext context) => text == null
      ? const SizedBox.shrink()
      : Padding(padding: const EdgeInsets.only(top: 6), child: Text(text!, style: const TextStyle(color: C.coralDeep, fontWeight: FontWeight.w700)));
}

/// Single-select pills.
class Choices<T> extends StatelessWidget {
  const Choices({super.key, required this.value, required this.options, required this.onChanged});
  final T? value;
  final List<(T, String, bool)> options; // value, label, enabled
  final ValueChanged<T> onChanged;

  @override
  Widget build(BuildContext context) => Wrap(
        spacing: 8,
        runSpacing: 8,
        children: [
          for (final (v, label, enabled) in options)
            ChoiceChip(
              label: Text(label),
              selected: v == value,
              onSelected: enabled ? (_) => onChanged(v) : null,
              showCheckmark: false,
              selectedColor: C.tealSoft,
              side: BorderSide(color: v == value ? C.teal : C.line, width: 1.5),
            ),
        ],
      );
}

/// Shown after a request has been handed to WhatsApp.
class ReadyView extends StatelessWidget {
  const ReadyView({super.key, required this.text, this.reference, required this.waUri, required this.onDone, required this.doneLabel});
  final String text;
  final String? reference;
  final Uri waUri;
  final VoidCallback onDone;
  final String doneLabel;

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    final tt = Theme.of(context).textTheme;
    return ListView(
      padding: const EdgeInsets.fromLTRB(24, 40, 24, 32),
      children: [
        const Center(child: CircleAvatar(radius: 40, backgroundColor: C.leafSoft, child: Icon(Icons.check_rounded, size: 46, color: C.leafDeep))),
        const SizedBox(height: 20),
        Text(app.t('app.readyTitle'), style: tt.headlineSmall, textAlign: TextAlign.center),
        const SizedBox(height: 12),
        Text(text, style: tt.bodyLarge, textAlign: TextAlign.center),
        if (reference != null) ...[
          const SizedBox(height: 10),
          Center(
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
              decoration: BoxDecoration(color: C.sunSoft, borderRadius: BorderRadius.circular(10)),
              child: SelectableText(reference!, textDirection: TextDirection.ltr, style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 20, letterSpacing: 1)),
            ),
          ),
        ],
        const SizedBox(height: 28),
        FilledButton.icon(
          style: FilledButton.styleFrom(backgroundColor: C.wa),
          onPressed: () => openLink(context, waUri),
          icon: const Icon(Icons.chat_rounded),
          label: Text(app.t('app.openAgain')),
        ),
        const SizedBox(height: 10),
        OutlinedButton(onPressed: onDone, child: Text(doneLabel)),
      ],
    );
  }
}
