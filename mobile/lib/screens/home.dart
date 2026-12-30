import 'package:flutter/material.dart';

import '../app_state.dart';
import '../main.dart';
import '../theme.dart';
import '../widgets.dart';
import 'more.dart';
import 'services.dart';

class HomeScreen extends StatelessWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    final tt = Theme.of(context).textTheme;
    final c = Content.I;
    final lead = c.team.first;

    return Scaffold(
      appBar: AppBar(
        titleSpacing: 16,
        title: Row(children: [
          ClipRRect(borderRadius: BorderRadius.circular(10), child: Image.asset('assets/images/logo_icon.png', width: 42, height: 42, fit: BoxFit.cover)),
          const SizedBox(width: 10),
          Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text('Second Home', style: tt.titleMedium?.copyWith(height: 1.1)),
            Text(app.t('brand.tag'), style: tt.labelSmall?.copyWith(color: C.muted, height: app.ur ? 1.6 : 1.2)),
          ]),
        ]),
        actions: const [LangButton()],
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(20, 8, 20, 32),
        children: [
          // Hero
          SoftCard(
            color: C.tealSoft,
            border: false,
            padding: const EdgeInsets.all(22),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(app.t('home.eyebrow'), style: tt.labelMedium?.copyWith(color: C.tealDeep, fontWeight: FontWeight.w800)),
              const SizedBox(height: 8),
              Text.rich(
                TextSpan(children: [
                  TextSpan(text: '${app.t('home.title1')} '),
                  TextSpan(text: app.t('home.title2'), style: const TextStyle(color: C.coral)),
                ]),
                style: tt.headlineMedium,
              ),
              const SizedBox(height: 10),
              Text(app.t('home.lead'), style: tt.bodyLarge?.copyWith(color: C.ink.withValues(alpha: .8))),
              const SizedBox(height: 18),
              Wrap(spacing: 10, runSpacing: 10, children: [
                FilledButton(onPressed: () => Shell.goTo(context, 2), child: Text(app.t('nav.book'))),
                OutlinedButton(onPressed: () => Shell.goTo(context, 1), child: Text(app.t('home.ctaServices'))),
              ]),
            ]),
          ),
          const SizedBox(height: 16),
          Wrap(spacing: 8, runSpacing: 8, children: [
            for (final (icon, key) in [
              (Icons.verified_rounded, 'home.trust1'),
              (Icons.fact_check_rounded, 'home.trust2'),
              (Icons.videocam_rounded, 'home.trust3'),
              (Icons.translate_rounded, 'home.trust4'),
            ])
              Chip(avatar: Icon(icon, size: 18, color: C.tealDeep), label: Text(app.t(key))),
          ]),

          // Services
          SectionTitle(app.t('home.servicesTitle'), kicker: app.t('home.servicesKicker')),
          for (final s in c.services.take(4)) ServiceCard(s, onTap: () => push(context, ServiceDetailScreen(s))),
          Align(
            alignment: AlignmentDirectional.centerStart,
            child: TextButton.icon(onPressed: () => Shell.goTo(context, 1), icon: const Icon(Icons.arrow_forward_rounded), label: Text(app.t('common.allServices'))),
          ),

          // How it works
          SectionTitle(app.t('home.stepsTitle'), kicker: app.t('home.stepsKicker')),
          Steps([for (final i in [1, 2, 3]) (app.t('home.step${i}t'), app.t('home.step${i}d'))]),

          // Lead clinician
          SectionTitle(app.t('home.teamKicker')),
          SoftCard(
            onTap: () => push(context, const TeamScreen()),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Row(children: [
                Avatar(lead),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text(app.L(lead['name']), style: tt.titleMedium),
                    Text(app.L(lead['role']), style: tt.bodyMedium?.copyWith(color: C.muted)),
                  ]),
                ),
              ]),
              const SizedBox(height: 14),
              Text('“${app.t('home.teamQuote')}”', style: tt.bodyLarge?.copyWith(fontStyle: app.ur ? null : FontStyle.italic)),
              const SizedBox(height: 8),
              Text(app.t('home.teamCta'), style: const TextStyle(color: C.tealDeep, fontWeight: FontWeight.w800)),
            ]),
          ),

          // Concession + online
          const SizedBox(height: 16),
          _Promo(
            color: C.sunSoft,
            emoji: '💛',
            title: app.t('home.concessionTitle'),
            text: app.t('home.concessionText'),
            cta: app.t('home.concessionCta'),
            onTap: () => push(context, const ConcessionScreen()),
          ),
          const SizedBox(height: 12),
          _Promo(
            color: C.lavenderSoft,
            emoji: '💻',
            title: app.t('home.onlineTitle'),
            text: app.t('home.onlineText'),
            cta: app.t('home.onlineCta'),
            onTap: () => push(context, const OnlineScreen()),
          ),

          // Resources
          SectionTitle(app.t('home.resourcesTitle'), kicker: app.t('home.resourcesKicker')),
          for (final a in c.articles.take(3)) ArticleTile(a),
          Align(
            alignment: AlignmentDirectional.centerStart,
            child: TextButton.icon(onPressed: () => push(context, const ResourcesScreen()), icon: const Icon(Icons.arrow_forward_rounded), label: Text(app.t('home.resourcesCta'))),
          ),

          // Contact
          const SizedBox(height: 12),
          SoftCard(
            color: C.coralSoft,
            border: false,
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(app.t('home.contactTitle'), style: tt.titleLarge),
              const SizedBox(height: 6),
              Text(app.t('home.contactText'), style: tt.bodyLarge),
              const SizedBox(height: 14),
              const ContactButtons(),
            ]),
          ),
        ],
      ),
    );
  }
}

class _Promo extends StatelessWidget {
  const _Promo({required this.color, required this.emoji, required this.title, required this.text, required this.cta, required this.onTap});
  final Color color;
  final String emoji, title, text, cta;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final tt = Theme.of(context).textTheme;
    return SoftCard(
      color: color,
      border: false,
      onTap: onTap,
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(emoji, style: const TextStyle(fontSize: 30)),
        const SizedBox(height: 6),
        Text(title, style: tt.titleLarge),
        const SizedBox(height: 4),
        Text(text, style: tt.bodyLarge),
        const SizedBox(height: 10),
        Row(children: [
          Flexible(child: Text(cta, style: const TextStyle(color: C.tealDeep, fontWeight: FontWeight.w800))),
          const SizedBox(width: 4),
          const Icon(Icons.arrow_forward_rounded, size: 18, color: C.tealDeep),
        ]),
      ]),
    );
  }
}
