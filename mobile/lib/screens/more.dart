import 'package:flutter/material.dart';

import '../app_state.dart';
import '../theme.dart';
import '../widgets.dart';
import 'book.dart';
import 'services.dart';

/// "More" tab: the remaining pages, plus language and links.
class MoreScreen extends StatelessWidget {
  const MoreScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    final c = Content.I;

    Widget item(IconData icon, Color color, String label, VoidCallback onTap) => Padding(
          padding: const EdgeInsets.only(bottom: 10),
          child: SoftCard(
            padding: EdgeInsets.zero,
            onTap: onTap,
            child: ListTile(
              leading: CircleAvatar(backgroundColor: color.withValues(alpha: .15), child: Icon(icon, color: color)),
              title: Text(label, style: const TextStyle(fontWeight: FontWeight.w800)),
              trailing: const Icon(Icons.chevron_right_rounded),
            ),
          ),
        );

    return PageScaffold(
      showBack: false,
      title: app.t('app.more'),
      children: [
        Center(child: Image.asset('assets/images/logo_badge.png', width: 168, height: 168, semanticLabel: 'Second Home Autism Center')),
        const SizedBox(height: 18),
        item(Icons.groups_rounded, C.tealDeep, app.t('nav.team'), () => push(context, const TeamScreen())),
        item(Icons.payments_rounded, C.coralDeep, app.t('nav.fees'), () => push(context, const FeesScreen())),
        item(Icons.videocam_rounded, C.lavender, app.t('nav.online'), () => push(context, const OnlineScreen())),
        item(Icons.menu_book_rounded, C.leafDeep, app.t('nav.resources'), () => push(context, const ResourcesScreen())),
        item(Icons.volunteer_activism_rounded, const Color(0xFF9A6B00), app.t('nav.concession'), () => push(context, const ConcessionScreen())),
        const SizedBox(height: 8),
        SoftCard(
          padding: EdgeInsets.zero,
          child: SwitchListTile(
            secondary: const Icon(Icons.translate_rounded, color: C.tealDeep),
            title: Text(app.t('app.language'), style: const TextStyle(fontWeight: FontWeight.w800)),
            subtitle: Text(app.ur ? 'اردو' : 'English'),
            value: app.ur,
            onChanged: (_) => app.toggle(),
          ),
        ),
        const SizedBox(height: 10),
        item(Icons.public_rounded, C.sky, app.t('app.website'), () => openLink(context, Uri.parse('https://second-home-eight.vercel.app'))),
        const SizedBox(height: 16),
        Text(app.t('footer.about'), style: Theme.of(context).textTheme.bodyMedium?.copyWith(color: C.muted)),
        const SizedBox(height: 8),
        Text('© ${DateTime.now().year} ${c.clinic['name']}. ${app.t('footer.rights')}', style: Theme.of(context).textTheme.bodySmall?.copyWith(color: C.muted)),
      ],
    );
  }
}

class TeamScreen extends StatelessWidget {
  const TeamScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    final tt = Theme.of(context).textTheme;
    return PageScaffold(
      title: app.t('team.title'),
      lead: app.t('team.lead'),
      children: [
        for (final m in Content.I.team)
          Padding(
            padding: const EdgeInsets.only(bottom: 14),
            child: SoftCard(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Row(children: [
                  Avatar(m),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Text(app.L(m['name']), style: tt.titleMedium),
                      Text(app.L(m['role']), style: tt.bodyMedium?.copyWith(color: C.muted)),
                    ]),
                  ),
                ]),
                const SizedBox(height: 12),
                Text(app.t('team.qualifications'), style: tt.labelLarge?.copyWith(fontWeight: FontWeight.w800)),
                BulletList(app.LL(m['qualifications']), icon: Icons.school_rounded, color: C.tealDeep),
                const SizedBox(height: 6),
                Text(app.t('team.experience'), style: tt.labelLarge?.copyWith(fontWeight: FontWeight.w800)),
                Text(app.L(m['experience'])),
                const SizedBox(height: 10),
                Text(app.t('team.services'), style: tt.labelLarge?.copyWith(fontWeight: FontWeight.w800)),
                const SizedBox(height: 6),
                Wrap(spacing: 6, runSpacing: 6, children: [
                  for (final slug in m['services'])
                    if (Content.I.service(slug) case final s?)
                      ActionChip(
                        label: Text('${s['icon']} ${app.L(s['name'])}'),
                        onPressed: () => push(context, ServiceDetailScreen(s)),
                      ),
                ]),
                const SizedBox(height: 14),
                OutlinedButton(
                  onPressed: () => push(context, BookScreen(initialService: (m['services'] as List).first, initialClinician: m['id'])),
                  child: Text('${app.t('team.bookWith')} ${app.L(m['name'])}'),
                ),
              ]),
            ),
          ),
      ],
    );
  }
}

class FeesScreen extends StatelessWidget {
  const FeesScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    final tt = Theme.of(context).textTheme;
    final c = Content.I;
    return PageScaffold(
      title: app.t('fees.title'),
      lead: app.t('fees.lead'),
      children: [
        Text(app.t('fees.tableTitle'), style: tt.titleLarge),
        const SizedBox(height: 10),
        SoftCard(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
          child: Column(children: [
            for (final (i, f) in c.sessionFees.indexed) ...[
              if (i > 0) const Divider(),
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 12),
                child: Row(children: [
                  Expanded(
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Text(app.L(c.service(f['slug'])?['name']), style: const TextStyle(fontWeight: FontWeight.w800)),
                      Text(app.L(f['unit']), style: tt.bodySmall?.copyWith(color: C.muted)),
                    ]),
                  ),
                  Text(f['fee'], style: const TextStyle(fontWeight: FontWeight.w800, color: C.tealDeep)),
                ]),
              ),
            ],
          ]),
        ),
        SectionTitle(app.t('fees.packagesTitle')),
        for (final p in c.packages)
          Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: SoftCard(
              color: p['featured'] == true ? C.tealSoft : C.paper,
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Row(children: [
                  Text(p['icon'], style: const TextStyle(fontSize: 28)),
                  const SizedBox(width: 10),
                  Expanded(child: Text(app.L(p['name']), style: tt.titleMedium)),
                  if (p['featured'] == true)
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
                      decoration: BoxDecoration(color: C.coral, borderRadius: BorderRadius.circular(999)),
                      child: Text(app.t('fees.popular'), style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w800, fontSize: 12)),
                    ),
                ]),
                const SizedBox(height: 6),
                Text(p['price'], style: tt.titleLarge?.copyWith(color: C.tealDeep)),
                BulletList(app.LL(p['features'])),
                const SizedBox(height: 8),
                OutlinedButton(onPressed: () => push(context, const BookScreen()), child: Text(app.t('fees.choose'))),
              ]),
            ),
          ),
        Text(app.t('fees.note'), style: tt.bodySmall?.copyWith(color: C.muted)),
        const SizedBox(height: 16),
        _ConcessionPromo(title: app.t('fees.concessionTitle'), text: app.t('fees.concessionText')),
      ],
    );
  }
}

class _ConcessionPromo extends StatelessWidget {
  const _ConcessionPromo({required this.title, required this.text});
  final String title, text;

  @override
  Widget build(BuildContext context) => SoftCard(
        color: C.sunSoft,
        border: false,
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(title, style: Theme.of(context).textTheme.titleMedium),
          const SizedBox(height: 4),
          Text(text),
          const SizedBox(height: 12),
          FilledButton(onPressed: () => push(context, const ConcessionScreen()), child: Text(context.app.t('home.concessionCta'))),
        ]),
      );
}

class OnlineScreen extends StatelessWidget {
  const OnlineScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    return PageScaffold(
      title: app.t('online.title'),
      lead: app.t('online.lead'),
      children: [
        Text(app.t('online.howTitle'), style: Theme.of(context).textTheme.titleLarge),
        const SizedBox(height: 6),
        Steps([for (final i in [1, 2, 3, 4]) (app.t('online.s${i}t'), app.t('online.s${i}d'))]),
        SectionTitle(app.t('online.needTitle')),
        SoftCard(child: BulletList([for (final i in [1, 2, 3, 4, 5]) app.t('online.n$i')])),
        SectionTitle(app.t('online.servicesTitle')),
        for (final s in Content.I.services.where((s) => s['online'] == true)) ServiceCard(s, onTap: () => push(context, ServiceDetailScreen(s))),
        const SizedBox(height: 8),
        FilledButton.icon(
          onPressed: () => push(context, const BookScreen(online: true)),
          icon: const Icon(Icons.videocam_rounded),
          label: Text(app.t('online.cta')),
        ),
      ],
    );
  }
}

class ResourcesScreen extends StatelessWidget {
  const ResourcesScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    return PageScaffold(
      title: app.t('resources.title'),
      lead: app.t('resources.lead'),
      children: [
        Text(app.t('resources.articlesTitle'), style: Theme.of(context).textTheme.titleLarge),
        const SizedBox(height: 10),
        for (final a in Content.I.articles) ArticleTile(a),
        SectionTitle(app.t('resources.faqTitle')),
        SoftCard(
          padding: const EdgeInsets.symmetric(horizontal: 4),
          child: Column(children: [
            for (final f in Content.I.faqs)
              ExpansionTile(
                shape: const Border(),
                title: Text(app.L(f['q']), style: const TextStyle(fontWeight: FontWeight.w800)),
                childrenPadding: const EdgeInsets.fromLTRB(16, 0, 16, 14),
                expandedCrossAxisAlignment: CrossAxisAlignment.start,
                children: [Text(app.L(f['a']))],
              ),
          ]),
        ),
      ],
    );
  }
}

class ArticleTile extends StatelessWidget {
  const ArticleTile(this.article, {super.key});
  final Map article;

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    final tt = Theme.of(context).textTheme;
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: SoftCard(
        padding: const EdgeInsets.all(16),
        onTap: () => push(context, ArticleScreen(article)),
        child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          EmojiBadge(article['icon'], color: article['color']),
          const SizedBox(width: 14),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(app.L(article['title']), style: tt.titleMedium),
              const SizedBox(height: 2),
              Text(app.L(article['excerpt']), style: tt.bodyMedium?.copyWith(color: C.muted), maxLines: 3, overflow: TextOverflow.ellipsis),
              const SizedBox(height: 4),
              Text('${article['readTime']} ${app.t('common.minRead')}', style: tt.labelSmall?.copyWith(color: C.tealDeep, fontWeight: FontWeight.w800)),
            ]),
          ),
        ]),
      ),
    );
  }
}

class ArticleScreen extends StatelessWidget {
  const ArticleScreen(this.article, {super.key});
  final Map article;

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    final tt = Theme.of(context).textTheme;
    final related = Content.I.service(article['service']);
    return PageScaffold(
      title: app.L(article['title']),
      lead: '${article['readTime']} ${app.t('common.minRead')}',
      children: [
        for (final s in article['sections']) ...[
          if (s['h'] != null) Padding(padding: const EdgeInsets.only(top: 10, bottom: 6), child: Text(app.L(s['h']), style: tt.titleLarge)),
          if (s['p'] != null) Padding(padding: const EdgeInsets.only(bottom: 10), child: Text(app.L(s['p']), style: tt.bodyLarge)),
          if (s['list'] != null) Padding(padding: const EdgeInsets.only(bottom: 10), child: BulletList(app.LL(s['list']), icon: Icons.circle, color: C.coral)),
        ],
        const SizedBox(height: 12),
        SoftCard(color: C.skySoft, border: false, child: Text(app.t('resources.disclaimer'), style: tt.bodyMedium)),
        if (related != null) ...[
          SectionTitle(app.t('resources.related')),
          ServiceCard(related, onTap: () => push(context, ServiceDetailScreen(related))),
        ],
      ],
    );
  }
}

/// Confidential fee concession request, sent to the clinic through WhatsApp
/// until the Firebase backend is connected.
class ConcessionScreen extends StatefulWidget {
  const ConcessionScreen({super.key});

  @override
  State<ConcessionScreen> createState() => _ConcessionScreenState();
}

class _ConcessionScreenState extends State<ConcessionScreen> {
  final childName = TextEditingController();
  final childAge = TextEditingController();
  final parentName = TextEditingController();
  final phone = TextEditingController();
  final reason = TextEditingController();
  String? service;
  String? reasonType;
  bool consent = false;
  Map<String, String> errors = {};
  Uri? sentUri;

  @override
  void dispose() {
    for (final c in [childName, childAge, parentName, phone, reason]) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> _submit() async {
    final app = context.app;
    final e = <String, String>{};
    if (childName.text.trim().isEmpty) e['childName'] = app.t('common.required');
    if (childAge.text.trim().isEmpty) e['childAge'] = app.t('common.required');
    if (parentName.text.trim().isEmpty) e['parentName'] = app.t('common.required');
    if (!isValidPkPhone(phone.text)) e['phone'] = app.t('common.phoneInvalid');
    if (service == null) e['service'] = app.t('common.choose');
    if (reasonType == null) e['reasonType'] = app.t('common.choose');
    if (!consent) e['consent'] = app.t('concession.consentErr');
    setState(() => errors = e);
    if (e.isNotEmpty) return;

    final text = [
      'Fee concession request (from the app) - confidential',
      'Child: ${childName.text.trim()} (${childAge.text.trim()})',
      'Parent: ${parentName.text.trim()}, ${phone.text.trim()}',
      'Service needed: ${Content.I.service(service)!['name']['en']}',
      'Main reason: ${(Content.I.strings['concession'][reasonType] as Map)['en']}',
      if (reason.text.trim().isNotEmpty) 'Details: ${reason.text.trim()}',
    ].join('\n');
    final uri = Content.I.waUri(text);
    if (await openLink(context, uri)) setState(() => sentUri = uri);
  }

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    final tt = Theme.of(context).textTheme;

    if (sentUri != null) {
      return Scaffold(
        appBar: AppBar(actions: const [LangButton()]),
        body: ReadyView(
          text: app.t('app.concessionReadyText', {'days': '${Content.I.clinic['concessionDays']}'}),
          waUri: sentUri!,
          doneLabel: app.t('app.done'),
          onDone: () => Navigator.of(context).pop(),
        ),
      );
    }

    void clear(String key) {
      if (errors.containsKey(key)) setState(() => errors.remove(key));
    }

    Widget field(String key, String label, TextEditingController c, {String? hint, TextInputType? type, bool ltr = false}) => Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            FieldLabel(label),
            TextField(
              controller: c,
              keyboardType: type,
              textDirection: ltr ? TextDirection.ltr : null,
              decoration: InputDecoration(hintText: hint, errorText: errors[key]),
              onChanged: (_) => clear(key),
            ),
          ],
        );

    final policy = [
      ('whoCan', 'whoCanV'),
      ('discount', 'discountV'),
      ('docs', 'docsV'),
      ('reviewer', 'reviewerV'),
      ('decision', 'decisionV'),
    ];

    return PageScaffold(
      title: app.t('concession.title'),
      lead: app.t('concession.lead'),
      children: [
        SoftCard(
          color: C.leafSoft,
          border: false,
          child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
            const Icon(Icons.lock_rounded, color: C.leafDeep),
            const SizedBox(width: 12),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(app.t('concession.privacyTitle'), style: tt.titleMedium),
                const SizedBox(height: 4),
                Text(app.t('concession.privacyText')),
              ]),
            ),
          ]),
        ),
        const SizedBox(height: 12),
        SoftCard(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(app.t('concession.policyTitle'), style: tt.titleMedium),
            for (final (k, v) in policy)
              Padding(
                padding: const EdgeInsets.only(top: 8),
                child: Text.rich(TextSpan(children: [
                  TextSpan(text: '${app.t('concession.$k')}: ', style: const TextStyle(fontWeight: FontWeight.w800)),
                  TextSpan(text: app.t('concession.$v', {'days': '${Content.I.clinic['concessionDays']}'})),
                ])),
              ),
          ]),
        ),
        SectionTitle(app.t('concession.childSection')),
        field('childName', app.t('book.childName'), childName),
        field('childAge', app.t('book.childAge'), childAge, hint: app.t('book.agePh')),
        field('parentName', app.t('book.parentName'), parentName),
        field('phone', app.t('book.phone'), phone, hint: app.t('book.phonePh'), type: TextInputType.phone, ltr: true),
        SectionTitle(app.t('concession.requestSection')),
        FieldLabel(app.t('concession.serviceNeeded')),
        DropdownButtonFormField<String>(
          initialValue: service,
          isExpanded: true,
          hint: Text(app.t('common.select')),
          decoration: InputDecoration(errorText: errors['service']),
          items: [for (final s in Content.I.services) DropdownMenuItem(value: s['slug'] as String, child: Text(app.L(s['name']), overflow: TextOverflow.ellipsis))],
          onChanged: (v) => setState(() {
            service = v;
            errors.remove('service');
          }),
        ),
        FieldLabel(app.t('concession.reasonType')),
        RadioGroup<String>(
          groupValue: reasonType,
          onChanged: (v) => setState(() {
            reasonType = v;
            errors.remove('reasonType');
          }),
          child: Column(children: [
            for (final r in ['reason1', 'reason2', 'reason3', 'reason4'])
              RadioListTile<String>(value: r, contentPadding: EdgeInsets.zero, title: Text(app.t('concession.$r'))),
          ]),
        ),
        ErrorText(errors['reasonType']),
        FieldLabel(app.t('concession.reason'), optional: true),
        TextField(controller: reason, maxLines: 4, decoration: InputDecoration(hintText: app.t('concession.reasonPh'))),
        const SizedBox(height: 12),
        Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          const Icon(Icons.attach_file_rounded, color: C.muted, size: 20),
          const SizedBox(width: 8),
          Expanded(child: Text(app.t('app.docHint'), style: tt.bodySmall?.copyWith(color: C.muted))),
        ]),
        const SizedBox(height: 8),
        CheckboxListTile(
          value: consent,
          contentPadding: EdgeInsets.zero,
          controlAffinity: ListTileControlAffinity.leading,
          title: Text(app.t('concession.consent')),
          onChanged: (v) => setState(() {
            consent = v ?? false;
            errors.remove('consent');
          }),
        ),
        ErrorText(errors['consent']),
        const SizedBox(height: 20),
        FilledButton.icon(
          style: FilledButton.styleFrom(backgroundColor: C.wa),
          onPressed: _submit,
          icon: const Icon(Icons.chat_rounded),
          label: Text(app.t('app.waSubmit')),
        ),
      ],
    );
  }
}
