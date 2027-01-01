import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';

import '../data/models.dart';
import '../data/repo.dart';
import '../theme.dart';
import '../ui.dart';
import 'doctor_home.dart' show OffDatesEditor, PayAccountEditor;

class DoctorsAdmin extends StatefulWidget {
  const DoctorsAdmin({super.key});
  @override
  State<DoctorsAdmin> createState() => _DoctorsAdminState();
}

class _DoctorsAdminState extends State<DoctorsAdmin> {
  final stream = Repo.doctorsStream();
  @override
  Widget build(BuildContext context) => Scaffold(
        floatingActionButton: FloatingActionButton.extended(
          onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const DoctorEditor())),
          icon: const Icon(Icons.person_add_alt),
          label: const Text('Add doctor'),
        ),
        body: Live<List<Doctor>>(stream, builder: (c, docs) {
          if (docs.isEmpty) return const Empty('No doctors yet. Add the first one – they get a login for this app and appear on the website.', icon: Icons.medical_services_outlined);
          return ListView(padding: const EdgeInsets.fromLTRB(16, 8, 16, 100), children: [
            for (final d in docs)
              Card(
                margin: const EdgeInsets.only(bottom: 10),
                child: ListTile(
                  contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
                  leading: CircleAvatar(backgroundColor: d.active ? C.tealSoft : C.line, child: Text(d.name.isEmpty ? '?' : d.name[0])),
                  title: Text(d.name, style: const TextStyle(fontWeight: FontWeight.w800)),
                  subtitle: Text('${d.title.isEmpty ? '' : '${d.title}\n'}${d.active ? d.scheduleSummary : 'Switched off – hidden from the website'}'),
                  isThreeLine: d.title.isNotEmpty,
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => DoctorEditor(doctor: d))),
                ),
              ),
          ]);
        }),
      );
}

class DoctorEditor extends StatefulWidget {
  const DoctorEditor({super.key, this.doctor});
  final Doctor? doctor;
  @override
  State<DoctorEditor> createState() => _DoctorEditorState();
}

class _DoctorEditorState extends State<DoctorEditor> {
  final form = GlobalKey<FormState>();
  late final name = TextEditingController(text: widget.doctor?.name);
  late final title = TextEditingController(text: widget.doctor?.title);
  late final bio = TextEditingController(text: widget.doctor?.bio);
  late final nameUr = TextEditingController(text: widget.doctor?.data['nameUr']?.toString());
  late final titleUr = TextEditingController(text: widget.doctor?.data['titleUr']?.toString());
  late final quals = TextEditingController(text: widget.doctor?.qualifications.join('\n'));
  late final order = TextEditingController(text: '${widget.doctor?.order ?? 10}');
  final email = TextEditingController();
  final password = TextEditingController();
  final phone = TextEditingController();
  late Set<String> services = {...?widget.doctor?.services};
  late int slotMinutes = widget.doctor?.slotMinutes ?? 60;
  late Map<String, Span> schedule = widget.doctor?.schedule ??
      {for (final d in weekdays.take(6)) d: const Span('09:00', '17:00')};
  final servicesStream = Repo.servicesStream();
  late final liveDoctor = widget.doctor == null ? null : Repo.doctorStream(widget.doctor!.id);

  bool get isNew => widget.doctor == null;

  Map<String, dynamic> profile() => {
        'name': name.text.trim(),
        'title': title.text.trim(),
        'bio': bio.text.trim(),
        'nameUr': nameUr.text.trim(),
        'titleUr': titleUr.text.trim(),
        'qualifications': quals.text.split('\n').map((l) => l.trim()).where((l) => l.isNotEmpty).toList(),
        'services': services.toList(),
        'slotMinutes': slotMinutes,
        'schedule': {for (final e in schedule.entries) e.key: e.value.toMap()},
        'order': int.tryParse(order.text.trim()) ?? 10,
      };

  Future<void> save() async {
    if (!form.currentState!.validate()) return;
    if (services.isEmpty) return toast(context, 'Pick at least one service this doctor offers.', error: true);
    for (final e in schedule.entries) {
      if (minutesOf(e.value.end) - minutesOf(e.value.start) < slotMinutes) {
        return toast(context, '${weekdayNames[e.key]}: the end time must be at least one appointment after the start.', error: true);
      }
    }
    final ok = await attempt(context, () async {
      if (isNew) {
        await Repo.createStaffAccount(role: 'doctor', email: email.text, password: password.text, name: name.text.trim(), phone: phone.text.trim(), profile: profile());
      } else {
        await Repo.saveDoctor(widget.doctor!.id, profile());
      }
    }, done: isNew ? 'Doctor added. Share the email and password with them.' : 'Saved');
    if (ok && mounted) Navigator.pop(context);
  }

  Future<String?> pickTime(String current) async {
    final m = minutesOf(current);
    final t = await showTimePicker(context: context, initialTime: TimeOfDay(hour: m ~/ 60, minute: m % 60));
    return t == null ? null : '${two(t.hour)}:${two(t.minute)}';
  }

  @override
  Widget build(BuildContext context) {
    final d = widget.doctor;
    return Scaffold(
      appBar: AppBar(title: Text(isNew ? 'Add doctor' : d!.name)),
      body: Form(
        key: form,
        child: ListView(padding: const EdgeInsets.fromLTRB(16, 4, 16, 60), children: [
          if (!isNew) _Totals(d!),
          const Section('Profile (shown on the website)'),
          TextFormField(controller: name, decoration: const InputDecoration(labelText: 'Full name'), validator: (v) => (v ?? '').trim().isEmpty ? 'Required' : null),
          const SizedBox(height: 10),
          TextFormField(controller: title, decoration: const InputDecoration(labelText: 'Title, e.g. Speech-Language Pathologist')),
          const SizedBox(height: 10),
          TextFormField(controller: quals, minLines: 2, maxLines: 6, decoration: const InputDecoration(labelText: 'Qualifications (one per line)', hintText: 'MS Clinical Psychology\nPACP Licence No. 197')),
          const SizedBox(height: 10),
          TextFormField(controller: bio, minLines: 2, maxLines: 5, decoration: const InputDecoration(labelText: 'About / experience (optional)')),
          const SizedBox(height: 10),
          TextFormField(controller: nameUr, textDirection: TextDirection.rtl, decoration: const InputDecoration(labelText: 'Name in Urdu (optional)')),
          const SizedBox(height: 10),
          TextFormField(controller: titleUr, textDirection: TextDirection.rtl, decoration: const InputDecoration(labelText: 'Title in Urdu (optional)')),
          const SizedBox(height: 10),
          TextFormField(controller: order, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Order on the website (1 = first)')),
          if (isNew) ...[
            const Section('Login for this app'),
            TextFormField(controller: email, keyboardType: TextInputType.emailAddress, decoration: const InputDecoration(labelText: 'Email'), validator: (v) => (v ?? '').contains('@') ? null : 'Enter an email'),
            const SizedBox(height: 10),
            TextFormField(controller: password, decoration: const InputDecoration(labelText: 'Starting password (they can change it)'), validator: (v) => (v ?? '').length < 6 ? 'At least 6 characters' : null),
            const SizedBox(height: 10),
            TextFormField(controller: phone, keyboardType: TextInputType.phone, decoration: const InputDecoration(labelText: 'Phone (optional, staff only)'),
                validator: (v) => (v ?? '').trim().isEmpty || isPkPhone(v!) ? null : 'Use 03XXXXXXXXX'),
          ],
          const Section('Services'),
          Live<List<Service>>(servicesStream, builder: (c, list) => Wrap(spacing: 8, runSpacing: 8, children: [
                for (final s in list)
                  FilterChip(
                    label: Text(s.name),
                    selected: services.contains(s.id),
                    onSelected: (on) => setState(() => on ? services.add(s.id) : services.remove(s.id)),
                  ),
              ])),
          const Section('Timings'),
          Row(children: [
            const Expanded(child: Text('Each appointment lasts', style: TextStyle(fontWeight: FontWeight.w700))),
            DropdownButton<int>(
              value: slotMinutes,
              items: [for (final m in const [15, 20, 30, 45, 60, 90, 120]) DropdownMenuItem(value: m, child: Text('$m min'))],
              onChanged: (v) => setState(() => slotMinutes = v!),
            ),
          ]),
          Card(
            child: Column(children: [
              for (final day in weekdays)
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 8),
                  child: Row(children: [
                    Switch(value: schedule.containsKey(day), onChanged: (on) => setState(() => on ? schedule[day] = const Span('09:00', '17:00') : schedule.remove(day))),
                    SizedBox(width: 44, child: Text(weekdayNames[day]!.substring(0, 3), style: const TextStyle(fontWeight: FontWeight.w800))),
                    if (schedule[day] == null)
                      const Expanded(child: Text('Off', style: TextStyle(color: C.muted)))
                    else ...[
                      TextButton(
                        onPressed: () async {
                          final t = await pickTime(schedule[day]!.start);
                          if (t != null) setState(() => schedule[day] = Span(t, schedule[day]!.end));
                        },
                        child: Text(niceTime(schedule[day]!.start)),
                      ),
                      const Text('to'),
                      TextButton(
                        onPressed: () async {
                          final t = await pickTime(schedule[day]!.end);
                          if (t != null) setState(() => schedule[day] = Span(schedule[day]!.start, t));
                        },
                        child: Text(niceTime(schedule[day]!.end)),
                      ),
                      Expanded(
                        child: Text(
                          '${slotsFor(schedule: {day: schedule[day]!}, slotMinutes: slotMinutes, offDates: const [], date: _nextDay(day)).length} slots',
                          textAlign: TextAlign.end, style: const TextStyle(color: C.muted, fontSize: 12),
                        ),
                      ),
                    ],
                  ]),
                ),
            ]),
          ),
          const SizedBox(height: 20),
          BusyButton(label: isNew ? 'Create doctor' : 'Save changes', icon: Icons.save_outlined, onPressed: save),
          if (!isNew) ...[
            Live<Doctor?>(liveDoctor!, builder: (c, live) => live == null ? const SizedBox.shrink() : OffDatesEditor(doctor: live)),
            PayAccountEditor(doctor: d!),
            const Section('Account'),
            _AccountActions(d),
          ],
        ]),
      ),
    );
  }

  /// Any date that falls on [day], just to count slots.
  static DateTime _nextDay(String day) {
    final now = DateTime.now();
    final want = weekdays.indexOf(day) + 1;
    return now.add(Duration(days: (want - now.weekday) % 7));
  }
}

class _Totals extends StatelessWidget {
  const _Totals(this.d);
  final Doctor d;
  @override
  Widget build(BuildContext context) => FutureBuilder<(int, double)>(
        future: Repo.doctorTotals(d.id),
        builder: (c, s) => Row(children: [
          Expanded(child: StatTile(label: 'Bookings', value: s.hasData ? '${s.data!.$1}' : '…', icon: Icons.event_note_outlined)),
          const SizedBox(width: 10),
          Expanded(child: StatTile(label: 'Paid fees', value: s.hasData ? money(s.data!.$2) : '…', icon: Icons.account_balance_wallet_outlined, color: C.leafDeep)),
        ]),
      );
}

class _AccountActions extends StatefulWidget {
  const _AccountActions(this.d);
  final Doctor d;
  @override
  State<_AccountActions> createState() => _AccountActionsState();
}

class _AccountActionsState extends State<_AccountActions> {
  late final user = Repo.me(widget.d.id);
  Doctor get d => widget.d;
  @override
  Widget build(BuildContext context) => Live<StaffUser?>(
        user,
        builder: (c, u) => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          if (u != null) Card(child: ListTile(leading: const Icon(Icons.mail_outline), title: Text(u.email), subtitle: Text(u.phone.isEmpty ? 'Login email' : 'Login email · ${u.phone}'))),
          const SizedBox(height: 10),
          if (u != null && u.email.isNotEmpty)
            OutlinedButton.icon(
              onPressed: () => attempt(context, () => FirebaseAuth.instance.sendPasswordResetEmail(email: u.email), done: 'Password reset link sent to ${u.email}'),
              icon: const Icon(Icons.key_outlined),
              label: const Text('Send password reset email'),
            ),
          const SizedBox(height: 10),
          BusyButton(
            outlined: true,
            color: d.active ? C.coralDeep : C.leafDeep,
            icon: d.active ? Icons.person_off_outlined : Icons.person_outline,
            label: d.active ? 'Switch off this doctor' : 'Switch this doctor back on',
            onPressed: () async {
              if (d.active && !await confirm(context, 'Switch off ${d.name}?', 'They can no longer sign in to this app or be booked on the website. Existing bookings stay.', yes: 'Switch off', danger: true)) return;
              if (!context.mounted) return;
              final ok = await attempt(context, () => Repo.setActive(d.id, !d.active), done: d.active ? 'Doctor switched off' : 'Doctor switched on');
              if (ok && context.mounted) Navigator.pop(context);
            },
          ),
        ]),
      );
}
