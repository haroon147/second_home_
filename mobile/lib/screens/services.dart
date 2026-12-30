import 'package:flutter/material.dart';

import '../app_state.dart';
import '../theme.dart';
import '../widgets.dart';
import 'book.dart';

class ServicesScreen extends StatelessWidget {
  const ServicesScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    return PageScaffold(
      showBack: false,
      title: app.t('services.title'),
      lead: app.t('services.lead'),
      children: [
        for (final s in Content.I.services) ServiceCard(s, onTap: () => push(context, ServiceDetailScreen(s))),
        const SizedBox(height: 8),
        SoftCard(
          color: C.sunSoft,
          border: false,
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(app.t('common.notSure'), style: Theme.of(context).textTheme.titleMedium),
            const SizedBox(height: 4),
            Text(app.t('common.notSureText')),
            const SizedBox(height: 12),
            const ContactButtons(),
          ]),
        ),
      ],
    );
  }
}

class ServiceDetailScreen extends StatelessWidget {
  const ServiceDetailScreen(this.service, {super.key});
  final Map service;

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    final tt = Theme.of(context).textTheme;
    final (strong, soft) = C.named(service['color']);
    final providers = [for (final id in service['team']) Content.I.member(id)].whereType<Map>();
    final others = Content.I.services.where((s) => s['slug'] != service['slug']).take(3);

    Widget block(String title, Widget child) => Padding(
          padding: const EdgeInsets.only(top: 14),
          child: SoftCard(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(title, style: tt.titleMedium), const SizedBox(height: 8), child])),
        );

    return Scaffold(
      appBar: AppBar(actions: const [LangButton()]),
      bottomNavigationBar: SafeArea(
        minimum: const EdgeInsets.fromLTRB(20, 8, 20, 12),
        child: FilledButton.icon(
          onPressed: () => push(context, BookScreen(initialService: service['slug'])),
          icon: const Icon(Icons.event_available_rounded),
          label: Text(app.t('common.bookNow')),
        ),
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(20, 0, 20, 24),
        children: [
          SoftCard(
            color: soft,
            border: false,
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(service['icon'], style: const TextStyle(fontSize: 40)),
              const SizedBox(height: 6),
              Text(app.L(service['name']), style: tt.headlineSmall?.copyWith(color: strong)),
              const SizedBox(height: 8),
              Text(app.L(service['intro']), style: tt.bodyLarge),
              if (service['online'] == true) ...[const SizedBox(height: 10), OnlineTag(app.t('common.availableOnline'))],
            ]),
          ),
          block(app.t('common.whoFor'), Text(app.L(service['who']), style: tt.bodyLarge)),
          block(app.t('common.whatWeOffer'), BulletList(app.LL(service['offer']))),
          block(app.t('common.session'), Steps([for (final s in app.LL(service['session'])) (null, s)])),
          if (providers.isNotEmpty)
            block(
              app.t('common.providedBy'),
              Column(children: [
                for (final m in providers)
                  ListTile(
                    contentPadding: EdgeInsets.zero,
                    leading: Avatar(m, size: 44),
                    title: Text(app.L(m['name']), style: const TextStyle(fontWeight: FontWeight.w800)),
                    subtitle: Text(app.L(m['role'])),
                  ),
              ]),
            ),
          SectionTitle(app.t('services.other')),
          for (final s in others) ServiceCard(s, onTap: () => Navigator.of(context).pushReplacement(MaterialPageRoute(builder: (_) => ServiceDetailScreen(s)))),
        ],
      ),
    );
  }
}
