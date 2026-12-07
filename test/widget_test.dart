import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:kasaba_parkuru/bridge.dart';
import 'package:kasaba_parkuru/levels_meta.dart';
import 'package:kasaba_parkuru/local_server.dart';
import 'package:kasaba_parkuru/services/ads_service.dart';
import 'package:kasaba_parkuru/services/purchases_service.dart';

class FakeAds implements AdsService {
  int interstitials = 0;
  bool banner = false;
  bool off = false;
  @override
  bool get ready => true;
  @override
  Future<void> init() async {}
  @override
  Future<void> showInterstitial() async => interstitials++;
  @override
  Future<bool> showRewarded() async => true;
  @override
  void setBanner(bool visible) => banner = visible;
  @override
  Future<void> showPrivacyOptions() async {}
  @override
  set disabled(bool value) => off = value;
}

class FakePurchases implements PurchasesService {
  bool owned = false;
  bool sub = false;
  @override
  bool get canSubscribe => !sub;
  @override
  String get premiumPrice => '\$9.99';
  @override
  bool get premium => sub;
  @override
  Future<PurchaseResult> buyPremium() async {
    sub = true;
    return const PurchaseResult(ok: true, noAds: true, premium: true);
  }

  @override
  Future<void> init() async {}
  @override
  bool get canBuy => true;
  @override
  String get price => '₺49,99';
  @override
  bool get noAds => owned || sub;
  @override
  Future<PurchaseResult> buyNoAds() async {
    owned = true;
    return const PurchaseResult(ok: true, noAds: true);
  }

  @override
  Future<PurchaseResult> restore() async => PurchaseResult(noAds: owned);
}

void main() {
  test('41 parkur ve madalya sıralaması tutarlı', () {
    expect(kLevels.length, 41);
    for (final l in kLevels) {
      expect(l.medals[0] < l.medals[1] && l.medals[1] < l.medals[2], isTrue);
    }
  });

  test('yerel sunucu yolları güvenli', () {
    expect(LocalGameServer.assetKeyFor('/'), 'assets/game/index.html');
    expect(LocalGameServer.assetKeyFor('/index.html'), 'assets/game/index.html');
    expect(LocalGameServer.assetKeyFor('/../pubspec.yaml'), isNull);
    expect(LocalGameServer.contentTypeFor('a/index.html'), startsWith('text/html'));
    expect(LocalGameServer.contentTypeFor('x.bin'), 'application/octet-stream');
  });

  group('köprü', () {
    late FakeAds ads;
    late FakePurchases iap;
    late List<String> js;
    late NativeBridge bridge;
    setUp(() {
      ads = FakeAds();
      iap = FakePurchases();
      js = [];
      bridge = NativeBridge(
        ads: ads,
        purchases: iap,
        runJs: (c) async => js.add(c),
        haptic: (_) {},
        share: (_) async {},
        exit: () async {},
      );
    });

    test('ready durum gönderir', () async {
      await bridge.handle(jsonEncode({'type': 'ready'}));
      expect(js.single, contains('"canBuy":true'));
      expect(js.single, contains('"adsReady":true'));
    });

    test('ödüllü reklam isteğe yanıt verir', () async {
      await bridge.handle(jsonEncode({'id': 7, 'type': 'rewarded'}));
      expect(js.single, contains('resolve(7, true)'));
    });

    test('satın alımdan sonra reklam ve banner kapanır', () async {
      await bridge.handle(jsonEncode({'type': 'banner', 'show': true}));
      expect(ads.banner, isTrue);
      expect(js.last, contains('"adsReady":true'));
      await bridge.handle(jsonEncode({'id': 1, 'type': 'buyNoAds'}));
      expect(ads.off, isTrue);
      expect(ads.banner, isFalse);
      expect(js.last, contains('"noAds":true'));
      await bridge.handle(jsonEncode({'id': 2, 'type': 'interstitial'}));
      expect(ads.interstitials, 0);
      expect(js.last, contains('resolve(2, true)'));
    });

    test('Premium abonelik reklamları kapatır ve durumu bildirir', () async {
      await bridge.handle(jsonEncode({'id': 5, 'type': 'buyPremium'}));
      expect(ads.off, isTrue);
      expect(js.any((c) => c.contains('resolve(5,') && c.contains('"premium":true')), isTrue);
      expect(js.last, contains('"premium":true'));
      expect(js.last, contains('"canSub":false'));
    });

    test('bozuk mesaj yok sayılır', () async {
      await bridge.handle('nope');
      expect(js, isEmpty);
    });
  });
}
