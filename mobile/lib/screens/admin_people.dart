import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:flutter/material.dart';

import '../data/models.dart';
import '../data/repo.dart';
import '../theme.dart';
import '../ui.dart';
import 'booking_detail.dart';

/// Parents who created an account on the website.
class PeopleScreen extends StatefulWidget {
  const PeopleScreen({super.key, required this.role});
  final String role;
  @override
  State<PeopleScreen> createState() => _PeopleScreenState();
}

class _PeopleScreenState extends State<PeopleScreen> {
  late final stream = Repo.usersByRole(widget.role);
  String search = '';
  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(title: const Text('Registered parents')),
        body: Column(children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 4, 16, 8),
            child: TextField(
              decoration: const InputDecoration(prefixIcon: Icon(Icons.search), hintText: 'Search name, email or phone', isDense: true),
              onChanged: (v) => setState(() => search = v.trim().toLowerCase()),
            ),
          ),
          Expanded(
            child: Live<List<StaffUser>>(stream, builder: (c, list) {
              final shown = list.where((u) => '${u.name} ${u.email} ${u.phone}'.toLowerCase().contains(search)).toList();
              return ListView(padding: const EdgeInsets.fromLTRB(16, 0, 16, 40), children: [
                Text('${list.length} account${list.length == 1 ? '' : 's'}', style: const TextStyle(color: C.muted)),
                const SizedBox(height: 8),
                if (shown.isEmpty) const Empty('Nobody here yet.', icon: Icons.people_outline),
                for (final u in shown)
                  Card(
                    margin: const EdgeInsets.only(bottom: 8),
                    child: ListTile(
                      leading: CircleAvatar(backgroundColor: C.lavenderSoft, child: Text(u.name.isEmpty ? '?' : u.name[0])),
                      title: Text(u.name),
                      subtitle: Text([u.email, if (u.phone.isNotEmpty) u.phone, if (u.createdAt != null) 'joined ${ymd(u.createdAt!)}'].join(' · ')),
                      trailing: const Icon(Icons.chevron_right),
                      onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => PatientScreen(user: u))),
                    ),
                  ),
              ]);
            }),
          ),
        ]),
      );
}

class PatientScreen extends StatefulWidget {
  const PatientScreen({super.key, required this.user});
  final StaffUser user;
  @override
  State<PatientScreen> createState() => _PatientScreenState();
}

class _PatientScreenState extends State<PatientScreen> {
  late final stream = Repo.bookings.where('patientUid', isEqualTo: widget.user.id).orderBy('createdAt', descending: true).limit(100).snapshots()
      .map((q) => q.docs.map(Booking.of).toList());
  @override
  Widget build(BuildContext context) {
    final u = widget.user;
    return Scaffold(
      appBar: AppBar(title: Text(u.name)),
      body: Live<List<Booking>>(stream, builder: (c, list) {
        final paid = list.where((b) => b.paymentStatus == 'verified').fold<num>(0, (a, b) => a + b.fee);
        return BookingList(list, showDoctor: true, empty: 'No bookings from this account yet.', header: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Card(child: ListTile(title: Text(u.email), subtitle: Text(u.phone.isEmpty ? 'No phone saved' : u.phone))),
          const SizedBox(height: 10),
          Row(children: [
            Expanded(child: StatTile(label: 'Bookings', value: '${list.length}', icon: Icons.event_note_outlined)),
            const SizedBox(width: 10),
            Expanded(child: StatTile(label: 'Paid', value: money(paid), icon: Icons.account_balance_wallet_outlined, color: C.leafDeep)),
          ]),
          const SizedBox(height: 12),
        ]));
      }),
    );
  }
}

/// Doctor logins. (The clinic has one fixed admin account, admin@secondhome.com.)
class StaffScreen extends StatefulWidget {
  const StaffScreen({super.key});
  @override
  State<StaffScreen> createState() => _StaffScreenState();
}

class _StaffScreenState extends State<StaffScreen> {
  final doctors = Repo.usersByRole('doctor');

  Widget list(String title, Stream<List<StaffUser>> s, {required bool isDoctor}) => Live<List<StaffUser>>(s, builder: (c, users) => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Section(title),
        if (users.isEmpty) const Card(child: ListTile(title: Text('None yet'))),
        for (final u in users)
          Card(
            margin: const EdgeInsets.only(bottom: 8),
            child: SwitchListTile(
              value: u.active,
              title: Text(u.name, style: TextStyle(color: u.active ? C.ink : C.muted)),
              subtitle: Text(u.email),
              onChanged: u.id == Repo.uid
                  ? null // you cannot switch yourself off
                  : (on) async {
                      if (!on && !await confirm(context, 'Switch off ${u.name}?', 'They will no longer be able to use this app.', yes: 'Switch off', danger: true)) return;
                      if (mounted) await attempt(context, () => Repo.setActive(u.id, on, isDoctor: isDoctor));
                    },
            ),
          ),
      ]));

  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(title: const Text('Doctor accounts')),
        body: ListView(padding: const EdgeInsets.fromLTRB(16, 0, 16, 100), children: [
          const Card(child: ListTile(leading: Icon(Icons.verified_user_outlined), title: Text('Admin'), subtitle: Text('admin@secondhome.com · the only admin account'))),
          list('Doctors', doctors, isDoctor: true),
          const Padding(
            padding: EdgeInsets.only(top: 10),
            child: Text('Add doctors from the Doctors tab so they also get timings and a website profile. Switched-off accounts keep their history.', style: TextStyle(color: C.muted)),
          ),
        ]),
      );
}

/// Fee-concession requests from the website. Confidential: admins only.
class ConcessionsScreen extends StatefulWidget {
  const ConcessionsScreen({super.key});
  @override
  State<ConcessionsScreen> createState() => _ConcessionsScreenState();
}

class _ConcessionsScreenState extends State<ConcessionsScreen> {
  final stream = Repo.concessionsStream();
  static const reasons = {
    'reason1': 'Limited household income',
    'reason2': 'More than one child needs therapy',
    'reason3': 'Long-term therapy costs',
    'reason4': 'Other',
  };
  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(title: const Text('Concession requests')),
        body: Live<QuerySnapshot<Map<String, dynamic>>>(stream, builder: (c, q) => ListView(padding: const EdgeInsets.fromLTRB(16, 4, 16, 40), children: [
              if (q.docs.isEmpty) const Empty('No requests yet.', icon: Icons.volunteer_activism_outlined),
              for (final d in q.docs)
                Card(
                  margin: const EdgeInsets.only(bottom: 10),
                  child: ListTile(
                    title: Text('${d['childName']} · ${d['parentName']}', style: const TextStyle(fontWeight: FontWeight.w800)),
                    subtitle: Text('${serviceName('${d['service']}')}\n${reasons[d['reasonType']] ?? d['reasonType']}'),
                    isThreeLine: true,
                    trailing: Pill(
                      switch (d['status']) { 'approved' => 'Approved', 'declined' => 'Declined', _ => 'New' },
                      colors: switch (d['status']) { 'approved' => (C.leafDeep, C.leafSoft), 'declined' => (C.coralDeep, C.coralSoft), _ => (const Color(0xFF8A5A00), C.sunSoft) },
                    ),
                    onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => _ConcessionDetail(id: d.id))),
                  ),
                ),
            ])),
      );
}

class _ConcessionDetail extends StatefulWidget {
  const _ConcessionDetail({required this.id});
  final String id;
  @override
  State<_ConcessionDetail> createState() => _ConcessionDetailState();
}

class _ConcessionDetailState extends State<_ConcessionDetail> {
  late final stream = Repo.concessions.doc(widget.id).snapshots();

  Future<void> decide(String status, String note) => Repo.concessions.doc(widget.id).update({
        'status': status, 'reviewNote': note, 'updatedAt': FieldValue.serverTimestamp(), 'updatedBy': Repo.uid,
      });

  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(title: const Text('Concession request')),
        body: Live<DocumentSnapshot<Map<String, dynamic>>>(stream, builder: (c, d) {
          final x = d.data() ?? {};
          String v(String k) => '${x[k] ?? ''}';
          final created = (x['createdAt'] as Timestamp?)?.toDate();
          return ListView(padding: const EdgeInsets.all(16), children: [
            Card(
              child: Column(children: [
                for (final r in [
                  ('Child', '${v('childName')} (${v('childAge')})'),
                  ('Parent', v('parentName')),
                  ('Phone', v('phone')),
                  ('Service', serviceName(v('service'))),
                  ('Reason', _ConcessionsScreenState.reasons[v('reasonType')] ?? v('reasonType')),
                  if (v('reason').isNotEmpty) ('Details', v('reason')),
                  if (created != null) ('Sent', ymd(created)),
                ])
                  ListTile(dense: true, title: Text(r.$1, style: const TextStyle(color: C.muted)), subtitle: SelectableText(r.$2, style: const TextStyle(fontSize: 15, color: C.ink))),
              ]),
            ),
            const SizedBox(height: 10),
            Row(children: [
              Expanded(child: OutlinedButton.icon(onPressed: () => openUrl('tel:${v('phone')}'), icon: const Icon(Icons.call_outlined), label: const Text('Call'))),
              const SizedBox(width: 10),
              Expanded(child: OutlinedButton.icon(onPressed: () => openUrl('https://wa.me/${waNumber(v('phone'))}'), icon: const Icon(Icons.chat_outlined, color: C.wa), label: const Text('WhatsApp'))),
            ]),
            if (v('documentPath').isNotEmpty) ...[const Section('Attached document'), StoredFile(v('documentPath'))],
            if (v('reviewNote').isNotEmpty) ...[const Section('Note'), Text(v('reviewNote'))],
            const Section('Decision'),
            BusyButton(label: 'Approve', icon: Icons.check, color: C.leafDeep, onPressed: () async {
              final note = await askText(context, 'Approve – note (e.g. 50% off for 3 months)', initial: v('reviewNote'));
              if (note != null && context.mounted) await attempt(context, () => decide('approved', note), done: 'Approved. Let the family know by phone or WhatsApp.');
            }),
            const SizedBox(height: 10),
            BusyButton(label: 'Decline', icon: Icons.close, outlined: true, color: C.coralDeep, onPressed: () async {
              final note = await askText(context, 'Decline – note for staff', initial: v('reviewNote'));
              if (note != null && context.mounted) await attempt(context, () => decide('declined', note), done: 'Declined');
            }),
          ]);
        }),
      );
}
