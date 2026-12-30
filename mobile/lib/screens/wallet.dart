import 'package:flutter/material.dart';

import '../data/models.dart';
import '../data/repo.dart';
import '../theme.dart';
import '../ui.dart';
import 'booking_detail.dart';

const _tones = {
  'today': [C.teal, C.tealDeep],
  'week': [C.lavender, Color(0xFF6B3A94)],
  'month': [C.leafDeep, Color(0xFF356B40)],
  'total': [C.ink, Color(0xFF141D3D)],
};

/// Four coloured totals: today, this week, this month, all time. [onPick] makes them tappable.
class EarningsGrid extends StatelessWidget {
  const EarningsGrid(this.list, {super.key, this.picked, this.onPick});
  final List<Earning> list;
  final String? picked;
  final ValueChanged<String>? onPick;

  @override
  Widget build(BuildContext context) => GridView.count(
        crossAxisCount: 2,
        shrinkWrap: true,
        physics: const NeverScrollableScrollPhysics(),
        mainAxisSpacing: 10,
        crossAxisSpacing: 10,
        childAspectRatio: 1.45,
        children: [
          for (final e in list)
            Material(
              borderRadius: BorderRadius.circular(22),
              clipBehavior: Clip.antiAlias,
              child: Ink(
                decoration: BoxDecoration(
                  gradient: LinearGradient(colors: _tones[e.period.key]!, begin: Alignment.topLeft, end: Alignment.bottomRight),
                  border: picked == e.period.key ? Border.all(color: C.sun, width: 4) : null,
                  borderRadius: BorderRadius.circular(22),
                ),
                child: InkWell(
                  onTap: onPick == null ? null : () => onPick!(e.period.key),
                  child: Padding(
                    padding: const EdgeInsets.all(14),
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisAlignment: MainAxisAlignment.center, children: [
                      Text(e.period.label, style: const TextStyle(color: Colors.white70, fontWeight: FontWeight.w700, fontSize: 13)),
                      FittedBox(child: Text(money(e.sum), style: const TextStyle(color: Colors.white, fontSize: 24, fontWeight: FontWeight.w800))),
                      Text('${e.count} payment${e.count == 1 ? '' : 's'}', style: const TextStyle(color: Colors.white70, fontSize: 12.5)),
                    ]),
                  ),
                ),
              ),
            ),
        ],
      );
}

/// Live totals for the admin dashboard (everyone).
class LiveEarnings extends StatefulWidget {
  const LiveEarnings({super.key, this.doctorId});
  final String? doctorId;
  @override
  State<LiveEarnings> createState() => _LiveEarningsState();
}

class _LiveEarningsState extends State<LiveEarnings> {
  late final stream = Repo.paidStream(doctorId: widget.doctorId);
  @override
  Widget build(BuildContext context) => Live<List<Booking>>(stream, builder: (c, paid) => EarningsGrid(earnings(paid)));
}

/// Doctor: "My wallet" (own payments). Admin (doctorId null): "Revenue" with a split by doctor.
class WalletScreen extends StatefulWidget {
  const WalletScreen({super.key, this.doctorId});
  final String? doctorId;
  @override
  State<WalletScreen> createState() => _WalletScreenState();
}

class _WalletScreenState extends State<WalletScreen> {
  late final stream = Repo.paidStream(doctorId: widget.doctorId);
  String picked = 'month';
  bool get isAdmin => widget.doctorId == null;

  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(title: Text(isAdmin ? 'Revenue' : 'My wallet')),
        body: Live<List<Booking>>(stream, builder: (c, paid) {
          final all = earnings(paid);
          final e = all.firstWhere((x) => x.period.key == picked);
          final list = paid.where((b) => e.period.has(b.date)).toList();
          num clinic = 0, bank = 0;
          final byDoctor = <String, (num, int)>{};
          for (final b in list) {
            if (b.paymentMethod == 'bank') {
              bank += b.fee;
            } else {
              clinic += b.fee;
            }
            final cur = byDoctor[b.doctorName] ?? (0, 0);
            byDoctor[b.doctorName] = (cur.$1 + b.fee, cur.$2 + 1);
          }
          final doctors = byDoctor.entries.toList()..sort((a, b) => b.value.$1.compareTo(a.value.$1));
          return ListView(padding: const EdgeInsets.fromLTRB(16, 8, 16, 40), children: [
            EarningsGrid(all, picked: picked, onPick: (k) => setState(() => picked = k)),
            const Padding(
              padding: EdgeInsets.only(top: 8),
              child: Text('Tap a total to see its payments. Fees count once marked as paid, on the appointment date.', style: TextStyle(color: C.muted, fontSize: 13)),
            ),
            Section('${e.period.label} – how it was paid'),
            Card(
              child: Column(children: [
                ListTile(leading: const Icon(Icons.storefront_outlined), title: const Text('At the clinic'), trailing: Text(money(clinic), style: const TextStyle(fontWeight: FontWeight.w800))),
                ListTile(leading: const Icon(Icons.account_balance_outlined), title: const Text('Bank transfer'), trailing: Text(money(bank), style: const TextStyle(fontWeight: FontWeight.w800))),
              ]),
            ),
            if (isAdmin) ...[
              Section('${e.period.label} – by doctor'),
              if (doctors.isEmpty)
                const Empty('Nothing paid in this period.')
              else
                Card(
                  child: Column(children: [
                    for (final d in doctors)
                      ListTile(
                        title: Text(d.key, style: const TextStyle(fontWeight: FontWeight.w700)),
                        subtitle: Text('${d.value.$2} payment${d.value.$2 == 1 ? '' : 's'}'),
                        trailing: Text(money(d.value.$1), style: const TextStyle(fontWeight: FontWeight.w800, color: C.leafDeep)),
                      ),
                  ]),
                ),
            ],
            Section('${e.period.label} – payments (${list.length})'),
            if (list.isEmpty)
              const Empty('No payments in this period yet.')
            else
              Card(
                child: Column(children: [
                  for (final b in list)
                    ListTile(
                      title: Text(b.childName, style: const TextStyle(fontWeight: FontWeight.w700)),
                      subtitle: Text('${niceDate(b.date)} · ${niceTime(b.time)}${isAdmin ? ' · ${b.doctorName}' : ''} · ${b.paymentMethod == 'bank' ? 'bank transfer' : 'at clinic'}'),
                      trailing: Text(money(b.fee), style: const TextStyle(fontWeight: FontWeight.w800, color: C.leafDeep)),
                      onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => BookingDetail(id: b.id))),
                    ),
                ]),
              ),
          ]);
        }),
      );
}
