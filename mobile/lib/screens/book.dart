import 'package:flutter/material.dart';

import '../app_state.dart';
import '../theme.dart';
import '../widgets.dart';
import 'more.dart';

String _iso(DateTime d) => '${d.year}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';

/// Booking form. Until the Firebase backend is connected, the request is sent
/// to the clinic as a pre-filled WhatsApp message (the website offers the same).
class BookScreen extends StatefulWidget {
  const BookScreen({super.key, this.asTab = false, this.initialService, this.initialClinician, this.online = false});
  final bool asTab;
  final String? initialService;
  final String? initialClinician;
  final bool online;

  @override
  State<BookScreen> createState() => _BookScreenState();
}

class _BookScreenState extends State<BookScreen> {
  String? service;
  String clinician = 'any';
  String mode = 'clinic';
  DateTime? date;
  String? time;
  String confirmVia = 'whatsapp';
  final childName = TextEditingController();
  final childAge = TextEditingController();
  final parentName = TextEditingController();
  final phone = TextEditingController();
  final notes = TextEditingController();
  Map<String, String> errors = {};
  String? reference;
  Uri? sentUri;

  @override
  void initState() {
    super.initState();
    _reset();
  }

  void _reset() {
    final s = Content.I.service(widget.initialService);
    service = s?['slug'];
    final m = Content.I.member(widget.initialClinician);
    clinician = m != null && service != null && (m['services'] as List).contains(service) ? m['id'] : 'any';
    mode = widget.online && s?['online'] != false ? 'online' : 'clinic';
    date = null;
    time = null;
    confirmVia = 'whatsapp';
    for (final c in [childName, childAge, parentName, phone, notes]) {
      c.clear();
    }
    errors = {};
    reference = null;
    sentUri = null;
  }

  @override
  void dispose() {
    for (final c in [childName, childAge, parentName, phone, notes]) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> _submit() async {
    final app = context.app;
    final e = <String, String>{};
    if (service == null) e['service'] = app.t('common.choose');
    if (date == null) e['date'] = app.t('common.required');
    if (time == null) e['time'] = app.t('common.choose');
    if (childName.text.trim().isEmpty) e['childName'] = app.t('common.required');
    if (childAge.text.trim().isEmpty) e['childAge'] = app.t('common.required');
    if (parentName.text.trim().isEmpty) e['parentName'] = app.t('common.required');
    if (!isValidPkPhone(phone.text)) e['phone'] = app.t('common.phoneInvalid');
    setState(() => errors = e);
    if (e.isNotEmpty) return;

    final ref = makeRef();
    final s = Content.I.service(service)!;
    final m = Content.I.member(clinician);
    // In English for the clinic team, like the website's WhatsApp message.
    final text = [
      'Appointment request $ref (from the app)',
      'Service: ${s['name']['en']}',
      'Clinician: ${m == null ? 'Any available' : m['name']['en']}',
      'Mode: ${mode == 'online' ? 'Online video' : 'At the clinic'}',
      'Date: ${_iso(date!)} at $time',
      'Child: ${childName.text.trim()} (${childAge.text.trim()})',
      'Parent: ${parentName.text.trim()}, ${phone.text.trim()}',
      'Confirm by: ${confirmVia == 'whatsapp' ? 'WhatsApp' : 'SMS'}',
      if (notes.text.trim().isNotEmpty) 'Notes: ${notes.text.trim()}',
    ].join('\n');
    final uri = Content.I.waUri(text);
    if (await openLink(context, uri)) {
      setState(() {
        reference = ref;
        sentUri = uri;
      });
    }
  }

  Future<void> _pickDate() async {
    final now = DateTime.now();
    final first = DateTime(now.year, now.month, now.day + 1);
    final picked = await showDatePicker(context: context, firstDate: first, lastDate: first.add(const Duration(days: 120)), initialDate: date ?? first);
    if (picked != null) {
      setState(() {
        date = picked;
        errors.remove('date');
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    final tt = Theme.of(context).textTheme;

    if (sentUri != null) {
      return Scaffold(
        appBar: AppBar(automaticallyImplyLeading: !widget.asTab, actions: const [LangButton()]),
        body: ReadyView(
          text: app.t('app.bookReadyText', {'via': confirmVia == 'whatsapp' ? app.t('book.whatsapp') : app.t('book.sms')}),
          reference: reference,
          waUri: sentUri!,
          doneLabel: widget.asTab ? app.t('book.another') : app.t('app.done'),
          onDone: () => widget.asTab ? setState(_reset) : Navigator.of(context).pop(),
        ),
      );
    }

    final selected = Content.I.service(service);
    final canOnline = selected == null || selected['online'] == true;
    final clinicians = Content.I.team.where((m) => (m['services'] as List).contains(service)).toList();

    InputDecoration deco(String key, [String? hint]) => InputDecoration(hintText: hint, errorText: errors[key]);
    void clear(String key) {
      if (errors.containsKey(key)) setState(() => errors.remove(key));
    }

    return PageScaffold(
      showBack: !widget.asTab,
      title: app.t('book.title'),
      lead: app.t('book.lead'),
      children: [
        // 1. Choose care
        _StepHeader(1, app.t('book.step1')),
        FieldLabel(app.t('book.service')),
        DropdownButtonFormField<String>(
          initialValue: service,
          isExpanded: true,
          hint: Text(app.t('common.select')),
          decoration: deco('service'),
          items: [for (final s in Content.I.services) DropdownMenuItem(value: s['slug'] as String, child: Text('${s['icon']}  ${app.L(s['name'])}', overflow: TextOverflow.ellipsis))],
          onChanged: (v) => setState(() {
            service = v;
            clinician = 'any';
            if (Content.I.service(v)?['online'] != true) mode = 'clinic';
            errors.remove('service');
          }),
        ),
        if (service != null) ...[
          FieldLabel(app.t('book.clinician')),
          Choices<String>(
            value: clinician,
            options: [('any', app.t('book.anyClinician'), true), for (final m in clinicians) (m['id'] as String, app.L(m['name']), true)],
            onChanged: (v) => setState(() => clinician = v),
          ),
        ],
        FieldLabel(app.t('book.mode')),
        Choices<String>(
          value: mode,
          options: [('clinic', app.t('book.modeClinic'), true), ('online', app.t('book.modeOnline'), canOnline)],
          onChanged: (v) => setState(() => mode = v),
        ),
        if (!canOnline) Padding(padding: const EdgeInsets.only(top: 6), child: Text(app.t('book.notOnline'), style: tt.bodySmall?.copyWith(color: C.muted))),

        // 2. Day & time
        _StepHeader(2, app.t('book.step2')),
        FieldLabel(app.t('book.date')),
        OutlinedButton.icon(
          style: OutlinedButton.styleFrom(
            alignment: AlignmentDirectional.centerStart,
            side: BorderSide(color: errors.containsKey('date') ? C.coralDeep : C.line, width: 1.5),
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
          ),
          onPressed: _pickDate,
          icon: const Icon(Icons.calendar_month_rounded),
          label: Text(date == null ? app.t('common.select') : MaterialLocalizations.of(context).formatFullDate(date!)),
        ),
        ErrorText(errors['date']),
        FieldLabel(app.t('book.time')),
        Choices<String>(
          value: time,
          options: [for (final s in List<String>.from(Content.I.clinic['slots'])) (s, s, true)],
          onChanged: (v) => setState(() {
            time = v;
            errors.remove('time');
          }),
        ),
        ErrorText(errors['time']),

        // 3. Details
        _StepHeader(3, app.t('book.step3')),
        FieldLabel(app.t('book.childName')),
        TextField(controller: childName, decoration: deco('childName'), textCapitalization: TextCapitalization.words, onChanged: (_) => clear('childName')),
        FieldLabel(app.t('book.childAge')),
        TextField(controller: childAge, decoration: deco('childAge', app.t('book.agePh')), onChanged: (_) => clear('childAge')),
        FieldLabel(app.t('book.parentName')),
        TextField(controller: parentName, decoration: deco('parentName'), textCapitalization: TextCapitalization.words, onChanged: (_) => clear('parentName')),
        FieldLabel(app.t('book.phone')),
        TextField(
          controller: phone,
          keyboardType: TextInputType.phone,
          textDirection: TextDirection.ltr,
          decoration: deco('phone', app.t('book.phonePh')),
          onChanged: (_) => clear('phone'),
        ),
        FieldLabel(app.t('book.confirmVia')),
        Choices<String>(
          value: confirmVia,
          options: [('whatsapp', app.t('book.whatsapp'), true), ('sms', app.t('book.sms'), true)],
          onChanged: (v) => setState(() => confirmVia = v),
        ),
        FieldLabel(app.t('book.notes'), optional: true),
        TextField(controller: notes, maxLines: 3, decoration: const InputDecoration()),
        const SizedBox(height: 24),
        if (errors.isNotEmpty) Padding(padding: const EdgeInsets.only(bottom: 10), child: ErrorText(app.t('common.required'))),
        FilledButton.icon(
          style: FilledButton.styleFrom(backgroundColor: C.wa),
          onPressed: _submit,
          icon: const Icon(Icons.chat_rounded),
          label: Text(app.t('app.waSubmit')),
        ),
        const SizedBox(height: 14),
        Center(
          child: TextButton(
            onPressed: () => push(context, const ConcessionScreen()),
            child: Text('${app.t('book.concessionHint')} ${app.t('home.concessionCta')}'),
          ),
        ),
      ],
    );
  }
}

class _StepHeader extends StatelessWidget {
  const _StepHeader(this.n, this.title);
  final int n;
  final String title;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(top: 18, bottom: 2),
        child: Row(children: [
          CircleAvatar(radius: 14, backgroundColor: C.ink, child: Text('$n', style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w800))),
          const SizedBox(width: 10),
          Expanded(child: Text(title, style: Theme.of(context).textTheme.titleMedium)),
        ]),
      );
}
