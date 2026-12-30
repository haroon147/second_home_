import 'package:flutter/material.dart';

import '../app_state.dart';
import '../theme.dart';
import '../widgets.dart';

class ContactScreen extends StatefulWidget {
  const ContactScreen({super.key});

  @override
  State<ContactScreen> createState() => _ContactScreenState();
}

class _ContactScreenState extends State<ContactScreen> {
  final name = TextEditingController();
  final message = TextEditingController();
  String? error;

  @override
  void dispose() {
    name.dispose();
    message.dispose();
    super.dispose();
  }

  void _send() {
    if (message.text.trim().isEmpty) {
      setState(() => error = context.app.t('common.required'));
      return;
    }
    final who = name.text.trim();
    openLink(context, Content.I.waUri(who.isEmpty ? message.text.trim() : 'Hello, I am $who.\n\n${message.text.trim()}'));
  }

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    final tt = Theme.of(context).textTheme;
    final c = Content.I;
    final email = c.emailUri;

    Widget row(IconData icon, String label, Widget value, {VoidCallback? onTap}) => ListTile(
          onTap: onTap,
          contentPadding: const EdgeInsets.symmetric(horizontal: 4),
          leading: CircleAvatar(backgroundColor: C.tealSoft, child: Icon(icon, color: C.tealDeep)),
          title: Text(label, style: tt.labelLarge?.copyWith(color: C.muted)),
          subtitle: DefaultTextStyle.merge(style: tt.bodyLarge?.copyWith(color: C.ink, fontWeight: FontWeight.w700), child: value),
          trailing: onTap == null ? null : const Icon(Icons.chevron_right_rounded),
        );

    return PageScaffold(
      showBack: false,
      title: app.t('contact.title'),
      lead: app.t('contact.lead'),
      children: [
        const ContactButtons(),
        const SizedBox(height: 18),
        SoftCard(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
          child: Column(children: [
            row(Icons.place_rounded, app.t('contact.address'), Text(app.L(c.clinic['address'])), onTap: () => openLink(context, c.mapsUri)),
            const Divider(),
            row(
              Icons.schedule_rounded,
              app.t('contact.hours'),
              Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                for (final h in c.clinic['hours']) Text('${app.L(h['days'])}: ${app.L(h['time'])}'),
              ]),
            ),
            const Divider(),
            row(Icons.call_rounded, app.t('contact.phone'), Text(c.phoneDisplay, textDirection: TextDirection.ltr), onTap: () => openLink(context, c.phoneUri)),
            const Divider(),
            row(Icons.mail_rounded, app.t('contact.email'), Text(c.clinic['email']), onTap: email == null ? null : () => openLink(context, email)),
          ]),
        ),
        const SizedBox(height: 12),
        OutlinedButton.icon(onPressed: () => openLink(context, c.mapsUri), icon: const Icon(Icons.directions_rounded), label: Text(app.t('contact.directions'))),
        SectionTitle(app.t('contact.formTitle')),
        Text(app.t('contact.formText'), style: tt.bodyMedium?.copyWith(color: C.muted)),
        FieldLabel(app.t('contact.name'), optional: true),
        TextField(controller: name, textCapitalization: TextCapitalization.words),
        FieldLabel(app.t('contact.message')),
        TextField(
          controller: message,
          maxLines: 4,
          decoration: InputDecoration(errorText: error),
          onChanged: (_) => error == null ? null : setState(() => error = null),
        ),
        const SizedBox(height: 16),
        FilledButton.icon(
          style: FilledButton.styleFrom(backgroundColor: C.wa),
          onPressed: _send,
          icon: const Icon(Icons.send_rounded),
          label: Text(app.t('contact.send')),
        ),
      ],
    );
  }
}
