/// Satın alma sonucu: JS tarafına {ok, cancelled, noAds} olarak gider.
class PurchaseResult {
  final bool ok;
  final bool cancelled;
  final bool noAds;
  const PurchaseResult({this.ok = false, this.cancelled = false, this.noAds = false});
  Map<String, Object> toJson() => {'ok': ok, 'cancelled': cancelled, 'noAds': noAds};
}

/// "Reklamları kaldır" tek seferlik satın alımı. Gerçek uygulama RevenueCat ile gelir.
abstract class PurchasesService {
  Future<void> init();
  bool get canBuy;
  String get price;
  bool get noAds;
  Future<PurchaseResult> buyNoAds();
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
  bool get noAds => false;
  @override
  Future<PurchaseResult> buyNoAds() async => const PurchaseResult();
  @override
  Future<PurchaseResult> restore() async => const PurchaseResult();
}
