import 'package:flutter/material.dart';

import '../app_state.dart';
import '../levels_meta.dart';
import '../main.dart';
import 'leaderboard_screen.dart';
import 'level_select_screen.dart';
import 'settings_screen.dart';

class HomeScreen extends StatelessWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final s = AppScope.of(context);
    final done = s.completed();
    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(
          gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0xFF1B2B44), kBg]),
        ),
        child: SafeArea(
          child: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 640),
              child: ListView(
                padding: const EdgeInsets.fromLTRB(20, 24, 20, 24),
                children: [
                  Row(children: [
                    const Expanded(child: Text('Kasaba Parkuru', style: TextStyle(fontSize: 38, fontWeight: FontWeight.w900, height: 1.05))),
                    _PlayerChip(name: s.active.name),
                  ]),
                  const SizedBox(height: 6),
                  const Text('Üç dünya, otuz bölüm ve altı uzun parkur. Altın madalyayı kap, hayaletini geç, arkadaşlarını tabloda geç.',
                      style: const TextStyle(color: kMuted, fontSize: 15)),
                  const SizedBox(height: 22),
                  const Text('Karakter', style: TextStyle(color: kMuted, fontWeight: FontWeight.w600)),
                  const SizedBox(height: 8),
                  GridView.count(
                    crossAxisCount: 2,
                    shrinkWrap: true,
                    physics: const NeverScrollableScrollPhysics(),
                    mainAxisSpacing: 10,
                    crossAxisSpacing: 10,
                    childAspectRatio: 2.3,
                    children: [
                      for (var i = 0; i < kCharacters.length; i++)
                        _CharCard(c: kCharacters[i], selected: s.character == i, onTap: () => s.setCharacter(i)),
                    ],
                  ),
                  const SizedBox(height: 22),
                  Card(
                    color: kCard,
                    child: Padding(
                      padding: const EdgeInsets.all(16),
                      child: Row(children: [
                        Expanded(
                          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                            Text('$done / ${kLevels.length} parkur', style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w800)),
                            const SizedBox(height: 2),
                            Text(_progressLine(s), style: const TextStyle(color: kMuted)),
                          ]),
                        ),
                        _MedalCount(s: s),
                      ]),
                    ),
                  ),
                  const SizedBox(height: 18),
                  FilledButton(
                    onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const LevelSelectScreen())),
                    child: const Text('Oyna'),
                  ),
                  const SizedBox(height: 10),
                  Row(children: [
                    Expanded(
                      child: OutlinedButton.icon(
                        style: OutlinedButton.styleFrom(minimumSize: const Size(0, 50)),
                        onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const LeaderboardScreen())),
                        icon: const Icon(Icons.emoji_events_outlined),
                        label: const Text('Skor tablosu'),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: OutlinedButton.icon(
                        style: OutlinedButton.styleFrom(minimumSize: const Size(0, 50)),
                        onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const SettingsScreen())),
                        icon: const Icon(Icons.tune),
                        label: const Text('Ayarlar'),
                      ),
                    ),
                  ]),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  String _progressLine(AppState s) {
    final next = List.generate(kLevels.length, (i) => i).firstWhere((i) => s.best(i) == null, orElse: () => -1);
    if (next < 0) {
      final (_, t) = s.totals(s.activeId, 0, kLevels.length);
      return 'Hepsi bitti. Toplam süre ${fmtTime(t)} sn';
    }
    return 'Sıradaki: ${next + 1}. ${kLevels[next].name}';
  }
}

class _MedalCount extends StatelessWidget {
  final AppState s;
  const _MedalCount({required this.s});
  @override
  Widget build(BuildContext context) {
    final c = [0, 0, 0];
    for (var i = 0; i < kLevels.length; i++) {
      final m = medalOf(i, s.best(i));
      if (m >= 0 && m < 3) c[m]++;
    }
    return Row(children: [
      for (var m = 0; m < 3; m++) ...[
        Container(width: 14, height: 14, decoration: BoxDecoration(color: medalColor(m), shape: BoxShape.circle)),
        Padding(padding: const EdgeInsets.only(left: 4, right: 10), child: Text('${c[m]}', style: const TextStyle(fontWeight: FontWeight.w800))),
      ],
    ]);
  }
}

class _CharCard extends StatelessWidget {
  final Character c;
  final bool selected;
  final VoidCallback onTap;
  const _CharCard({required this.c, required this.selected, required this.onTap});
  @override
  Widget build(BuildContext context) {
    return Material(
      color: selected ? const Color(0x33FF5A3C) : kCard,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
        side: BorderSide(color: selected ? kAccent : const Color(0x22FFFFFF), width: 1.5),
      ),
      child: InkWell(
        borderRadius: BorderRadius.circular(16),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
          child: Row(children: [
            CircleAvatar(radius: 16, backgroundColor: Color(c.color), child: const Icon(Icons.person, size: 18, color: Color(0xFF10141C))),
            const SizedBox(width: 10),
            Expanded(
              child: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(c.name, style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 16)),
                Text(c.note, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: kMuted, fontSize: 12)),
              ]),
            ),
          ]),
        ),
      ),
    );
  }
}

class _PlayerChip extends StatelessWidget {
  final String name;
  const _PlayerChip({required this.name});
  @override
  Widget build(BuildContext context) {
    return ActionChip(
      avatar: const Icon(Icons.person_outline, size: 18),
      label: Text(name),
      onPressed: () => showModalBottomSheet(context: context, builder: (_) => const PlayerPicker()),
    );
  }
}

/// Aktif oyuncuyu seç ya da yeni oyuncu ekle.
class PlayerPicker extends StatelessWidget {
  const PlayerPicker({super.key});
  @override
  Widget build(BuildContext context) {
    final s = AppScope.of(context);
    return SafeArea(
      child: ListView(shrinkWrap: true, padding: const EdgeInsets.all(12), children: [
        const Padding(padding: EdgeInsets.all(8), child: Text('Kim oynuyor?', style: TextStyle(fontSize: 20, fontWeight: FontWeight.w800))),
        for (final p in s.players)
          ListTile(
            leading: Icon(p.id == s.activeId ? Icons.radio_button_checked : Icons.radio_button_off, color: p.id == s.activeId ? kAccent : null),
            title: Text(p.name),
            subtitle: Text('${s.completed(p.id)} bölüm tamam'),
            onTap: () { s.setActive(p.id); Navigator.pop(context); },
          ),
        ListTile(
          leading: const Icon(Icons.person_add_alt),
          title: const Text('Yeni oyuncu ekle'),
          onTap: () async {
            final name = await askName(context, 'Yeni oyuncu', '');
            if (name != null) await s.addPlayer(name);
            if (context.mounted) Navigator.pop(context);
          },
        ),
      ]),
    );
  }
}

Future<String?> askName(BuildContext context, String title, String initial) {
  final c = TextEditingController(text: initial);
  return showDialog<String>(
    context: context,
    builder: (ctx) => AlertDialog(
      title: Text(title),
      content: TextField(controller: c, autofocus: true, maxLength: 20, decoration: const InputDecoration(hintText: 'İsim')),
      actions: [
        TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Vazgeç')),
        FilledButton(onPressed: () => Navigator.pop(ctx, c.text), child: const Text('Kaydet')),
      ],
    ),
  );
}
