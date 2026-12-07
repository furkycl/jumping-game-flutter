import 'dart:async';
import 'dart:convert';

import 'services/ads_service.dart';
import 'services/purchases_service.dart';

/// Oyunun (JS) yerel hizmet isteklerini karşılar.
/// JS → Flutter: KPHost.postMessage('{"id":1,"type":"rewarded"}')
/// Flutter → JS: window.KPNative.resolve(id, sonuç) ve window.KPNative.state({...})
class NativeBridge {
  NativeBridge({
    required this.ads,
    required this.purchases,
    required this.runJs,
    required this.haptic,
    required this.share,
    required this.exit,
  });

  final AdsService ads;
  final PurchasesService purchases;
  final Future<void> Function(String code) runJs;
  final void Function(String kind) haptic;
  final Future<void> Function(String text) share;
  final Future<void> Function() exit;

  bool _bannerWanted = false;

  Map<String, Object> get state => {
        'noAds': purchases.noAds,
        'canBuy': purchases.canBuy,
        'price': purchases.price,
        'premium': purchases.premium,
        'canSub': purchases.canSubscribe,
        'premiumPrice': purchases.premiumPrice,
        'adsReady': ads.ready && !purchases.noAds,
      };

  Future<void> pushState() => runJs('window.KPNative && window.KPNative.state(${jsonEncode(state)})');

  Future<void> _resolve(Object? id, Object? result) async {
    if (id is! num) return;
    await runJs('window.KPNative && window.KPNative.resolve(${id.toInt()}, ${jsonEncode(result)})');
  }

  void _applyNoAds() {
    ads.disabled = purchases.noAds;
    if (purchases.noAds) ads.setBanner(false);
  }

  Future<void> handle(String raw) async {
    final Map<String, dynamic> m;
    try {
      m = Map<String, dynamic>.from(jsonDecode(raw) as Map);
    } catch (_) {
      return;
    }
    final id = m['id'];
    switch (m['type']) {
      case 'ready':
        _applyNoAds();
        await pushState();
      case 'interstitial':
        if (!purchases.noAds) await ads.showInterstitial();
        await _resolve(id, true);
      case 'rewarded':
        await _resolve(id, await ads.showRewarded());
      case 'banner':
        _bannerWanted = m['show'] == true;
        ads.setBanner(_bannerWanted && !purchases.noAds);
        // Ekran değişti: ödüllü reklamın hazır olup olmadığını oyuna bildir.
        await pushState();
      case 'buyNoAds':
        final r = await purchases.buyNoAds();
        _applyNoAds();
        await _resolve(id, r.toJson());
        await pushState();
      case 'buyPremium':
        final r = await purchases.buyPremium();
        _applyNoAds();
        await _resolve(id, r.toJson());
        await pushState();
      case 'restore':
        final r = await purchases.restore();
        _applyNoAds();
        await _resolve(id, r.toJson());
        await pushState();
      case 'privacyOptions':
        await ads.showPrivacyOptions();
        await _resolve(id, true);
      case 'haptic':
        haptic('${m['kind'] ?? 'light'}');
      case 'share':
        await share('${m['text'] ?? ''}');
      case 'exit':
        await exit();
      case 'deleteData':
        await _resolve(id, true);
    }
  }
}
