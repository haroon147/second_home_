import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';

import '../data/models.dart';
import '../data/repo.dart';
import '../notify.dart';
import '../theme.dart';
import '../ui.dart';
import 'booking_detail.dart';
import 'login.dart';
import 'wallet.dart';

class DoctorHome extends StatefulWidget {
  const DoctorHome({super.key, required this.me});
  final StaffUser me;
  @override
  State<DoctorHome> createState() => _DoctorHomeState();
}

class _DoctorHomeState extends State<DoctorHome> {
  int tab = 0;
  late final watcher = BookingWatcher(doctorId: widget.me.id);
  late final upcoming = Repo.doctorUpcoming(widget.me.id);

  @override
  void initState() {
    super.initState();
    watchServiceNames();
  }

  @override
  void dispose() {
    watcher.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => StreamBuilder<List<Booking>>(
        stream: upcoming,
        builder: (c, s) {
          final all = s.data ?? const <Booking>[];
          final today = todayYmd();
          final todays = all.where((b) => b.date == today && b.status != 'cancelled' && b.status != 'rejected').toList();
          final pending = all.where((b) => b.status == 'pending').toList();
          final later = all.where((b) => b.date != today && (b.status == 'confirmed' || b.status == 'pending')).toList();
          final Widget body = tab == 3
              ? _Past(doctorId: widget.me.id)
              : s.hasError
                  ? ErrorText(s.error)
                  : !s.hasData
                      ? const Loading()
                      : switch (tab) {
                          0 => BookingList(todays, empty: 'No appointments today.', header: _TodayHeader(todays: todays, pending: pending.length, onPending: () => setState(() => tab = 1))),
                          1 => BookingList(pending, empty: 'Nothing waiting. New bookings appear here for you to confirm.'),
                          _ => BookingList(later, empty: 'No upcoming bookings.'),
                        };
          return Scaffold(
            appBar: AppBar(
              title: Text(const ['Today', 'Requests', 'Upcoming', 'Past'][tab]),
              actions: [
                InboxButton(watcher: watcher),
                IconButton(
                  tooltip: 'My wallet',
                  icon: const Icon(Icons.account_balance_wallet_outlined),
                  onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => WalletScreen(doctorId: widget.me.id))),
                ),
                IconButton(
                  tooltip: 'My timings and leave',
                  icon: const Icon(Icons.account_circle_outlined),
                  onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => DoctorProfile(me: widget.me))),
                ),
                const LogoutButton(),
              ],
            ),
            body: body,
            bottomNavigationBar: NavigationBar(
              selectedIndex: tab,
              onDestinationSelected: (i) => setState(() => tab = i),
              destinations: [
                const NavigationDestination(icon: Icon(Icons.today_outlined), selectedIcon: Icon(Icons.today), label: 'Today'),
                NavigationDestination(
                  icon: Badge(isLabelVisible: pending.isNotEmpty, label: Text('${pending.length}'), child: const Icon(Icons.notifications_none)),
                  selectedIcon: const Icon(Icons.notifications),
                  label: 'Requests',
                ),
                const NavigationDestination(icon: Icon(Icons.event_outlined), selectedIcon: Icon(Icons.event), label: 'Upcoming'),
                const NavigationDestination(icon: Icon(Icons.history), label: 'Past'),
              ],
            ),
          );
        },
      );
}

class _Past extends StatefulWidget {
  const _Past({required this.doctorId});
  final String doctorId;
  @override
  State<_Past> createState() => _PastState();
}

class _PastState extends State<_Past> {
  late final stream = Repo.doctorPast(widget.doctorId);
  @override
  Widget build(BuildContext context) => Live(stream, builder: (c, List<Booking> list) => BookingList(list, empty: 'No past bookings yet.'));
}
class _TodayHeader extends StatelessWidget {
  const _TodayHeader({required this.todays, required this.pending, required this.onPending});
  final List<Booking> todays;
  final int pending;
  final VoidCallback onPending;
  @override
  Widget build(BuildContext context) {
    final done = todays.where((b) => b.status == 'completed').length;
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(niceDate(todayYmd()), style: const TextStyle(color: C.muted, fontWeight: FontWeight.w700)),
        const SizedBox(height: 10),
        Row(children: [
          Expanded(child: StatTile(label: 'Today', value: '${todays.length}', icon: Icons.today)),
          const SizedBox(width: 10),
          Expanded(child: StatTile(label: 'Done', value: '$done', icon: Icons.task_alt, color: C.leafDeep)),
          const SizedBox(width: 10),
          Expanded(child: StatTile(label: 'To confirm', value: '$pending', icon: Icons.pending_actions, color: C.coralDeep, onTap: onPending)),
        ]),
      ]),
    );
  }
}

/// Bell in the app bar: bookings that arrived while the app was open.
class InboxButton extends StatelessWidget {
  const InboxButton({super.key, required this.watcher, this.canEdit = true});
  final BookingWatcher watcher;
  final bool canEdit;
  @override
  Widget build(BuildContext context) => ValueListenableBuilder<List<Booking>>(
        valueListenable: watcher.inbox,
        builder: (c, list, _) => IconButton(
          tooltip: 'New bookings',
          icon: Badge(isLabelVisible: list.isNotEmpty, label: Text('${list.length}'), child: const Icon(Icons.notifications_outlined)),
          onPressed: () => showModalBottomSheet(
            context: context,
            showDragHandle: true,
            isScrollControlled: true,
            builder: (c) => ValueListenableBuilder<List<Booking>>(
              valueListenable: watcher.inbox,
              builder: (c, list, _) => SafeArea(
                child: ConstrainedBox(
                  constraints: BoxConstraints(maxHeight: MediaQuery.sizeOf(c).height * .7),
                  child: ListView(shrinkWrap: true, padding: const EdgeInsets.fromLTRB(16, 0, 16, 16), children: [
                    Row(children: [
                      Expanded(child: Text('New bookings', style: Theme.of(c).textTheme.titleLarge)),
                      if (list.isNotEmpty) TextButton(onPressed: watcher.clear, child: const Text('Clear')),
                    ]),
                    if (list.isEmpty) const Empty('No new bookings since you opened the app.', icon: Icons.notifications_none),
                    for (final b in list) BookingTile(b, showDoctor: true, canEdit: canEdit, onOpen: () => watcher.seen(b.id)),
                  ]),
                ),
              ),
            ),
          ),
        ),
      );
}

/// A doctor's own page: timings (set by admin) and leave days (set by the doctor).
class DoctorProfile extends StatelessWidget {
  const DoctorProfile({super.key, required this.me});
  final StaffUser me;

  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(title: const Text('My profile')),
        body: Live<Doctor?>(
          Repo.doctorStream(me.id),
          builder: (c, d) => ListView(padding: const EdgeInsets.all(16), children: [
            Text(me.name, style: Theme.of(context).textTheme.headlineSmall),
            Text(me.email, style: const TextStyle(color: C.muted)),
            if (d == null)
              const Empty('Your public profile has not been created yet. Ask the admin.')
            else ...[
              if (d.title.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 4), child: Text(d.title)),
              const Section('My timings'),
              Card(
                child: Column(children: [
                  for (final day in weekdays)
                    ListTile(
                      dense: true,
                      title: Text(weekdayNames[day]!),
                      trailing: Text(d.schedule[day] == null ? 'Off' : '${niceTime(d.schedule[day]!.start)} – ${niceTime(d.schedule[day]!.end)}',
                          style: TextStyle(fontWeight: FontWeight.w700, color: d.schedule[day] == null ? C.muted : C.ink)),
                    ),
                  ListTile(dense: true, title: const Text('Each appointment'), trailing: Text('${d.slotMinutes} min')),
                ]),
              ),
              const Padding(padding: EdgeInsets.all(6), child: Text('Timings are set by the clinic admin.', style: TextStyle(color: C.muted, fontSize: 13))),
              OffDatesEditor(doctor: d),
              const SizedBox(height: 8),
              PayAccountEditor(key: ValueKey('pay-${d.id}'), doctor: d, self: true),
            ],
            const SizedBox(height: 24),
            OutlinedButton.icon(
              onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const ChangePasswordScreen())),
              icon: const Icon(Icons.key_outlined),
              label: const Text('Change my password'),
            ),
            const SizedBox(height: 10),
            OutlinedButton.icon(
              onPressed: () async {
                Navigator.popUntil(context, (r) => r.isFirst);
                await FirebaseAuth.instance.signOut();
              },
              icon: const Icon(Icons.logout),
              label: const Text('Sign out'),
            ),
          ]),
        ),
      );
}

/// Days off: parents cannot book these dates.
class OffDatesEditor extends StatelessWidget {
  const OffDatesEditor({super.key, required this.doctor});
  final Doctor doctor;
  @override
  Widget build(BuildContext context) => DatesEditor(
        title: 'Leave days',
        pickHelp: 'Days you will be away',
        empty: 'No leave planned.',
        note: 'Bookings already made on a leave day are not cancelled automatically – check Upcoming.',
        dates: doctor.offDates,
        onSave: (list, added) => attempt(context, () => Repo.setOffDates(doctor.id, list), done: added ? 'Leave saved. Parents cannot book those days.' : null),
      );
}

/// Upcoming dates as removable chips, with a date-range picker to add more. Saved straight away.
class DatesEditor extends StatelessWidget {
  const DatesEditor({super.key, required this.title, required this.pickHelp, required this.empty, required this.dates, required this.onSave, this.note});
  final String title, pickHelp, empty;
  final String? note;
  final List<String> dates;
  final Future<void> Function(List<String> list, bool added) onSave;
  @override
  Widget build(BuildContext context) {
    final upcoming = dates.where((d) => d.compareTo(todayYmd()) >= 0).toList()..sort();
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      Section(title, trailing: TextButton.icon(
        icon: const Icon(Icons.add),
        label: const Text('Add'),
        onPressed: () async {
          final now = DateTime.now();
          final range = await showDateRangePicker(context: context, firstDate: now, lastDate: now.add(const Duration(days: 365)), helpText: pickHelp);
          if (range == null || !context.mounted) return;
          final days = [for (var d = range.start; !d.isAfter(range.end); d = d.add(const Duration(days: 1))) ymd(d)];
          await onSave([...upcoming, ...days], true);
        },
      )),
      if (upcoming.isEmpty)
        Card(child: ListTile(title: Text(empty)))
      else
        Wrap(spacing: 8, runSpacing: 8, children: [
          for (final d in upcoming) InputChip(label: Text(niceDate(d)), onDeleted: () => onSave(upcoming.where((x) => x != d).toList(), false)),
        ]),
      if (note != null) Padding(padding: const EdgeInsets.all(6), child: Text(note!, style: const TextStyle(color: C.muted, fontSize: 13))),
    ]);
  }
}

/// The doctor's own account for "online transfer to the doctor" – shown to parents who choose it.
class PayAccountEditor extends StatefulWidget {
  const PayAccountEditor({super.key, required this.doctor, this.self = false});
  final Doctor doctor;
  final bool self;
  @override
  State<PayAccountEditor> createState() => _PayAccountEditorState();
}

class _PayAccountEditorState extends State<PayAccountEditor> {
  late final c = {for (final e in widget.doctor.payAccount.entries) e.key: TextEditingController(text: e.value)};

  @override
  void dispose() {
    for (final x in c.values) {
      x.dispose();
    }
    super.dispose();
  }

  Future<void> save() async {
    final a = {for (final e in c.entries) e.key: e.value.text.trim()};
    if (a['accountNumber']!.isNotEmpty && (a['bankName']!.isEmpty || a['accountTitle']!.isEmpty)) {
      return toast(context, 'Fill in the bank or wallet name and the account title too.', error: true);
    }
    await attempt(context, () => Repo.setPayAccount(widget.doctor.id, a),
        done: a['accountNumber']!.isEmpty ? 'Saved – transfers to this account are off' : 'Saved – parents can now pay this account');
  }

  Widget field(String key, String label, int max) => Padding(
        padding: const EdgeInsets.only(bottom: 10),
        child: TextField(controller: c[key], maxLength: max, decoration: InputDecoration(labelText: label, counterText: '')),
      );

  @override
  Widget build(BuildContext context) => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Section(widget.self ? 'My account for online transfers' : 'Account for online transfers'),
        Padding(
          padding: const EdgeInsets.fromLTRB(4, 0, 4, 10),
          child: Text(
            'Parents who choose “Online transfer to the doctor” send the fee here and upload a screenshot, which '
            '${widget.self ? 'you' : 'the doctor'} and the admin check. Leave the account number empty to turn this off.',
            style: const TextStyle(color: C.muted, fontSize: 13),
          ),
        ),
        field('bankName', 'Bank or wallet, e.g. Meezan Bank, JazzCash', 80),
        field('accountTitle', 'Account title', 100),
        field('accountNumber', 'Account number', 40),
        field('iban', 'IBAN (optional)', 40),
        BusyButton(label: 'Save account', icon: Icons.save_outlined, onPressed: save),
      ]);
}
