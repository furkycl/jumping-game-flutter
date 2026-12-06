import 'package:flutter/material.dart';

import '../app_state.dart';
import '../levels_meta.dart';
import '../main.dart';
import 'game_screen.dart';

class LevelSelectScreen extends StatelessWidget {
  const LevelSelectScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final s = AppScope.of(context);
    var startTab = 0;
    for (var w = 0; w < 3; w++) {
      if (s.unlocked(w * 10)) startTab = w;
    }
    return DefaultTabController(
      length: kWorlds.length,
      initialIndex: startTab,
      child: Scaffold(
        appBar: AppBar(
          title: const Text('Bölümler'),
          bottom: TabBar(isScrollable: true, tabs: [for (var w = 0; w < kWorlds.length; w++) Tab(text: '${w + 1}. ${kWorlds[w]}')]),
        ),
        body: TabBarView(children: [for (var w = 0; w < kWorlds.length; w++) _WorldGrid(world: w)]),
      ),
    );
  }
}

class _WorldGrid extends StatelessWidget {
  final int world;
  const _WorldGrid({required this.world});

  @override
  Widget build(BuildContext context) {
    final s = AppScope.of(context);
    final ids = [for (final l in kLevels) if (l.world == world) l.index];
    return LayoutBuilder(builder: (context, c) {
      final cols = c.maxWidth > 700 ? 5 : c.maxWidth > 420 ? 3 : 2;
      return GridView.builder(
        padding: const EdgeInsets.all(16),
        gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(crossAxisCount: cols, mainAxisSpacing: 10, crossAxisSpacing: 10, childAspectRatio: 1.25),
        itemCount: ids.length,
        itemBuilder: (context, k) {
          final i = ids[k];
          final lv = kLevels[i];
          final open = s.unlocked(i);
          final b = s.best(i);
          final m = medalOf(i, b);
          return Opacity(
            opacity: open ? 1 : 0.4,
            child: Material(
              color: kCard,
              borderRadius: BorderRadius.circular(16),
              child: InkWell(
                borderRadius: BorderRadius.circular(16),
                onTap: open ? () => Navigator.push(context, MaterialPageRoute(builder: (_) => GameScreen(level: i))) : null,
                child: Padding(
                  padding: const EdgeInsets.all(12),
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Row(children: [
                      Text('${i + 1}', style: const TextStyle(fontSize: 26, fontWeight: FontWeight.w900)),
                      const Spacer(),
                      if (lv.brain) const Padding(padding: EdgeInsets.only(right: 6), child: Text('zekâ', style: TextStyle(color: kAccent, fontWeight: FontWeight.w800, fontSize: 12))),
                      if (!open) const Icon(Icons.lock, size: 18, color: kMuted),
                      if (m >= 0 && m < 3) Container(width: 14, height: 14, decoration: BoxDecoration(color: medalColor(m), shape: BoxShape.circle)),
                    ]),
                    const Spacer(),
                    Text(lv.name, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontWeight: FontWeight.w700)),
                    Text(b != null ? '${fmtTime(b)} sn' : 'Altın: ${fmtTime(lv.medals[0])} sn', style: const TextStyle(color: kMuted, fontSize: 13)),
                  ]),
                ),
              ),
            ),
          );
        },
      );
    });
  }
}
