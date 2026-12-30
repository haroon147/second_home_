import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';

import '../data/models.dart';
import '../data/repo.dart';
import '../notify.dart';
import '../theme.dart';
import '../ui.dart';
import 'admin_content.dart';
import 'admin_doctors.dart';
import 'admin_people.dart';
import 'admin_settings.dart';
import 'booking_detail.dart';
import 'login.dart';
import 'wallet.dart';
import 'doctor_home.dart';

class AdminHome extends StatefulWidget {
  const AdminHome({super.key, required this.me});
  final StaffUser me;
  @override
  State<AdminHome> createState() => _AdminHomeState();
}

class _AdminHomeState extends State<AdminHome> {
  int tab = 0;
  final watcher = BookingWatcher();

  @override
  void initState() {
    super.initState();
    watchServiceNames();
    // First sign-in on a new project: copy the website content into Firestore so it can be edited.
    Repo.clinicRef.get().then((d) async {
      if (d.exists) return;
      final added = await Repo.importContent();
      if (mounted) toast(context, 'Welcome! Website content copied into the database ($added items). Set your fees under Manage.');
    }).catchError((Object e) {
      if (mounted) toast(context, friendlyError(e), error: true);
    });
  }

  @override
  void dispose() {
    watcher.dispose();
    super.dispose();
  }

  void go(int i) => setState(() => tab = i);

  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(
          title: Text(const ['Dashboard', 'Bookings', 'Doctors', 'Manage'][tab]),
          actions: [InboxButton(watcher: watcher), const LogoutButton()],
        ),
        body: IndexedStack(index: tab, children: [
          Dashboard(onBookings: () => go(1), onDoctors: () => go(2)),
          const AdminBookings(),
          const DoctorsAdmin(),
          ManageMenu(me: widget.me),
        ]),
        bottomNavigationBar: NavigationBar(
          selectedIndex: tab,
          onDestinationSelected: go,
          destinations: const [
            NavigationDestination(icon: Icon(Icons.dashboard_outlined), selectedIcon: Icon(Icons.dashboard), label: 'Dashboard'),
            NavigationDestination(icon: Icon(Icons.event_note_outlined), selectedIcon: Icon(Icons.event_note), label: 'Bookings'),
            NavigationDestination(icon: Icon(Icons.medical_services_outlined), selectedIcon: Icon(Icons.medical_services), label: 'Doctors'),
            NavigationDestination(icon: Icon(Icons.tune), label: 'Manage'),
          ],
        ),
      );
}

class Dashboard extends StatefulWidget {
  const Dashboard({super.key, required this.onBookings, required this.onDoctors});
  final VoidCallback onBookings;
  final VoidCallback onDoctors;
  @override
  State<Dashboard> createState() => _DashboardState();
}

class _DashboardState extends State<Dashboard> {
  late Future<Stats> stats = Repo.stats();
  final doctors = Repo.doctorsStream();

  Future<void> refresh() async {
    setState(() => stats = Repo.stats());
    await stats.catchError((_) => Stats(patients: 0, bookings: 0, today: 0, pending: 0, revenue: 0, paidBookings: 0, monthRevenue: 0, proofsToCheck: 0, newConcessions: 0));
  }

  @override
  Widget build(BuildContext context) => RefreshIndicator(
        onRefresh: refresh,
        child: ListView(padding: const EdgeInsets.fromLTRB(16, 4, 16, 40), children: [
          Section('Revenue', trailing: TextButton(
            onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const WalletScreen())),
            child: const Text('Payments and by doctor'),
          )),
          const LiveEarnings(),
          const Section('Bookings and people'),
          FutureBuilder<Stats>(
            future: stats,
            builder: (c, s) {
              if (s.hasError) return ErrorText(s.error);
              if (!s.hasData) return const Loading();
              final x = s.data!;
              Widget tile(String label, String value, IconData icon, Color color, [VoidCallback? onTap]) =>
                  StatTile(label: label, value: value, icon: icon, color: color, onTap: onTap);
              return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                Text('Pull down to refresh · ${niceDate(todayYmd())}', style: const TextStyle(color: C.muted, fontSize: 13)),
                const SizedBox(height: 10),
                GridView.count(
                  crossAxisCount: 2,
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  mainAxisSpacing: 10,
                  crossAxisSpacing: 10,
                  childAspectRatio: 1.55,
                  children: [
                    tile('Registered parents', '${x.patients}', Icons.people_outline, C.lavender,
                        () => Navigator.push(context, MaterialPageRoute(builder: (_) => const PeopleScreen(role: 'patient')))),
                    tile('Total bookings', '${x.bookings}', Icons.event_note_outlined, C.tealDeep, widget.onBookings),
                    tile('Today', '${x.today}', Icons.today_outlined, C.tealDeep, widget.onBookings),
                    tile('Waiting to confirm', '${x.pending}', Icons.pending_actions, C.coralDeep, widget.onBookings),
                    tile('Payment proofs to check', '${x.proofsToCheck}', Icons.receipt_long_outlined, C.lavender, widget.onBookings),
                    tile('Concession requests', '${x.newConcessions}', Icons.volunteer_activism_outlined, C.coralDeep,
                        () => Navigator.push(context, MaterialPageRoute(builder: (_) => const ConcessionsScreen()))),
                  ],
                ),

              ]);
            },
          ),
          Section('By doctor', trailing: TextButton(onPressed: widget.onDoctors, child: const Text('Manage'))),
          Live<List<Doctor>>(
            doctors,
            builder: (c, docs) => docs.isEmpty
                ? const Card(child: ListTile(title: Text('No doctors yet. Add them in the Doctors tab.')))
                : Card(
                    child: Column(children: [
                      for (final d in docs) _DoctorRow(d, key: ValueKey('${d.id}-${stats.hashCode}')),
                    ]),
                  ),
          ),
        ]),
      );
}

class _DoctorRow extends StatelessWidget {
  const _DoctorRow(this.d, {super.key});
  final Doctor d;
  @override
  Widget build(BuildContext context) => FutureBuilder<(int, double)>(
        future: Repo.doctorTotals(d.id),
        builder: (c, s) => ListTile(
          leading: CircleAvatar(backgroundColor: d.active ? C.tealSoft : C.line, child: Text(d.name.isEmpty ? '?' : d.name[0])),
          title: Text(d.name),
          subtitle: Text(d.active ? (s.hasData ? '${s.data!.$1} bookings' : '…') : 'Switched off'),
          trailing: Text(s.hasData ? money(s.data!.$2) : '', style: const TextStyle(fontWeight: FontWeight.w800)),
        ),
      );
}

class AdminBookings extends StatefulWidget {
  const AdminBookings({super.key});
  @override
  State<AdminBookings> createState() => _AdminBookingsState();
}

class _AdminBookingsState extends State<AdminBookings> {
  static const filters = {
    'today': 'Today', 'upcoming': 'Upcoming', 'pending': 'To confirm', 'confirmed': 'Confirmed', 'completed': 'Completed',
    'no_show': 'No-show', 'cancelled': 'Cancelled', 'rejected': 'Rejected', 'all': 'Latest',
  };
  String filter = 'today';
  late Stream<List<Booking>> stream = Repo.adminBookings(filter);
  String search = '';

  @override
  Widget build(BuildContext context) => Column(children: [
        SizedBox(
          height: 52,
          child: ListView(scrollDirection: Axis.horizontal, padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6), children: [
            for (final e in filters.entries)
              Padding(
                padding: const EdgeInsets.only(right: 6),
                child: ChoiceChip(
                  label: Text(e.value),
                  selected: filter == e.key,
                  onSelected: (_) => setState(() {
                    filter = e.key;
                    stream = Repo.adminBookings(filter);
                  }),
                ),
              ),
          ]),
        ),
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 4, 16, 4),
          child: TextField(
            decoration: const InputDecoration(prefixIcon: Icon(Icons.search), hintText: 'Search child, parent, phone or reference', isDense: true),
            onChanged: (v) => setState(() => search = v.trim().toLowerCase()),
          ),
        ),
        Expanded(
          child: Live<List<Booking>>(stream, builder: (c, list) {
            final shown = search.isEmpty
                ? list
                : list.where((b) => '${b.childName} ${b.parentName} ${b.phone} ${normalPhone(b.phone)} ${b.reference} ${b.doctorName}'.toLowerCase().contains(search)).toList();
            return BookingList(shown, showDoctor: true, empty: 'No bookings here.');
          }),
        ),
      ]);
}

class ManageMenu extends StatelessWidget {
  const ManageMenu({super.key, required this.me});
  final StaffUser me;
  @override
  Widget build(BuildContext context) {
    void open(Widget w) => Navigator.push(context, MaterialPageRoute(builder: (_) => w));
    Widget item(IconData i, String title, String sub, Widget w) => Card(
          margin: const EdgeInsets.only(bottom: 10),
          child: ListTile(leading: Icon(i, color: C.tealDeep), title: Text(title, style: const TextStyle(fontWeight: FontWeight.w800)), subtitle: Text(sub), trailing: const Icon(Icons.chevron_right), onTap: () => open(w)),
        );
    return ListView(padding: const EdgeInsets.fromLTRB(16, 4, 16, 40), children: [
      item(Icons.sell_outlined, 'Services and fees', 'Change prices, switch services on or off', const ServicesScreen()),
      item(Icons.article_outlined, 'Website content', 'Articles, questions (FAQs) and fee packages', const ContentScreen()),
      item(Icons.storefront_outlined, 'Clinic and payments', 'Bank details, payment options, phone, address, hours', const ClinicSettingsScreen()),
      item(Icons.people_outline, 'Registered parents', 'Accounts created on the website', const PeopleScreen(role: 'patient')),
      item(Icons.badge_outlined, 'Doctor accounts', 'Switch doctor logins on or off', const StaffScreen()),
      item(Icons.volunteer_activism_outlined, 'Concession requests', 'Fee help requests (confidential)', const ConcessionsScreen()),
      OutlinedButton.icon(
        icon: const Icon(Icons.download_outlined),
        label: const Text('Fill in missing website content'),
        onPressed: () async {
          if (!await confirm(context, 'Fill in missing content?', 'Copies any service, article, question or package that is missing from the database, using the text built into the app. Nothing you have edited is changed.', yes: 'Fill in')) return;
          if (!context.mounted) return;
          var added = 0;
          await attempt(context, () async => added = await Repo.importContent());
          if (context.mounted) toast(context, added == 0 ? 'Nothing was missing.' : 'Added $added item${added == 1 ? '' : 's'}.');
        },
      ),
      const SizedBox(height: 18),
      Card(child: ListTile(leading: const Icon(Icons.verified_user_outlined), title: Text(me.name), subtitle: Text('${me.email} · Admin'))),
      const SizedBox(height: 10),
      OutlinedButton.icon(
        onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const ChangePasswordScreen())),
        icon: const Icon(Icons.key_outlined),
        label: const Text('Change my password'),
      ),
      const SizedBox(height: 10),
      FilledButton.icon(
        style: FilledButton.styleFrom(backgroundColor: C.coralDeep),
        onPressed: () async {
          if (await confirm(context, 'Log out?', 'You will need your email and password to sign in again.', yes: 'Log out')) await FirebaseAuth.instance.signOut();
        },
        icon: const Icon(Icons.logout),
        label: const Text('Log out'),
      ),
    ]);
  }
}
