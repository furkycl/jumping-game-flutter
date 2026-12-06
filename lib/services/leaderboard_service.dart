import '../app_state.dart';
import '../levels_meta.dart';

/// Tablodaki bir satır.
class ScoreRow {
  final String playerId;
  final String name;
  final int completed; // bitirilen bölüm sayısı (toplam sıralamada)
  final double time; // saniye
  const ScoreRow(this.playerId, this.name, this.completed, this.time);
}

/// Tablo kapsamı: tek bölüm ya da bölüm aralığı (toplam / dünya).
class Scope {
  final int? level;
  final int from, to;
  const Scope.level(int l) : level = l, from = l, to = l + 1;
  const Scope.range(this.from, this.to) : level = null;
  static const total = Scope.range(0, 30);
  static Scope world(int w) => Scope.range(w * 10, w * 10 + 10);
}

/// Skor tablosu arayüzü. Şimdilik cihaz içi (aynı telefonda sırayla oynayanlar) uygulaması var.
/// Çevrim içi tablo için bu sınıfı uygulayan bir sınıf yazıp (ör. Firebase Firestore) [GameScreen]
/// içinde `submit` çağrısını ekleyebilirsin; ayrıntılar README'de.
abstract class LeaderboardService {
  Future<List<ScoreRow>> top(Scope scope);
  Future<void> submit(String playerId, int level, double time);
}

class LocalLeaderboard implements LeaderboardService {
  final AppState s;
  LocalLeaderboard(this.s);

  @override
  Future<List<ScoreRow>> top(Scope scope) async {
    final rows = <ScoreRow>[];
    for (final p in s.players) {
      if (scope.level != null) {
        final b = s.best(scope.level!, p.id);
        if (b != null) rows.add(ScoreRow(p.id, p.name, 1, b));
      } else {
        final (n, t) = s.totals(p.id, scope.from, scope.to > kLevels.length ? kLevels.length : scope.to);
        if (n > 0) rows.add(ScoreRow(p.id, p.name, n, t));
      }
    }
    rows.sort((a, b) => a.completed != b.completed ? b.completed.compareTo(a.completed) : a.time.compareTo(b.time));
    return rows;
  }

  @override
  Future<void> submit(String playerId, int level, double time) async {
    // Yerel rekorlar AppState.recordFinish içinde zaten kaydediliyor.
  }
}
