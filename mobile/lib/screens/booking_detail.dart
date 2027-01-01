import 'dart:io';
import 'dart:typed_data';

import 'package:flutter/material.dart';
import 'package:open_filex/open_filex.dart';
import 'package:path_provider/path_provider.dart';

import '../data/models.dart';
import '../data/repo.dart';
import '../theme.dart';
import '../ui.dart';

/// Service names by slug, loaded once and shared.
final serviceNames = ValueNotifier<Map<String, String>>({});
void watchServiceNames() {
  Repo.servicesStream().listen((list) => serviceNames.value = {for (final s in list) s.id: s.name}, onError: (_) {});
}

String serviceName(String slug) => serviceNames.value[slug] ?? slug.replaceAll('-', ' ');

class BookingTile extends StatelessWidget {
  const BookingTile(this.b, {super.key, this.showDoctor = false, this.canEdit = true, this.onOpen});
  final Booking b;
  final bool showDoctor;
  final bool canEdit;
  final VoidCallback? onOpen;

  @override
  Widget build(BuildContext context) => Card(
        margin: const EdgeInsets.only(bottom: 10),
        child: InkWell(
          borderRadius: BorderRadius.circular(22),
          onTap: () {
            onOpen?.call();
            Navigator.push(context, MaterialPageRoute(builder: (_) => BookingDetail(id: b.id, canEdit: canEdit)));
          },
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Container(
                width: 64,
                padding: const EdgeInsets.symmetric(vertical: 8),
                decoration: BoxDecoration(color: C.tealSoft, borderRadius: BorderRadius.circular(14)),
                child: Column(children: [
                  Text(niceTime(b.time).split(' ').first, style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 16, color: C.tealDeep)),
                  Text(niceTime(b.time).split(' ').last, style: const TextStyle(fontSize: 11, color: C.tealDeep, fontWeight: FontWeight.w700)),
                ]),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(b.childName, style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 16)),
                  const SizedBox(height: 2),
                  Text('${niceDate(b.date)} · ${serviceName(b.service)}', style: const TextStyle(color: C.muted, fontSize: 13)),
                  if (showDoctor) Text(b.doctorName, style: const TextStyle(color: C.muted, fontSize: 13)),
                  const SizedBox(height: 8),
                  Wrap(spacing: 6, runSpacing: 6, children: [
                    StatusPill(b.status),
                    PaymentPill(b.paymentStatus),
                    if (b.mode == 'online') const Pill('Online', colors: (C.lavender, C.lavenderSoft), icon: Icons.videocam_outlined),
                  ]),
                ]),
              ),
              Text(money(b.fee), style: const TextStyle(fontWeight: FontWeight.w800)),
            ]),
          ),
        ),
      );
}

class BookingList extends StatelessWidget {
  const BookingList(this.list, {super.key, required this.empty, this.showDoctor = false, this.canEdit = true, this.header});
  final List<Booking> list;
  final String empty;
  final bool showDoctor;
  final bool canEdit;
  final Widget? header;
  @override
  Widget build(BuildContext context) => ListView(
        padding: const EdgeInsets.fromLTRB(16, 8, 16, 100),
        children: [
          ?header,
          if (list.isEmpty) Empty(empty),
          for (final b in list) BookingTile(b, showDoctor: showDoctor, canEdit: canEdit),
        ],
      );
}

class BookingDetail extends StatelessWidget {
  const BookingDetail({super.key, required this.id, this.canEdit = true});
  final String id;
  final bool canEdit;

  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(title: const Text('Booking')),
        body: Live<Booking>(
          Repo.bookingStream(id),
          builder: (c, b) => b.data.isEmpty ? const Empty('This booking was deleted.') : _Body(b, canEdit: canEdit),
        ),
      );
}

class _Body extends StatelessWidget {
  const _Body(this.b, {required this.canEdit});
  final Booking b;
  final bool canEdit;

  Future<void> _set(BuildContext context, {String? status, String? payment, String? done, String? ask}) async {
    if (ask != null && !await confirm(context, ask, 'The parent will see the new status if they have an account.')) return;
    if (!context.mounted) return;
    await attempt(context, () => Repo.updateBooking(b, status: status, paymentStatus: payment), done: done);
  }

  /// A payment screenshot waiting to be checked (accepted or rejected from the proof card).
  bool get checking => hasProof(b.paymentMethod) && b.paymentStatus == 'submitted' && b.status != 'cancelled' && b.status != 'rejected';

  Future<void> _verify(BuildContext context) => b.status == 'pending'
      ? _set(context, status: 'confirmed', payment: 'verified', done: 'Payment verified and booking confirmed')
      : _set(context, payment: 'verified', done: 'Payment verified');

  Future<void> _reject(BuildContext context) => b.status == 'pending'
      ? _set(context, status: 'rejected', payment: 'rejected', ask: 'Reject this payment proof? The booking is declined and the time is freed.', done: 'Booking rejected and time freed')
      : _set(context, payment: 'rejected', ask: 'Reject this payment proof?', done: 'Proof rejected');

  Widget _proofCheck(BuildContext context) => Container(
        margin: const EdgeInsets.only(bottom: 4),
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(color: C.sunSoft, borderRadius: BorderRadius.circular(22), border: Border.all(color: C.sun, width: 2)),
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Row(children: [
            const Expanded(child: Text('🧾 Check the payment proof', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800, color: C.ink))),
            Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
              const Text('Look for', style: TextStyle(color: C.muted, fontSize: 12, fontWeight: FontWeight.w700)),
              Text(money(b.fee), style: const TextStyle(color: C.leafDeep, fontSize: 18, fontWeight: FontWeight.w800)),
              Text('Ref ${b.reference}', style: const TextStyle(color: C.muted, fontSize: 12)),
            ]),
          ]),
          const SizedBox(height: 6),
          Text(
              b.paymentMethod == 'doctor'
                  ? 'The parent says they paid straight into ${b.doctorName}’s own account. Check the money arrived there before accepting it. Tap the picture to zoom.'
                  : 'The parent says they paid into the clinic’s account. Check the amount and details before accepting it. Tap the picture to zoom.',
              style: TextStyle(color: C.muted, fontSize: 13)),
          const SizedBox(height: 10),
          StoredFile(b.paymentProofPath),
          const SizedBox(height: 6),
          if (canEdit) ...[
            BusyButton(
              label: b.status == 'pending' ? 'Payment received – confirm booking' : 'Payment received',
              icon: Icons.verified_outlined,
              color: C.leafDeep,
              onPressed: () => _verify(context),
            ),
            const SizedBox(height: 8),
            BusyButton(label: 'Proof is wrong – reject', icon: Icons.block, outlined: true, color: C.coralDeep, onPressed: () => _reject(context)),
          ] else
            const Text('Only the admin or this booking’s doctor can accept or reject it.', style: TextStyle(color: C.muted, fontSize: 13)),
        ]),
      );

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final online = hasProof(b.paymentMethod);
    return ListView(padding: const EdgeInsets.fromLTRB(16, 4, 16, 40), children: [
      Text(b.childName, style: t.headlineSmall),
      const SizedBox(height: 6),
      Wrap(spacing: 6, runSpacing: 6, children: [StatusPill(b.status), PaymentPill(b.paymentStatus)]),
      const SizedBox(height: 14),
      if (checking) ...[_proofCheck(context), const SizedBox(height: 10)],
      _Info(rows: [
        ('When', '${niceDate(b.date)} at ${niceTime(b.time)}'),
        ('Service', serviceName(b.service)),
        ('Doctor', b.doctorName),
        ('Where', b.mode == 'online' ? 'Online video session' : 'At the clinic'),
        ('Fee', money(b.fee)),
        ('Payment', payLabel(b.paymentMethod)),
        ('Reference', b.reference),
        if (b.createdAt != null) ('Booked', '${ymd(b.createdAt!)} ${two(b.createdAt!.hour)}:${two(b.createdAt!.minute)} (${b.data['source'] ?? 'web'})'),
      ]),
      const Section('Family'),
      _Info(rows: [
        ('Child', b.childName),
        ('Age', b.childAge),
        ('Parent', b.parentName),
        ('Phone', b.phone),
        ('Account', b.patientUid == null ? 'Booked as a guest' : 'Has a website account'),
        if (b.notes.isNotEmpty) ('Notes', b.notes),
      ]),
      const SizedBox(height: 10),
      Row(children: [
        Expanded(child: OutlinedButton.icon(onPressed: () => openUrl('tel:${b.phone}'), icon: const Icon(Icons.call_outlined), label: const Text('Call'))),
        const SizedBox(width: 10),
        Expanded(
          child: OutlinedButton.icon(
            onPressed: () => openUrl('https://wa.me/${waNumber(b.phone)}?text=${Uri.encodeComponent('Assalam o Alaikum, this is Second Home about ${b.childName}\'s appointment on ${niceDate(b.date)} at ${niceTime(b.time)} (ref ${b.reference}).')}'),
            icon: const Icon(Icons.chat_outlined, color: C.wa),
            label: const Text('WhatsApp'),
          ),
        ),
      ]),
      _History(b),
      if (online && !checking) ...[const Section('Payment proof'), StoredFile(b.paymentProofPath)],
      const Section('Staff note'),
      Card(
        child: ListTile(
          title: Text(b.staffNote.isEmpty ? 'No note yet' : b.staffNote, style: TextStyle(color: b.staffNote.isEmpty ? C.muted : C.ink)),
          trailing: canEdit ? const Icon(Icons.edit_outlined) : null,
          onTap: !canEdit
              ? null
              : () async {
                  final v = await askText(context, 'Staff note', initial: b.staffNote, hint: 'Only staff can see this', lines: 6);
                  if (v != null && context.mounted) await attempt(context, () => Repo.updateBooking(b, staffNote: v), done: 'Note saved');
                },
        ),
      ),
      if (canEdit && (!checking || b.status != 'pending')) ...[const Section('Actions'), ..._actions(context)],
    ]);
  }

  List<Widget> _actions(BuildContext context) {
    final out = <Widget>[];
    void add(String label, IconData icon, Future<void> Function() f, {bool outlined = false, Color? color}) =>
        out.add(Padding(padding: const EdgeInsets.only(bottom: 10), child: BusyButton(label: label, icon: icon, onPressed: f, outlined: outlined, color: color)));
    final online = hasProof(b.paymentMethod);
    final paid = b.paymentStatus == 'verified';

    switch (b.status) {
      case 'pending':
        if (!checking) {
          add('Confirm booking', Icons.check_circle_outline, () => _set(context, status: 'confirmed', done: 'Booking confirmed'), color: C.tealDeep);
          add('Decline booking', Icons.block, () => _set(context, status: 'rejected', ask: 'Decline this booking?', done: 'Booking declined and time freed'), outlined: true, color: C.coralDeep);
        }
      case 'confirmed':
        if (!paid && !checking) add('Fee received at clinic', Icons.payments_outlined, () => _set(context, payment: 'verified', done: 'Marked as paid'), color: C.leafDeep);
        add('Session done', Icons.task_alt, () => _set(context, status: 'completed', done: 'Marked as completed'), color: C.tealDeep);
        add('Did not come (no-show)', Icons.person_off_outlined, () => _set(context, status: 'no_show', ask: 'Mark as no-show?', done: 'Marked as no-show'), outlined: true);
        add('Cancel booking', Icons.event_busy_outlined, () => _set(context, status: 'cancelled', ask: 'Cancel this booking?', done: 'Cancelled and time freed'), outlined: true, color: C.coralDeep);
      case 'completed' || 'no_show':
        if (!paid && !checking) add('Fee received', Icons.payments_outlined, () => _set(context, payment: 'verified', done: 'Marked as paid'), color: C.leafDeep);
        if (b.status == 'no_show') add('They came after all – completed', Icons.task_alt, () => _set(context, status: 'completed', done: 'Marked as completed'), outlined: true);
      default:
        out.add(const Text('This booking is closed.', style: TextStyle(color: C.muted)));
    }
    if (paid && b.status != 'cancelled' && b.status != 'rejected') {
      out.add(TextButton(onPressed: () => _set(context, payment: online ? 'submitted' : 'unpaid', ask: 'Undo “paid”?', done: 'Payment set back'), child: const Text('Undo “paid”')));
    }
    return out;
  }
}

class _Info extends StatelessWidget {
  const _Info({required this.rows});
  final List<(String, String)> rows;
  @override
  Widget build(BuildContext context) => Card(
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
          child: Column(children: [
            for (final r in rows)
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 6),
                child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  SizedBox(width: 92, child: Text(r.$1, style: const TextStyle(color: C.muted, fontWeight: FontWeight.w600))),
                  Expanded(child: SelectableText(r.$2.isEmpty ? '—' : r.$2, style: const TextStyle(fontWeight: FontWeight.w600))),
                ]),
              ),
          ]),
        ),
      );
}

/// "Returning patient?" — every booking made with the same phone number.
class _History extends StatelessWidget {
  const _History(this.b);
  final Booking b;
  @override
  Widget build(BuildContext context) => FutureBuilder<List<Booking>>(
        future: Repo.history(b.phone),
        builder: (c, s) {
          if (s.hasError) return Padding(padding: const EdgeInsets.only(top: 12), child: ErrorText(s.error));
          if (!s.hasData) return const Padding(padding: EdgeInsets.all(16), child: LinearProgressIndicator());
          final others = s.data!.where((x) => x.id != b.id).toList();
          final visits = others.where((x) => x.status == 'completed').length;
          final noShows = others.where((x) => x.status == 'no_show').length;
          return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            Section('Patient history', trailing: others.isEmpty
                ? const Pill('New patient', colors: (C.tealDeep, C.tealSoft), icon: Icons.fiber_new_outlined)
                : const Pill('Returning patient', colors: (C.lavender, C.lavenderSoft), icon: Icons.replay)),
            if (others.isEmpty)
              const Card(child: ListTile(title: Text('First booking with this phone number.')))
            else ...[
              Text('${others.length} other booking${others.length == 1 ? '' : 's'} · $visits completed visit${visits == 1 ? '' : 's'}${noShows > 0 ? ' · $noShows no-show${noShows == 1 ? '' : 's'}' : ''}',
                  style: const TextStyle(color: C.muted)),
              const SizedBox(height: 8),
              for (final o in others.take(10))
                Card(
                  margin: const EdgeInsets.only(bottom: 8),
                  child: ListTile(
                    dense: true,
                    title: Text('${niceDate(o.date)} · ${serviceName(o.service)}'),
                    subtitle: Text('${o.childName} · ${o.doctorName}${o.staffNote.isNotEmpty ? '\nNote: ${o.staffNote}' : ''}'),
                    trailing: StatusPill(o.status),
                    onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => BookingDetail(id: o.id, canEdit: false))),
                  ),
                ),
            ],
          ]);
        },
      );
}

/// A file the website saved in Firestore (payment proof or concession document).
/// Pictures show inline (tap to zoom); PDFs open in the phone's PDF viewer.
class StoredFile extends StatefulWidget {
  const StoredFile(this.path, {super.key});
  final String path;
  @override
  State<StoredFile> createState() => _StoredFileState();
}

class _StoredFileState extends State<StoredFile> {
  late final future = Repo.loadFile(widget.path);

  Future<void> openPdf(String name, Uint8List bytes) async {
    final dir = await getTemporaryDirectory();
    final file = File('${dir.path}/${name.replaceAll(RegExp(r'[^\w.-]'), '_')}');
    await file.writeAsBytes(bytes, flush: true);
    final r = await OpenFilex.open(file.path);
    if (r.type != ResultType.done && mounted) toast(context, 'No app to open PDFs: ${r.message}', error: true);
  }

  @override
  Widget build(BuildContext context) {
    if (widget.path.isEmpty) return const Card(child: ListTile(title: Text('No file was uploaded.')));
    return FutureBuilder<(Map<String, dynamic>, Uint8List)>(
      future: future,
      builder: (c, s) {
        if (s.hasError) return ErrorText(s.error);
        if (!s.hasData) return const Padding(padding: EdgeInsets.all(16), child: LinearProgressIndicator());
        final (meta, bytes) = s.data!;
        final name = '${meta['name'] ?? 'file'}';
        final isPdf = meta['type'] == 'application/pdf';
        final kb = (bytes.length / 1024).round();
        return Card(
          clipBehavior: Clip.antiAlias,
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            if (!isPdf)
              GestureDetector(
                onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => _ProofView(bytes, name))),
                child: Image.memory(bytes, height: 320, fit: BoxFit.contain,
                    errorBuilder: (c, e, st) => const Padding(padding: EdgeInsets.all(16), child: Text('Could not show the picture.'))),
              ),
            ListTile(
              leading: Icon(isPdf ? Icons.picture_as_pdf_outlined : Icons.image_outlined),
              title: Text(name),
              subtitle: Text('$kb KB'),
              trailing: const Icon(Icons.open_in_new),
              onTap: () => isPdf ? openPdf(name, bytes) : Navigator.push(context, MaterialPageRoute(builder: (_) => _ProofView(bytes, name))),
            ),
          ]),
        );
      },
    );
  }
}

class _ProofView extends StatelessWidget {
  const _ProofView(this.bytes, this.name);
  final Uint8List bytes;
  final String name;
  @override
  Widget build(BuildContext context) => Scaffold(
        backgroundColor: Colors.black,
        appBar: AppBar(backgroundColor: Colors.black, foregroundColor: Colors.white, title: Text(name, overflow: TextOverflow.ellipsis)),
        body: InteractiveViewer(maxScale: 6, child: Center(child: Image.memory(bytes))),
      );
}