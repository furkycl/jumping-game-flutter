import 'dart:convert';
import 'dart:math';

import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'levels_meta.dart';

/// Aynı cihazda sırayla oynayan oyuncular (sıcak koltuk rekabeti).
class Player {
  final String id;
  String name;
  Player(this.id, this.name);
  Map<String, dynamic> toJson() => {'id': id, 'name': name};
  static Player fromJson(Map<String, dynamic> j) => Player(j['id'] as String, j['name'] as String);
}

class Character {
  final String name;
  final String note;
  final int color;
  const Character(this.name, this.note, this.color);
}

const kCharacters = [
  Character('Şövalye', 'Ağır zırhlı, sağlam adımlı.', 0xFF9AA6B2),
  Character('Android', 'Hafif ve çevik; LED gözlü.', 0xFFE9EDF1),
  Character('Parkurcu', 'Sokak koşucusu; atletik ve hızlı.', 0xFFD9542B),
  Character('Büyücü', 'Bilge ve sakin; cübbesi dalgalanır.', 0xFF5B44A8),
];

/// Bölüm sonucu: yeni rekor mu, önceki rekor neydi.
class FinishResult {
  final double time;
  final int deaths;
  final int medal; // 0 altın, 1 gümüş, 2 bronz, 3 madalyasız
  final bool personalBest;
  final double? previous;
  const FinishResult(this.time, this.deaths, this.medal, this.personalBest, this.previous);
}

int medalOf(int level, double? t) {
  if (t == null) return -1;
  final m = kLevels[level].medals;
  if (t <= m[0]) return 0;
  if (t <= m[1]) return 1;
  if (t <= m[2]) return 2;
  return 3;
}

class AppState extends ChangeNotifier {
  late SharedPreferences _p;
  final List<Player> players = [];
  String activeId = '';
  final Map<String, Map<int, double>> _best = {};
  int quality = 1; // 0 düşük, 1 orta, 2 yüksek
  bool ghost = true;
  int character = 0;
  bool ready = false;

  Player get active => players.firstWhere((p) => p.id == activeId, orElse: () => players.first);

  Future<void> load() async {
    _p = await SharedPreferences.getInstance();
    final raw = _p.getString('players');
    if (raw != null) {
      for (final j in (jsonDecode(raw) as List)) {
        players.add(Player.fromJson(Map<String, dynamic>.from(j as Map)));
      }
    }
    if (players.isEmpty) players.add(Player(_newId(), 'Oyuncu 1'));
    activeId = _p.getString('active') ?? players.first.id;
    if (!players.any((p) => p.id == activeId)) activeId = players.first.id;
    for (final pl in players) {
      final b = _p.getString('best_${pl.id}');
      final m = <int, double>{};
      if (b != null) {
        (jsonDecode(b) as Map).forEach((k, v) => m[int.parse(k as String)] = (v as num).toDouble());
      }
      _best[pl.id] = m;
    }
    quality = _p.getInt('q') ?? 1;
    ghost = _p.getBool('ghost') ?? true;
    character = _p.getInt('char') ?? 0;
    ready = true;
    notifyListeners();
  }

  String _newId() => '${DateTime.now().microsecondsSinceEpoch}${Random().nextInt(9999)}';
  Future<void> _savePlayers() async {
    await _p.setString('players', jsonEncode(players.map((e) => e.toJson()).toList()));
    await _p.setString('active', activeId);
  }

  Future<void> _saveBest(String pid) async {
    final m = _best[pid] ?? {};
    await _p.setString('best_$pid', jsonEncode(m.map((k, v) => MapEntry('$k', v))));
  }

  // ── oyuncular
  Future<void> addPlayer(String name) async {
    final pl = Player(_newId(), name.trim().isEmpty ? 'Oyuncu ${players.length + 1}' : name.trim());
    players.add(pl);
    _best[pl.id] = {};
    activeId = pl.id;
    await _savePlayers();
    notifyListeners();
  }

  Future<void> renamePlayer(String id, String name) async {
    final pl = players.firstWhere((p) => p.id == id);
    if (name.trim().isNotEmpty) pl.name = name.trim();
    await _savePlayers();
    notifyListeners();
  }

  Future<void> deletePlayer(String id) async {
    if (players.length <= 1) return;
    players.removeWhere((p) => p.id == id);
    _best.remove(id);
    await _p.remove('best_$id');
    for (var i = 0; i < kLevels.length; i++) {
      await _p.remove('ghost_${id}_$i');
    }
    if (activeId == id) activeId = players.first.id;
    await _savePlayers();
    notifyListeners();
  }

  Future<void> setActive(String id) async {
    activeId = id;
    await _savePlayers();
    notifyListeners();
  }

  // ── ayarlar
  Future<void> setQuality(int q) async { quality = q; await _p.setInt('q', q); notifyListeners(); }
  Future<void> setGhost(bool g) async { ghost = g; await _p.setBool('ghost', g); notifyListeners(); }
  Future<void> setCharacter(int c) async { character = c; await _p.setInt('char', c); notifyListeners(); }

  // ── rekorlar
  double? best(int level, [String? pid]) => _best[pid ?? activeId]?[level];
  bool unlocked(int level) => level == 0 || level >= 30 || best(level - 1) != null; // uzun parkurlar hep açık
  int completed([String? pid]) => (_best[pid ?? activeId] ?? {}).length;
  String? ghostJson(int level) => ghost ? _p.getString('ghost_${activeId}_$level') : null;

  Future<FinishResult> recordFinish(int level, double time, int deaths, String? ghostJson) async {
    final prev = best(level);
    final pb = prev == null || time < prev;
    if (pb) {
      _best.putIfAbsent(activeId, () => {})[level] = time;
      await _saveBest(activeId);
      if (ghostJson != null) await _p.setString('ghost_${activeId}_$level', ghostJson);
    }
    notifyListeners();
    return FinishResult(time, deaths, medalOf(level, time), pb, prev);
  }

  Future<void> resetRecords(String pid) async {
    _best[pid] = {};
    await _saveBest(pid);
    for (var i = 0; i < kLevels.length; i++) {
      await _p.remove('ghost_${pid}_$i');
    }
    notifyListeners();
  }

  /// [from, to) bölüm aralığında oyuncunun bitirdiği bölüm sayısı ve toplam süresi.
  (int, double) totals(String pid, int from, int to) {
    final m = _best[pid] ?? {};
    var n = 0;
    var s = 0.0;
    for (var i = from; i < to; i++) {
      final v = m[i];
      if (v != null) { n++; s += v; }
    }
    return (n, s);
  }
}
