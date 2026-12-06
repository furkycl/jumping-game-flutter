import 'package:flutter/material.dart';

import '../app_state.dart';
import '../levels_meta.dart';
import '../main.dart';
import '../services/leaderboard_service.dart';

class LeaderboardScreen extends StatefulWidget {
  const LeaderboardScreen({super.key});
  @override
  State<LeaderboardScreen> createState() => _LeaderboardScreenState();
}

class _LeaderboardScreenState extends State<LeaderboardScreen> {
  Scope _scope = Scope.total;
  String _label = 'Toplam';

  @override
  Widget build(BuildContext context) {
    final s = AppScope.of(context);
    final svc = LocalLeaderboard(s);
    final tabs = <(String, Scope)>[('Toplam', Scope.total), for (var w = 0; w < kWorlds.length; w++) (kWorlds[w], Scope.world(w))];
    return Scaffold(
      appBar: AppBar(title: const Text('Skor tablosu')),
      body: ListView(padding: const EdgeInsets.all(16), children: [
        Wrap(spacing: 8, runSpacing: 8, children: [
          for (final (name, sc) in tabs)
            ChoiceChip(label: Text(name), selected: _label == name, onSelected: (_) => setState(() { _scope = sc; _label = name; })),
        ]),
        const SizedBox(height: 10),
        DropdownButtonFormField<int>(
          initialValue: _scope.level,
          isExpanded: true,
          decoration: const InputDecoration(labelText: 'Tek bölüm', border: OutlineInputBorder()),
          items: [for (final l in kLevels) DropdownMenuItem(value: l.index, child: Text('${l.index + 1}. ${l.name}'))],
          onChanged: (v) { if (v != null) setState(() { _scope = Scope.level(v); _label = 'L$v'; }); },
        ),
        const SizedBox(height: 14),
        FutureBuilder<List<ScoreRow>>(
          future: svc.top(_scope),
          builder: (context, snap) {
            final rows = snap.data ?? const [];
            if (snap.connectionState != ConnectionState.done) return const Padding(padding: EdgeInsets.all(24), child: Center(child: CircularProgressIndicator()));
            if (rows.isEmpty) return const Padding(padding: EdgeInsets.all(24), child: Text('Henüz kimse burada süre bırakmadı. İlk sen ol!', style: TextStyle(color: kMuted)));
            final range = _scope.level == null;
            return Card(
              color: kCard,
              child: Column(children: [
                for (var i = 0; i < rows.length; i++)
                  ListTile(
                    tileColor: rows[i].playerId == s.activeId ? const Color(0x22FF5A3C) : null,
                    leading: CircleAvatar(
                      backgroundColor: i < 3 ? medalColor(i) : const Color(0x22FFFFFF),
                      foregroundColor: const Color(0xFF10141C),
                      child: Text('${i + 1}', style: const TextStyle(fontWeight: FontWeight.w900)),
                    ),
                    title: Text(rows[i].name, style: const TextStyle(fontWeight: FontWeight.w700)),
                    subtitle: range ? Text('${rows[i].completed}/${_scope.to - _scope.from} bölüm') : Text(medalName(medalOf(_scope.level!, rows[i].time))),
                    trailing: Text('${fmtTime(rows[i].time)} sn', style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800, fontFeatures: [FontFeature.tabularFigures()])),
                  ),
              ]),
            );
          },
        ),
        const SizedBox(height: 12),
        const Text('Bu tablo bu cihazdaki oyuncuları sıralar. Ana ekrandan oyuncu ekleyip sırayla oynayın. Toplamda önce bitirilen bölüm sayısına, sonra süreye bakılır.',
            style: TextStyle(color: kMuted, fontSize: 13)),
      ]),
    );
  }
}
