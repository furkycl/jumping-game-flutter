import 'dart:async';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:google_mobile_ads/google_mobile_ads.dart';
import 'package:share_plus/share_plus.dart';
import 'package:webview_flutter/webview_flutter.dart';

import 'bridge.dart';
import 'local_server.dart';
import 'services/admob_service.dart';
import 'services/ads_service.dart';
import 'services/purchases_service.dart';
import 'services/revenuecat_service.dart';

const kBg = Color(0xFF0B0F16);

/// Cihaz dili Türkçe mi (oyun içi dil seçimi HTML tarafında; kabuk yalnız birkaç yerel metin gösterir).
bool get _isTr => Platform.localeName.toLowerCase().startsWith('tr');

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  SystemChrome.setSystemUIOverlayStyle(SystemUiOverlayStyle.light);
  await SystemChrome.setEnabledSystemUIMode(SystemUiMode.immersiveSticky);
  final server = LocalGameServer();
  await server.start();
    // Reklamlar yalnız iOS ve Android'de; satın alma, RevenueCat anahtarı verilmişse açılır.
  final AdsService ads = (Platform.isAndroid || Platform.isIOS) ? AdMobService() : NoAdsService();
  final PurchasesService purchases = RevenueCatService.configured ? RevenueCatService() : NoPurchasesService();
  runApp(KasabaApp(server: server, ads: ads, purchases: purchases));
}

class KasabaApp extends StatelessWidget {
  const KasabaApp({super.key, required this.server, required this.ads, required this.purchases});

  final LocalGameServer server;
  final AdsService ads;
  final PurchasesService purchases;

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: _isTr ? 'Kasaba Parkuru' : 'Town Parkour',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(brightness: Brightness.dark, scaffoldBackgroundColor: kBg),
      home: GameShell(server: server, ads: ads, purchases: purchases),
    );
  }
}

/// Tüm arayüz (menüler, ayarlar, oyun) WebView içindeki HTML oyunda.
/// Bu kabuk yalnızca yerel hizmetleri sağlar: reklam, satın alma, titreşim, paylaşım, geri tuşu.
class GameShell extends StatefulWidget {
  const GameShell({super.key, required this.server, required this.ads, required this.purchases});

  final LocalGameServer server;
  final AdsService ads;
  final PurchasesService purchases;

  @override
  State<GameShell> createState() => _GameShellState();
}

class _GameShellState extends State<GameShell> with WidgetsBindingObserver {
  late final WebViewController _web;
  late final NativeBridge _bridge;
  bool _loaded = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _web = WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..setBackgroundColor(kBg)
      ..setNavigationDelegate(NavigationDelegate(
        onPageFinished: (_) {
          if (mounted) setState(() => _loaded = true);
        },
        onNavigationRequest: (req) {
          final uri = Uri.tryParse(req.url);
          final local = uri != null && uri.host == '127.0.0.1';
          return local ? NavigationDecision.navigate : NavigationDecision.prevent;
        },
      ))
      ..addJavaScriptChannel('KPHost', onMessageReceived: (m) => _bridge.handle(m.message));
    _bridge = NativeBridge(
      ads: widget.ads,
      purchases: widget.purchases,
      runJs: (code) => _web.runJavaScript(code),
      haptic: _haptic,
      share: _share,
      exit: () => SystemNavigator.pop(),
    );
    unawaited(_boot());
  }

  Future<void> _boot() async {
    unawaited(_web.loadRequest(widget.server.url));
    await Future.wait([widget.ads.init(), widget.purchases.init()]);
    await _bridge.pushState();
  }

  void _haptic(String kind) {
    switch (kind) {
      case 'heavy':
        HapticFeedback.heavyImpact();
      case 'success':
        HapticFeedback.mediumImpact();
      default:
        HapticFeedback.selectionClick();
    }
  }

  Future<void> _share(String text) async {
    try {
      await SharePlus.instance.share(ShareParams(text: text));
    } catch (_) {
      await Clipboard.setData(ClipboardData(text: text));
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(_isTr ? 'Sonuç kopyalandı. Arkadaşına gönder!' : 'Result copied. Send it to a friend!'),
          duration: const Duration(seconds: 2),
        ),
      );
    }
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      SystemChrome.setEnabledSystemUIMode(SystemUiMode.immersiveSticky);
      unawaited(_bridge.pushState());
    }
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    unawaited(widget.server.stop());
    super.dispose();
  }

  Future<void> _onBack() async {
    final r = await _web.runJavaScriptReturningResult('window.KP ? window.KP.back() : false');
    final handled = r == true || r.toString() == 'true' || r.toString() == '1';
    if (!handled) await SystemNavigator.pop();
  }

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) unawaited(_onBack());
      },
      child: Scaffold(
        backgroundColor: kBg,
        body: Stack(
          children: [
            Positioned.fill(child: WebViewWidget(controller: _web)),
            if (!_loaded) const ColoredBox(color: kBg, child: Center(child: CircularProgressIndicator())),
            if (widget.ads is AdMobService)
              Positioned(
                left: 0,
                right: 0,
                bottom: 0,
                child: SafeArea(
                  top: false,
                  child: ValueListenableBuilder<BannerAd?>(
                    valueListenable: (widget.ads as AdMobService).banner,
                    builder: (context, ad, _) => ad == null
                        ? const SizedBox.shrink()
                        : Center(
                            child: SizedBox(
                              width: ad.size.width.toDouble(),
                              height: ad.size.height.toDouble(),
                              child: AdWidget(ad: ad),
                            ),
                          ),
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}
