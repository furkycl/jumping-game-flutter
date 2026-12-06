import 'package:flutter/material.dart';

import '../main.dart';
import 'home_screen.dart';

class SettingsScreen extends StatelessWidget {
  const SettingsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final s = AppScope.of(context);
    return Scaffold(
      appBar: AppBar(title: const Text('Ayarlar')),
      body: ListView(padding: const EdgeInsets.all(16), children: [
        const Text('Grafik kalitesi', style: TextStyle(fontWeight: FontWeight.w700)),
        const SizedBox(height: 8),
        SegmentedButton<int>(
          segments: const [
            ButtonSegment(value: 0, label: Text('Düşük')),
            ButtonSegment(value: 1, label: Text('Orta')),
            ButtonSegment(value: 2, label: Text('Yüksek')),
          ],
          selected: {s.quality},
          onSelectionChanged: (v) => s.setQuality(v.first),
        ),
        const SizedBox(height: 6),
        const Text('Eski telefonlarda takılma olursa Düşük seç. Yüksek; yumuşak gölge, parlama ve kenar yumuşatma açar.', style: TextStyle(color: kMuted, fontSize: 13)),
        const SizedBox(height: 14),
        SwitchListTile(
          contentPadding: EdgeInsets.zero,
          title: const Text('Hayalet'),
          subtitle: const Text('En iyi koşunun saydam kopyası seninle yarışır.'),
          value: s.ghost,
          onChanged: s.setGhost,
        ),
        const Divider(height: 32),
        const Text('Oyuncular', style: TextStyle(fontWeight: FontWeight.w700)),
        for (final p in s.players)
          ListTile(
            contentPadding: EdgeInsets.zero,
            leading: Icon(p.id == s.activeId ? Icons.radio_button_checked : Icons.radio_button_off, color: p.id == s.activeId ? kAccent : null),
            title: Text(p.name),
            subtitle: Text('${s.completed(p.id)} bölüm tamam'),
            onTap: () => s.setActive(p.id),
            trailing: PopupMenuButton<String>(
              onSelected: (v) async {
                if (v == 'rename') {
                  final n = await askName(context, 'İsmi değiştir', p.name);
                  if (n != null) await s.renamePlayer(p.id, n);
                } else if (v == 'reset') {
                  if (await _confirm(context, '${p.name} için tüm rekorlar ve hayaletler silinsin mi? Bu geri alınamaz.')) await s.resetRecords(p.id);
                } else if (v == 'delete') {
                  if (await _confirm(context, '${p.name} silinsin mi? Rekorları da silinir ve geri alınamaz.')) await s.deletePlayer(p.id);
                }
              },
              itemBuilder: (_) => [
                const PopupMenuItem(value: 'rename', child: Text('İsmi değiştir')),
                const PopupMenuItem(value: 'reset', child: Text('Rekorları sıfırla')),
                if (s.players.length > 1) const PopupMenuItem(value: 'delete', child: Text('Oyuncuyu sil')),
              ],
            ),
          ),
        TextButton.icon(
          onPressed: () async {
            final n = await askName(context, 'Yeni oyuncu', '');
            if (n != null) await s.addPlayer(n);
          },
          icon: const Icon(Icons.person_add_alt),
          label: const Text('Oyuncu ekle'),
        ),
      ]),
    );
  }

  Future<bool> _confirm(BuildContext context, String msg) async {
    final r = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        content: Text(msg),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Vazgeç')),
          FilledButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Evet, sil')),
        ],
      ),
    );
    return r ?? false;
  }
}
