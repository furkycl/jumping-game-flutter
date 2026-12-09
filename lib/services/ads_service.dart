/// Reklam hizmeti. Gerçek uygulama google_mobile_ads ile gelir (bkz. DECISIONS.md);
/// bu soyutlama sayesinde köprü ve testler reklam SDK'sına bağlı değildir.
abstract class AdsService {
  /// Reklam altyapısı hazır mı (izin akışı bitti ve SDK başladı mı).
  bool get ready;

  /// İzin (UMP) ve iOS izleme (ATT) akışını çalıştırıp SDK'yı başlatır.
  Future<void> init();

  /// Geçiş reklamı gösterir; reklam kapanınca ya da gösterilemezse tamamlanır.
  Future<void> showInterstitial();

  /// Ödüllü reklam gösterir; oyuncu ödülü hak ettiyse true döner.
  Future<bool> showRewarded();

  /// Ana menüdeki alt banner'ı gösterir ya da gizler.
  void setBanner(bool visible);

  /// Reklam tercihleri formunu yeniden açar (Ayarlar → Reklam tercihleri).
  Future<void> showPrivacyOptions();

  /// Reklamsız sürüm satın alındığında tüm reklamları kapatır.
  set disabled(bool value);
}

/// Reklam SDK'sı bağlanana kadar kullanılan boş uygulama: hiç reklam göstermez.
class NoAdsService implements AdsService {
  @override
  bool get ready => false;
  @override
  Future<void> init() async {}
  @override
  Future<void> showInterstitial() async {}
  @override
  Future<bool> showRewarded() async => false;
  @override
  void setBanner(bool visible) {}
  @override
  Future<void> showPrivacyOptions() async {}
  @override
  set disabled(bool value) {}
}
