import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:flutter/material.dart';

import '../data/models.dart';
import '../data/repo.dart';
import '../theme.dart';
import '../ui.dart';

/// One editable field of a Firestore document. [key] may be nested: 'title.en'.
class Spec {
  const Spec(this.key, this.label, {this.kind = Kind.text, this.help, this.required = false, this.options});
  final String key;
  final String label;
  final Kind kind;
  final String? help;
  final bool required;
  final Map<String, String>? options;
  bool get rtl => key.endsWith('.ur');
}

enum Kind { text, multiline, lines, number, toggle, choice, heading }

Object? _get(Map<String, dynamic> m, String key) {
  Object? v = m;
  for (final k in key.split('.')) {
    v = v is Map ? v[k] : null;
  }
  return v;
}

void _put(Map<String, dynamic> m, String key, Object? value) {
  final parts = key.split('.');
  var cur = m;
  for (final k in parts.take(parts.length - 1)) {
    cur = (cur[k] ??= <String, dynamic>{}) as Map<String, dynamic>;
  }
  cur[parts.last] = value;
}

/// Edits (or creates) one document in [collection] with the given fields. Saved with merge,
/// so fields not shown here (e.g. a service's fee) are kept.
class DocEditor extends StatefulWidget {
  const DocEditor({super.key, required this.title, required this.collection, required this.specs, this.id, this.initial = const {}, this.newId, this.canDelete = true});
  final String title;
  final String collection;
  final List<Spec> specs;
  final String? id;
  final Map<String, dynamic> initial;
  /// Builds the id of a new document from the entered values (null = automatic id).
  final String Function(Map<String, dynamic> values)? newId;
  final bool canDelete;
  @override
  State<DocEditor> createState() => _DocEditorState();
}

class _DocEditorState extends State<DocEditor> {
  final form = GlobalKey<FormState>();
  final text = <String, TextEditingController>{};
  final flags = <String, bool>{};
  final picks = <String, String>{};

  @override
  void initState() {
    super.initState();
    for (final s in widget.specs) {
      final v = _get(widget.initial, s.key);
      switch (s.kind) {
        case Kind.toggle:
          flags[s.key] = v is bool ? v : true;
        case Kind.choice:
          picks[s.key] = v?.toString() ?? s.options!.keys.first;
        case Kind.lines:
          text[s.key] = TextEditingController(text: v is List ? v.join('\n') : '');
        case Kind.heading:
          break;
        default:
          text[s.key] = TextEditingController(text: v?.toString() ?? '');
      }
    }
  }

  Map<String, dynamic> values() {
    final out = <String, dynamic>{};
    for (final s in widget.specs) {
      switch (s.kind) {
        case Kind.toggle:
          _put(out, s.key, flags[s.key]);
        case Kind.choice:
          _put(out, s.key, picks[s.key]);
        case Kind.lines:
          _put(out, s.key, text[s.key]!.text.split('\n').map((l) => l.trim()).where((l) => l.isNotEmpty).toList());
        case Kind.number:
          _put(out, s.key, num.tryParse(text[s.key]!.text.trim()) ?? 0);
        case Kind.heading:
          break;
        default:
          _put(out, s.key, text[s.key]!.text.trim());
      }
    }
    return out;
  }

  Future<void> save() async {
    if (!form.currentState!.validate()) return;
    final v = values()..['updatedAt'] = FieldValue.serverTimestamp();
    final col = Repo.db.collection(widget.collection);
    final ref = widget.id != null ? col.doc(widget.id) : (widget.newId != null ? col.doc(widget.newId!(v)) : col.doc());
    if (widget.id == null) {
      final exists = (await ref.get()).exists;
      if (!mounted) return;
      if (exists) return toast(context, 'Something with this name already exists. Choose another name.', error: true);
    }
    final ok = await attempt(context, () => ref.set(v, SetOptions(merge: true)), done: 'Saved – the website shows it now');
    if (ok && mounted) Navigator.pop(context);
  }

  Future<void> delete() async {
    if (!await confirm(context, 'Delete this?', 'It disappears from the website. This cannot be undone.', yes: 'Delete', danger: true)) return;
    if (!mounted) return;
    final ok = await attempt(context, () => Repo.deleteContent(widget.collection, widget.id!), done: 'Deleted');
    if (ok && mounted) Navigator.pop(context);
  }

  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(title: Text(widget.title), actions: [
          if (widget.id != null && widget.canDelete) IconButton(tooltip: 'Delete', icon: const Icon(Icons.delete_outline), onPressed: delete),
        ]),
        body: Form(
          key: form,
          child: ListView(padding: const EdgeInsets.fromLTRB(16, 4, 16, 60), children: [
            for (final s in widget.specs) _field(s),
            const SizedBox(height: 16),
            BusyButton(label: 'Save', icon: Icons.save_outlined, onPressed: save),
          ]),
        ),
      );

  Widget _field(Spec s) {
    final help = s.help == null ? null : Text(s.help!, style: const TextStyle(color: C.muted, fontSize: 12.5));
    switch (s.kind) {
      case Kind.heading:
        return Section(s.label);
      case Kind.toggle:
        return SwitchListTile(contentPadding: EdgeInsets.zero, value: flags[s.key]!, onChanged: (v) => setState(() => flags[s.key] = v), title: Text(s.label), subtitle: help);
      case Kind.choice:
        return Padding(
          padding: const EdgeInsets.only(bottom: 10),
          child: DropdownButtonFormField<String>(
            initialValue: s.options!.containsKey(picks[s.key]) ? picks[s.key] : s.options!.keys.first,
            decoration: InputDecoration(labelText: s.label),
            items: [for (final e in s.options!.entries) DropdownMenuItem(value: e.key, child: Text(e.value, overflow: TextOverflow.ellipsis))],
            onChanged: (v) => setState(() => picks[s.key] = v!),
          ),
        );
      default:
        final multi = s.kind == Kind.multiline || s.kind == Kind.lines;
        return Padding(
          padding: const EdgeInsets.only(bottom: 10),
          child: TextFormField(
            controller: text[s.key],
            textDirection: s.rtl ? TextDirection.rtl : null,
            keyboardType: s.kind == Kind.number ? TextInputType.number : (multi ? TextInputType.multiline : null),
            minLines: multi ? (s.kind == Kind.multiline && s.key.contains('body') ? 8 : 3) : 1,
            maxLines: multi ? 30 : 1,
            decoration: InputDecoration(labelText: s.label, helperText: s.help, helperMaxLines: 3, alignLabelWithHint: multi),
            validator: (v) {
              if (s.required && (v ?? '').trim().isEmpty) return 'Required';
              if (s.kind == Kind.number && num.tryParse((v ?? '').trim()) == null) return 'Enter a number';
              return null;
            },
          ),
        );
    }
  }
}

String slugOf(String s) => s.toLowerCase().replaceAll(RegExp(r'[^a-z0-9]+'), '-').replaceAll(RegExp(r'^-+|-+$'), '');

const colorOptions = {'teal': 'Teal', 'coral': 'Coral', 'lavender': 'Lavender', 'green': 'Green', 'yellow': 'Yellow', 'sky': 'Sky'};

List<Spec> bilingual(String key, String label, {Kind kind = Kind.text, bool required = false, String? help}) => [
      Spec('$key.en', '$label (English)', kind: kind, required: required, help: help),
      Spec('$key.ur', '$label (Urdu)', kind: kind, help: help),
    ];

/// The website text for one service (the fee and on/off switches are on the Services screen).
List<Spec> serviceTextSpecs() => [
      const Spec('icon', 'Emoji'),
      const Spec('color', 'Colour', kind: Kind.choice, options: colorOptions),
      const Spec('', 'Card text', kind: Kind.heading),
      ...bilingual('short', 'One-line summary', kind: Kind.multiline),
      const Spec('', 'Service page', kind: Kind.heading),
      ...bilingual('intro', 'Introduction', kind: Kind.multiline),
      ...bilingual('who', 'Who it helps'),
      ...bilingual('offer', 'What we offer', kind: Kind.lines, help: 'One item per line'),
      ...bilingual('session', 'What a session looks like', kind: Kind.lines, help: 'One step per line'),
    ];

/// Articles, FAQs and fee packages shown on the website.
class ContentScreen extends StatefulWidget {
  const ContentScreen({super.key});
  @override
  State<ContentScreen> createState() => _ContentScreenState();
}

class _ContentScreenState extends State<ContentScreen> {
  final articles = Repo.db.collection('articles').snapshots();
  final faqs = Repo.db.collection('faqs').snapshots();
  final packages = Repo.db.collection('packages').snapshots();
  final servicesStream = Repo.servicesStream();

  static const articleHelp = 'Leave a blank line between paragraphs. Start a line with "## " for a heading and "- " for a list item.';

  List<Spec> articleSpecs(Map<String, String> services) => [
        ...bilingual('title', 'Title', required: true),
        ...bilingual('excerpt', 'Short summary', kind: Kind.multiline),
        ...bilingual('body', 'Article text', kind: Kind.multiline, help: articleHelp),
        const Spec('icon', 'Emoji'),
        const Spec('color', 'Colour', kind: Kind.choice, options: colorOptions),
        const Spec('readTime', 'Minutes to read', kind: Kind.number),
        Spec('service', 'Related service', kind: Kind.choice, options: {'': 'None', ...services}),
        const Spec('order', 'Order (1 = first)', kind: Kind.number),
        const Spec('active', 'Show on the website', kind: Kind.toggle),
      ];

  static final faqSpecs = [
    ...bilingual('q', 'Question', required: true),
    ...bilingual('a', 'Answer', kind: Kind.multiline),
    const Spec('order', 'Order (1 = first)', kind: Kind.number),
    const Spec('active', 'Show on the website', kind: Kind.toggle),
  ];

  static final packageSpecs = [
    const Spec('icon', 'Emoji'),
    ...bilingual('name', 'Name', required: true),
    const Spec('price', 'Price as shown, e.g. 25,000 / month', required: true),
    ...bilingual('features', 'What is included', kind: Kind.lines, help: 'One item per line'),
    const Spec('featured', 'Highlight as most popular', kind: Kind.toggle),
    const Spec('order', 'Order (1 = first)', kind: Kind.number),
    const Spec('active', 'Show on the website', kind: Kind.toggle),
  ];

  void open(Widget w) => Navigator.push(context, MaterialPageRoute(builder: (_) => w));

  Widget list(Stream<QuerySnapshot<Map<String, dynamic>>> stream, String empty, String Function(Map<String, dynamic>) title,
          String Function(Map<String, dynamic>) subtitle, Widget Function(QueryDocumentSnapshot<Map<String, dynamic>>) editor) =>
      Live<QuerySnapshot<Map<String, dynamic>>>(stream, builder: (c, q) {
        final docs = q.docs.toList()..sort((a, b) => ((a.data()['order'] as num?) ?? 99).compareTo((b.data()['order'] as num?) ?? 99));
        return ListView(padding: const EdgeInsets.fromLTRB(16, 8, 16, 100), children: [
          if (docs.isEmpty) Empty(empty),
          for (final d in docs)
            Card(
              margin: const EdgeInsets.only(bottom: 10),
              child: ListTile(
                title: Text(title(d.data()), style: TextStyle(fontWeight: FontWeight.w800, color: d.data()['active'] == false ? C.muted : C.ink)),
                subtitle: Text(subtitle(d.data()), maxLines: 2, overflow: TextOverflow.ellipsis),
                trailing: const Icon(Icons.edit_outlined),
                onTap: () => open(editor(d)),
              ),
            ),
        ]);
      });

  String en(Object? v) => v is Map ? '${v['en'] ?? ''}' : '${v ?? ''}';

  @override
  Widget build(BuildContext context) => DefaultTabController(
        length: 3,
        child: Live<List<Service>>(servicesStream, builder: (c, svc) {
          final services = {for (final s in svc) s.id: s.name};
          return Builder(builder: (context) {
            return Scaffold(
              appBar: AppBar(
                title: const Text('Website content'),
                bottom: const TabBar(tabs: [Tab(text: 'Articles'), Tab(text: 'FAQs'), Tab(text: 'Packages')]),
              ),
              floatingActionButton: FloatingActionButton.extended(
                icon: const Icon(Icons.add),
                label: const Text('Add'),
                onPressed: () {
                  final tab = DefaultTabController.of(context).index;
                  open(switch (tab) {
                    0 => DocEditor(title: 'New article', collection: 'articles', specs: articleSpecs(services), initial: const {'readTime': 3, 'order': 50, 'icon': '📄'},
                        newId: (v) => slugOf(en(v['title']))),
                    1 => DocEditor(title: 'New question', collection: 'faqs', specs: faqSpecs, initial: const {'order': 50}),
                    _ => DocEditor(title: 'New package', collection: 'packages', specs: packageSpecs, initial: const {'order': 50, 'featured': false, 'icon': '🎁'},
                        newId: (v) => slugOf(en(v['name']))),
                  });
                },
              ),
              body: TabBarView(children: [
                list(articles, 'No articles yet.', (d) => '${d['icon'] ?? ''} ${en(d['title'])}', (d) => en(d['excerpt']),
                    (d) => DocEditor(title: 'Article', collection: 'articles', id: d.id, initial: d.data(), specs: articleSpecs(services))),
                list(faqs, 'No questions yet.', (d) => en(d['q']), (d) => en(d['a']),
                    (d) => DocEditor(title: 'Question', collection: 'faqs', id: d.id, initial: d.data(), specs: faqSpecs)),
                list(packages, 'No packages yet.', (d) => '${d['icon'] ?? ''} ${en(d['name'])}', (d) => '${d['price'] ?? ''}',
                    (d) => DocEditor(title: 'Package', collection: 'packages', id: d.id, initial: d.data(), specs: packageSpecs)),
              ]),
            );
          });
        }),
      );
}
