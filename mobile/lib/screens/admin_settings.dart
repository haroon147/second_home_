import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:flutter/material.dart';

import '../data/models.dart';
import '../data/repo.dart';
import '../theme.dart';
import '../ui.dart';
import 'admin_content.dart';
import 'doctor_home.dart' show DatesEditor;

/// Services with their fees. Changing a fee affects new bookings only.
class ServicesScreen extends StatefulWidget {
  const ServicesScreen({super.key});
  @override
  State<ServicesScreen> createState() => _ServicesScreenState();
}

class _ServicesScreenState extends State<ServicesScreen> {
  final stream = Repo.servicesStream();
  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(title: const Text('Services and fees')),
        floatingActionButton: FloatingActionButton.extended(
          onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const ServiceEditor())),
          icon: const Icon(Icons.add),
          label: const Text('New service'),
        ),
        body: Live<List<Service>>(stream, builder: (c, list) => ListView(padding: const EdgeInsets.fromLTRB(16, 4, 16, 100), children: [
              const Padding(
                padding: EdgeInsets.only(bottom: 10),
                child: Text('Fees show on the website straight away. Bookings already made keep the fee they were booked at.', style: TextStyle(color: C.muted)),
              ),
              if (list.isEmpty) const Empty('No services yet.'),
              for (final s in list)
                Card(
                  margin: const EdgeInsets.only(bottom: 10),
                  child: ListTile(
                    leading: Text(s.icon, style: const TextStyle(fontSize: 26)),
                    title: Text(s.name, style: TextStyle(fontWeight: FontWeight.w800, color: s.active ? C.ink : C.muted)),
                    subtitle: Text([
                      if (s.fee <= 0) 'Fee not set' else '${money(s.fee)} ${s.unit}',
                      if (s.online) 'online too',
                      if (!s.active) 'hidden',
                    ].join(' · ')),
                    trailing: s.fee <= 0 ? const Icon(Icons.warning_amber_rounded, color: C.coral) : const Icon(Icons.edit_outlined),
                    onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => ServiceEditor(service: s))),
                  ),
                ),
            ])),
      );
}

class ServiceEditor extends StatefulWidget {
  const ServiceEditor({super.key, this.service});
  final Service? service;
  @override
  State<ServiceEditor> createState() => _ServiceEditorState();
}

class _ServiceEditorState extends State<ServiceEditor> {
  final form = GlobalKey<FormState>();
  late final s = widget.service;
  late final slug = TextEditingController(text: s?.id);
  late final nameEn = TextEditingController(text: s?.name);
  late final nameUr = TextEditingController(text: s?.nameUr);
  late final fee = TextEditingController(text: s == null ? '' : '${s!.fee.round()}');
  late final unitEn = TextEditingController(text: s?.unit ?? 'per session');
  late final unitUr = TextEditingController(text: s?.data['unit'] is Map ? '${s!.data['unit']['ur'] ?? ''}' : 'فی سیشن');
  late final icon = TextEditingController(text: s?.data['icon']?.toString() ?? '✨');
  late final order = TextEditingController(text: '${s?.order ?? 50}');
  late bool active = s?.active ?? true;
  late bool online = s?.online ?? false;

  Future<void> save() async {
    if (!form.currentState!.validate()) return;
    final id = s?.id ?? slug.text.trim().toLowerCase().replaceAll(RegExp(r'[^a-z0-9]+'), '-').replaceAll(RegExp(r'^-|-$'), '');
    final ok = await attempt(context, () => Repo.services.doc(id).set({
          'name': {'en': nameEn.text.trim(), 'ur': nameUr.text.trim()},
          'unit': {'en': unitEn.text.trim(), 'ur': unitUr.text.trim()},
          'fee': num.parse(fee.text.trim()),
          'icon': icon.text.trim(),
          'order': int.tryParse(order.text.trim()) ?? 50,
          'active': active,
          'online': online,
          'updatedAt': FieldValue.serverTimestamp(),
        }, SetOptions(merge: true)), done: 'Saved');
    if (ok && mounted) Navigator.pop(context);
  }

  Future<void> delete() async {
    final svc = s!;
    int open = 0;
    try {
      open = await Repo.openBookingsFor(svc.id);
    } catch (_) {}
    if (!mounted) return;
    final warning = open > 0
        ? '$open upcoming booking${open == 1 ? '' : 's'} for this service will stay as they are (the doctor still sees them). '
        : '';
    if (!await confirm(context, 'Delete ${svc.name}?',
        '${warning}It is removed from the website, the fees page and every doctor. To hide it for a while instead, switch off "Bookable". This cannot be undone.',
        yes: 'Delete', danger: true)) {
      return;
    }
    if (!mounted) return;
    final nav = Navigator.of(context);
    final ok = await attempt(context, () => Repo.deleteContent('services', svc.id), done: 'Service deleted');
    if (ok) nav.pop();
  }

  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(title: Text(s == null ? 'New service' : s!.name), actions: [
          if (s != null) IconButton(tooltip: 'Delete service', icon: const Icon(Icons.delete_outline), onPressed: delete),
        ]),
        body: Form(
          key: form,
          child: ListView(padding: const EdgeInsets.all(16), children: [
            if (s == null) ...[
              TextFormField(controller: slug, decoration: const InputDecoration(labelText: 'Short id (letters and dashes, e.g. play-therapy)'),
                  validator: (v) => RegExp(r'[a-z0-9]').hasMatch((v ?? '').toLowerCase()) ? null : 'Required'),
              const SizedBox(height: 10),
            ],
            TextFormField(controller: nameEn, decoration: const InputDecoration(labelText: 'Name (English)'), validator: (v) => (v ?? '').trim().isEmpty ? 'Required' : null),
            const SizedBox(height: 10),
            TextFormField(controller: nameUr, textDirection: TextDirection.rtl, decoration: const InputDecoration(labelText: 'Name (Urdu)')),
            const SizedBox(height: 10),
            TextFormField(
              controller: fee,
              keyboardType: TextInputType.number,
              decoration: const InputDecoration(labelText: 'Fee (Rs)', prefixText: 'Rs '),
              validator: (v) => (num.tryParse((v ?? '').trim()) ?? -1) >= 0 ? null : 'Enter a number',
            ),
            const SizedBox(height: 10),
            Row(children: [
              Expanded(child: TextFormField(controller: unitEn, decoration: const InputDecoration(labelText: 'Per (English)'))),
              const SizedBox(width: 10),
              Expanded(child: TextFormField(controller: unitUr, textDirection: TextDirection.rtl, decoration: const InputDecoration(labelText: 'Per (Urdu)'))),
            ]),
            const SizedBox(height: 10),
            Row(children: [
              Expanded(child: TextFormField(controller: icon, decoration: const InputDecoration(labelText: 'Emoji'))),
              const SizedBox(width: 10),
              Expanded(child: TextFormField(controller: order, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Order'))),
            ]),
            const SizedBox(height: 6),
            SwitchListTile(value: active, onChanged: (v) => setState(() => active = v), title: const Text('Bookable'), subtitle: const Text('Off hides it from the website')),
            SwitchListTile(value: online, onChanged: (v) => setState(() => online = v), title: const Text('Can be done online'), subtitle: const Text('Parents may choose a video session')),
            const SizedBox(height: 16),
            BusyButton(label: 'Save', icon: Icons.save_outlined, onPressed: save),
            if (s != null) ...[
              const SizedBox(height: 10),
              OutlinedButton.icon(
                icon: const Icon(Icons.article_outlined),
                label: const Text('Edit the text on the website'),
                onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => DocEditor(
                      title: 'Website text', collection: 'services', id: s!.id, initial: s!.data, specs: serviceTextSpecs(), canDelete: false))),
              ),
            ],
            if (s != null) const Padding(
              padding: EdgeInsets.only(top: 10),
              child: Text('Remember to tick this service on each doctor who offers it (Doctors tab).', style: TextStyle(color: C.muted)),
            ),
            if (s != null) ...[
              const SizedBox(height: 20),
              OutlinedButton.icon(
                style: OutlinedButton.styleFrom(foregroundColor: C.coral, side: const BorderSide(color: C.coral)),
                icon: const Icon(Icons.delete_outline),
                label: const Text('Delete this service'),
                onPressed: delete,
              ),
            ],
          ]),
        ),
      );
}

/// config/clinic: contact details, opening hours and how parents can pay.
class ClinicSettingsScreen extends StatefulWidget {
  const ClinicSettingsScreen({super.key});
  @override
  State<ClinicSettingsScreen> createState() => _ClinicSettingsScreenState();
}

class _ClinicSettingsScreenState extends State<ClinicSettingsScreen> {
  final form = GlobalKey<FormState>();
  final c = <String, TextEditingController>{};
  bool bankTransfer = false;
  bool payAtClinic = true;
  bool payToDoctor = false;
  late final clinicLive = Repo.clinicRef.snapshots().map((d) => d.data() ?? <String, dynamic>{});
  bool loaded = false;
  Object? error;
  List<Map<String, dynamic>> hours = [];

  TextEditingController f(String key) => c.putIfAbsent(key, TextEditingController.new);

  @override
  void initState() {
    super.initState();
    Repo.clinicRef.get().then((d) {
      final x = d.data() ?? {};
      String l(Object? v, String lang) => v is Map ? '${v[lang] ?? ''}' : '${v ?? ''}';
      final bank = (x['bank'] as Map?) ?? {};
      for (final k in ['name', 'phoneDisplay', 'whatsapp', 'email', 'mapQuery']) {
        f(k).text = '${x[k] ?? ''}';
      }
      f('addressEn').text = l(x['address'], 'en');
      f('addressUr').text = l(x['address'], 'ur');
      for (final k in ['bankName', 'accountTitle', 'accountNumber', 'iban']) {
        f(k).text = '${bank[k] ?? ''}';
      }
      f('bankNoteEn').text = l(bank['note'], 'en');
      f('bankNoteUr').text = l(bank['note'], 'ur');
      f('daysAhead').text = '${x['bookingDaysAhead'] ?? 30}';
      hours = [for (final h in (x['hours'] as List? ?? const [])) Map<String, dynamic>.from(h as Map)];
      for (var i = 0; i < hours.length; i++) {
        f('h${i}dEn').text = l(hours[i]['days'], 'en');
        f('h${i}dUr').text = l(hours[i]['days'], 'ur');
        f('h${i}tEn').text = l(hours[i]['time'], 'en');
        f('h${i}tUr').text = l(hours[i]['time'], 'ur');
      }
      setState(() {
        bankTransfer = x['bankTransfer'] == true;
        payAtClinic = x['payAtClinic'] != false;
        payToDoctor = x['payToDoctor'] == true;
        loaded = true;
      });
    }, onError: (Object e) => setState(() => error = e));
  }

  Future<void> save() async {
    if (!form.currentState!.validate()) return;
    if (!bankTransfer && !payAtClinic && !payToDoctor) return toast(context, 'Keep at least one way to pay switched on, or parents cannot book.', error: true);
    final phone = f('phoneDisplay').text.trim();
    final digits = phone.replaceAll(RegExp(r'[^\d]'), '');
    final intl = digits.startsWith('0') ? '92${digits.substring(1)}' : digits;
    await attempt(context, () => Repo.clinicRef.set({
          'name': f('name').text.trim(),
          'phoneDisplay': phone,
          'phoneHref': 'tel:+$intl',
          'whatsapp': f('whatsapp').text.trim().isEmpty ? intl : f('whatsapp').text.replaceAll(RegExp(r'[^\d]'), ''),
          'email': f('email').text.trim(),
          'address': {'en': f('addressEn').text.trim(), 'ur': f('addressUr').text.trim()},
          'mapQuery': f('mapQuery').text.trim(),
          'hours': [
            for (var i = 0; i < hours.length; i++)
              {
                'days': {'en': f('h${i}dEn').text.trim(), 'ur': f('h${i}dUr').text.trim()},
                'time': {'en': f('h${i}tEn').text.trim(), 'ur': f('h${i}tUr').text.trim()},
              },
          ],
          'bankTransfer': bankTransfer,
          'payAtClinic': payAtClinic,
          'payToDoctor': payToDoctor,
          'bank': {
            'bankName': f('bankName').text.trim(),
            'accountTitle': f('accountTitle').text.trim(),
            'accountNumber': f('accountNumber').text.trim(),
            'iban': f('iban').text.trim(),
            'note': {'en': f('bankNoteEn').text.trim(), 'ur': f('bankNoteUr').text.trim()},
          },
          'bookingDaysAhead': int.tryParse(f('daysAhead').text.trim()) ?? 30,
          'updatedAt': FieldValue.serverTimestamp(),
        }, SetOptions(merge: true)), done: 'Clinic settings saved');
  }

  Widget field(String key, String label, {bool rtl = false, TextInputType? type, String? Function(String?)? validator, int lines = 1}) => Padding(
        padding: const EdgeInsets.only(bottom: 10),
        child: TextFormField(controller: f(key), keyboardType: type, minLines: 1, maxLines: lines, validator: validator, textDirection: rtl ? TextDirection.rtl : null, decoration: InputDecoration(labelText: label)),
      );

  @override
  Widget build(BuildContext context) {
    if (error != null) return Scaffold(appBar: AppBar(), body: ErrorText(error));
    if (!loaded) return Scaffold(appBar: AppBar(), body: const Loading());
    String? needed(String? v) => bankTransfer && (v ?? '').trim().isEmpty ? 'Needed for online payment to the clinic' : null;
    return Scaffold(
      appBar: AppBar(title: const Text('Clinic and payments')),
      body: Form(
        key: form,
        child: ListView(padding: const EdgeInsets.fromLTRB(16, 4, 16, 60), children: [
          const Section('How parents can pay'),
          Card(
            child: Column(children: [
              SwitchListTile(
                value: bankTransfer,
                onChanged: (v) => setState(() => bankTransfer = v),
                title: const Text('Online payment to the clinic'),
                subtitle: const Text('Parent pays into the clinic’s account and uploads a screenshot. The admin and the doctor can check it.'),
              ),
              SwitchListTile(
                value: payToDoctor,
                onChanged: (v) => setState(() => payToDoctor = v),
                title: const Text('Online transfer to the doctor'),
                subtitle: const Text('Parent pays into the doctor’s own account and uploads a screenshot. Only doctors who added their account are offered.'),
              ),
              SwitchListTile(value: payAtClinic, onChanged: (v) => setState(() => payAtClinic = v), title: const Text('Pay at the clinic'), subtitle: const Text('Cash or card on the day')),
            ]),
          ),
          const Padding(
            padding: EdgeInsets.all(6),
            child: Text('Switches apply when you press Save. Busy days below are saved straight away.', style: TextStyle(color: C.muted, fontSize: 13)),
          ),
          Live<Map<String, dynamic>>(clinicLive, builder: (c, x) {
            final off = (x['payOff'] as Map?) ?? const {};
            return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              for (final m in payMethods.keys)
                DatesEditor(
                  title: 'Busy days – no “${payLabel(m).toLowerCase()}”',
                  pickHelp: 'Days without ${payLabel(m).toLowerCase()}',
                  empty: 'Open on every day.',
                  dates: List<String>.from(off[m] ?? const []),
                  onSave: (list, added) => attempt(context, () => Repo.setPayOff(m, list), done: 'Saved – parents see it straight away'),
                ),
            ]);
          }),
          if (bankTransfer) ...[
            const Section('Clinic account (shown to parents)'),
            field('bankName', 'Bank name, e.g. Meezan Bank', validator: needed),
            field('accountTitle', 'Account title', validator: needed),
            field('accountNumber', 'Account number', validator: needed),
            field('iban', 'IBAN (optional)'),
            field('bankNoteEn', 'Extra note (English, optional)', lines: 3),
            field('bankNoteUr', 'Extra note (Urdu, optional)', rtl: true, lines: 3),
          ],
          const Section('Bookings'),
          field('daysAhead', 'How many days ahead parents can book', type: TextInputType.number,
              validator: (v) => (int.tryParse((v ?? '').trim()) ?? 0) > 0 ? null : 'Enter a number'),
          const Section('Contact'),
          field('name', 'Clinic name'),
          field('phoneDisplay', 'Phone, e.g. 0316 8019173', type: TextInputType.phone, validator: (v) => isPkPhone(v ?? '') ? null : 'Use a mobile number like 0316 8019173'),
          field('whatsapp', 'WhatsApp number (blank = same as phone)', type: TextInputType.phone),
          field('email', 'Email', type: TextInputType.emailAddress),
          field('addressEn', 'Address (English)', lines: 3),
          field('addressUr', 'Address (Urdu)', rtl: true, lines: 3),
          field('mapQuery', 'Google Maps search text'),
          Section('Opening hours', trailing: TextButton.icon(
            onPressed: () => setState(() => hours.add({})),
            icon: const Icon(Icons.add),
            label: const Text('Add row'),
          )),
          for (var i = 0; i < hours.length; i++)
            Card(
              margin: const EdgeInsets.only(bottom: 10),
              child: Padding(
                padding: const EdgeInsets.fromLTRB(12, 12, 4, 2),
                child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Expanded(
                    child: Column(children: [
                      Row(children: [
                        Expanded(child: field('h${i}dEn', 'Days')),
                        const SizedBox(width: 8),
                        Expanded(child: field('h${i}dUr', 'Days (Urdu)', rtl: true)),
                      ]),
                      Row(children: [
                        Expanded(child: field('h${i}tEn', 'Time')),
                        const SizedBox(width: 8),
                        Expanded(child: field('h${i}tUr', 'Time (Urdu)', rtl: true)),
                      ]),
                    ]),
                  ),
                  IconButton(
                    tooltip: 'Remove row',
                    icon: const Icon(Icons.delete_outline),
                    onPressed: () => setState(() {
                      // shift the text fields up so they stay with their rows
                      for (var j = i; j < hours.length - 1; j++) {
                        for (final k in ['dEn', 'dUr', 'tEn', 'tUr']) {
                          f('h$j$k').text = f('h${j + 1}$k').text;
                        }
                      }
                      for (final k in ['dEn', 'dUr', 'tEn', 'tUr']) {
                        f('h${hours.length - 1}$k').text = '';
                      }
                      hours.removeLast();
                    }),
                  ),
                ]),
              ),
            ),
          const SizedBox(height: 16),
          BusyButton(label: 'Save settings', icon: Icons.save_outlined, onPressed: save),
        ]),
      ),
    );
  }
}
