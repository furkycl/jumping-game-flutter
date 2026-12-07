/// Satın alma sonucu: JS tarafına {ok, cancelled, noAds, premium} olarak gider.
class PurchaseResult {
  final bool ok;
  final bool cancelled;
  final bool noAds;
  final bool premium;
  const PurchaseResult({this.ok = false, this.cancelled = false, this.noAds = false, this.premium = false});
  Map<String, Object> toJson() => {'ok': ok, 'cancelled': cancelled, 'noAds': noAds, 'premium': premium};
}

/// Mağaza satın alımları:
/// - "Reklamları kaldır": tek seferlik (entitlement: no_ads)
/// - Premium: aylık abonelik (entitlement: premium). Özel karakterler, ışıltı efektleri ve reklamsız oyun.
abstract class PurchasesService {
  Future<void> init();

  /// Reklamsız satın alma mümkün mü (ürün mağazadan yüklendi mi).
  bool get canBuy;
  String get price;

  /// Premium aboneliği satın alınabilir mi.
  bool get canSubscribe;
  String get premiumPrice;

  /// Reklam gösterilmesin mi (reklamsız satın alındı ya da Premium aktif).
  bool get noAds;
  bool get premium;

  Future<PurchaseResult> buyNoAds();
  Future<PurchaseResult> buyPremium();
  Future<PurchaseResult> restore();
}

/// Mağaza bağlanana kadar kullanılan boş uygulama: satın alma kapalı.
class NoPurchasesService implements PurchasesService {
  @override
  Future<void> init() async {}
  @override
  bool get canBuy => false;
  @override
  String get price => '';
  @override
  bool get canSubscribe => false;
  @override
  String get premiumPrice => '';
  @override
  bool get noAds => false;
  @override
  bool get premium => false;
  @override
  Future<PurchaseResult> buyNoAds() async => const PurchaseResult();
  @override
  Future<PurchaseResult> buyPremium() async => const PurchaseResult();
  @override
  Future<PurchaseResult> restore() async => const PurchaseResult();
}
