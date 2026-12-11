import 'dart:io';

import 'package:flutter/services.dart';
import 'package:purchases_flutter/purchases_flutter.dart' as rc;

import 'purchases_service.dart';

/// RevenueCat ile satın almalar.
/// - Ürün "Reklamları kaldır": offering içindeki lifetime paket, entitlement no_ads
/// - Premium: offering içindeki monthly paket, entitlement premium (reklamları da kaldırır)
/// Mağaza ürünleri: premium_monthly (aylık abonelik), remove_ads (tek seferlik).
/// Android anahtarı (herkese açık SDK anahtarı) varsayılan olarak kodda; --dart-define RC_KEY_ANDROID ile değiştirilebilir.
class RevenueCatService implements PurchasesService {
  static const noAdsEntitlement = 'no_ads';
  static const premiumEntitlement = 'premium';
  // Herkese açık SDK anahtarı (gizli değildir). İstenirse --dart-define ile değiştirilebilir.
  static const _keyIos = String.fromEnvironment('RC_KEY_IOS', defaultValue: 'appl_MhDOXVAbWkyqhKNgBKbxsXuKJtZ');
  static const _keyAndroid = String.fromEnvironment('RC_KEY_ANDROID', defaultValue: 'goog_vrMOomeRcrzuuGTBjNXMJGUSbCT');

  static String get apiKey => Platform.isIOS ? _keyIos : _keyAndroid;
  static bool get configured => apiKey.isNotEmpty;

  rc.Package? _lifetime;
  rc.Package? _monthly;
  bool _noAdsOwned = false;
  bool _premium = false;
  bool _ok = false;

  @override
  bool get canBuy => _ok && _lifetime != null && !noAds;
  @override
  String get price => _lifetime?.storeProduct.priceString ?? '';
  @override
  bool get canSubscribe => _ok && _monthly != null && !_premium;
  @override
  String get premiumPrice => _monthly?.storeProduct.priceString ?? '';
  @override
  bool get noAds => _noAdsOwned || _premium;
  @override
  bool get premium => _premium;

  void _apply(rc.CustomerInfo info) {
    final active = info.entitlements.active;
    _noAdsOwned = active.containsKey(noAdsEntitlement);
    _premium = active.containsKey(premiumEntitlement);
  }

  PurchaseResult _result({bool ok = false, bool cancelled = false}) =>
      PurchaseResult(ok: ok, cancelled: cancelled, noAds: noAds, premium: _premium);

  @override
  Future<void> init() async {
    if (!configured) return;
    try {
      await rc.Purchases.configure(rc.PurchasesConfiguration(apiKey));
      _ok = true;
      _apply(await rc.Purchases.getCustomerInfo());
      rc.Purchases.addCustomerInfoUpdateListener(_apply);
      final cur = (await rc.Purchases.getOfferings()).current;
      _lifetime = cur?.lifetime;
      _monthly = cur?.monthly;
    } catch (_) {}
  }

  Future<PurchaseResult> _buy(rc.Package? p, bool Function() owned) async {
    if (p == null) return _result();
    try {
      final r = await rc.Purchases.purchasePackage(p);
      _apply(r.customerInfo);
      return _result(ok: owned());
    } on PlatformException catch (e) {
      final cancelled = rc.PurchasesErrorHelper.getErrorCode(e) == rc.PurchasesErrorCode.purchaseCancelledError;
      return _result(cancelled: cancelled);
    }
  }

  @override
  Future<PurchaseResult> buyNoAds() => _buy(_lifetime, () => noAds);

  @override
  Future<PurchaseResult> buyPremium() => _buy(_monthly, () => _premium);

  @override
  Future<PurchaseResult> restore() async {
    if (!_ok) return _result();
    try {
      _apply(await rc.Purchases.restorePurchases());
    } catch (_) {}
    return _result(ok: noAds || _premium);
  }
}
