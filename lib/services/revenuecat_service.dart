import 'dart:io';

import 'package:flutter/services.dart';
import 'package:purchases_flutter/purchases_flutter.dart' as rc;

import 'purchases_service.dart';

/// RevenueCat ile "Reklamları kaldır" (entitlement: no_ads).
/// Herkese açık SDK anahtarları --dart-define RC_KEY_IOS / RC_KEY_ANDROID ile verilir.
class RevenueCatService implements PurchasesService {
  static const entitlement = 'no_ads';
  static const _keyIos = String.fromEnvironment('RC_KEY_IOS');
  static const _keyAndroid = String.fromEnvironment('RC_KEY_ANDROID');

  static String get apiKey => Platform.isIOS ? _keyIos : _keyAndroid;
  static bool get configured => apiKey.isNotEmpty;

  rc.Package? _package;
  bool _noAds = false;
  bool _ok = false;

  @override
  bool get canBuy => _ok && _package != null && !_noAds;
  @override
  String get price => _package?.storeProduct.priceString ?? '';
  @override
  bool get noAds => _noAds;

  void _apply(rc.CustomerInfo info) => _noAds = info.entitlements.active.containsKey(entitlement);

  @override
  Future<void> init() async {
    if (!configured) return;
    try {
      await rc.Purchases.configure(rc.PurchasesConfiguration(apiKey));
      _ok = true;
      _apply(await rc.Purchases.getCustomerInfo());
      rc.Purchases.addCustomerInfoUpdateListener(_apply);
      final offerings = await rc.Purchases.getOfferings();
      final cur = offerings.current;
      _package = cur?.lifetime ?? (cur != null && cur.availablePackages.isNotEmpty ? cur.availablePackages.first : null);
    } catch (_) {}
  }

  @override
  Future<PurchaseResult> buyNoAds() async {
    final p = _package;
    if (p == null) return const PurchaseResult();
    try {
      final r = await rc.Purchases.purchasePackage(p);
      _apply(r.customerInfo);
      return PurchaseResult(ok: _noAds, noAds: _noAds);
    } on PlatformException catch (e) {
      final cancelled = rc.PurchasesErrorHelper.getErrorCode(e) == rc.PurchasesErrorCode.purchaseCancelledError;
      return PurchaseResult(cancelled: cancelled, noAds: _noAds);
    }
  }

  @override
  Future<PurchaseResult> restore() async {
    if (!_ok) return const PurchaseResult();
    try {
      _apply(await rc.Purchases.restorePurchases());
    } catch (_) {}
    return PurchaseResult(ok: _noAds, noAds: _noAds);
  }
}
