import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:webview_flutter/webview_flutter.dart';

import '../app_state.dart';
import '../levels_meta.dart';
import '../main.dart';

/// 3B oyunu (assets/game/index.html) tam ekran WebView içinde çalıştırır.
/// Köprü: JS → Flutter 'KPHost' kanalı; Flutter → JS window.KP.start/pause/resume/restart.
class GameScreen extends StatefulWidget {
  final int level;
  const GameScreen({super.key, required this.level});
  @override
  State<GameScreen> createState() => _GameScreenState();
}

class _GameScreenState extends State<GameScreen> {
  late final WebViewController _web;
  late int _level;
  bool _ready = false;
  bool _sheetOpen = false;

  @override
  void initState() {
    super.initState();
    _level = widget.level;
    SystemChrome.setEnabledSystemUIMode(SystemUiMode.immersiveSticky);
    _web = WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..setBackgroundColor(kBg)
      ..addJavaScriptChannel('KPHost', onMessageReceived: (m) => _onMessage(m.message))
      ..loadFlutterAsset('assets/game/index.html');
  }

  @override
  void dispose() {
    SystemChrome.setEnabledSystemUIMode(SystemUiMode.edgeToEdge);
    super.dispose();
  }

  void _js(String code) => _web.runJavaScript(code);

  void _start() {
    final s = AppScope.read(context);
    final g = s.ghostJson(_level);
    final payload = {
      'level': _level,
      'char': s.character,
      'quality': s.quality,
      'best': s.best(_level),
      'ghost': g == null ? null : jsonDecode(g),
    };
    _js('window.KP.start(${jsonEncode(payload)})');
  }

  Future<void> _onMessage(String raw) async {
    final Map<String, dynamic> m;
    try {
      m = Map<String, dynamic>.from(jsonDecode(raw) as Map);
    } catch (_) {
      return;
    }
    switch (m['type']) {
      case 'ready':
        setState(() => _ready = true);
        _start();
      case 'pause':
        _showPause();
      case 'death':
        HapticFeedback.lightImpact();
      case 'finish':
        final s = AppScope.read(context);
        final ghost = m['ghost'];
        final res = await s.recordFinish(
          (m['level'] as num).toInt(),
          (m['time'] as num).toDouble(),
          (m['deaths'] as num).toInt(),
          ghost == null ? null : jsonEncode(ghost),
        );
        if (mounted) _showResult(res);
    }
  }

  Future<void> _showPause() async {
    if (_sheetOpen || !mounted) return;
    _js('window.KP.pause()');
    _sheetOpen = true;
    final choice = await showModalBottomSheet<String>(
      context: context,
      isDismissible: true,
      builder: (ctx) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(20),
          child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            Text('Duraklatıldı · ${_level + 1}. ${kLevels[_level].name}', style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w800)),
            const SizedBox(height: 16),
            FilledButton(onPressed: () => Navigator.pop(ctx, 'resume'), child: const Text('Devam')),
            const SizedBox(height: 8),
            OutlinedButton(onPressed: () => Navigator.pop(ctx, 'restart'), child: const Text('Baştan başla')),
            const SizedBox(height: 8),
            OutlinedButton(onPressed: () => Navigator.pop(ctx, 'exit'), child: const Text('Bölümlere dön')),
          ]),
        ),
      ),
    );
    _sheetOpen = false;
    if (!mounted) return;
    switch (choice) {
      case 'restart':
        _start();
      case 'exit':
        Navigator.pop(context);
      default:
        _js('window.KP.resume()');
    }
  }

  Future<void> _showResult(FinishResult r) async {
    if (!mounted) return;
    _sheetOpen = true;
    final lv = kLevels[_level];
    final hasNext = _level + 1 < kLevels.length;
    final share = 'Kasaba Parkuru · ${_level + 1}. bölüm (${lv.name}): ${fmtTime(r.time)} sn · ${medalName(r.medal)} · ${r.deaths} düşüş. Geçebilir misin?';
    final choice = await showModalBottomSheet<String>(
      context: context,
      isDismissible: false,
      enableDrag: false,
      builder: (ctx) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(20),
          child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            Text('${_level + 1}. ${lv.name} tamam', style: const TextStyle(fontSize: 18, color: kMuted, fontWeight: FontWeight.w700)),
            Text('${fmtTime(r.time)} sn', style: const TextStyle(fontSize: 52, fontWeight: FontWeight.w900, height: 1.1)),
            const SizedBox(height: 6),
            Row(children: [
              Container(width: 22, height: 22, decoration: BoxDecoration(color: medalColor(r.medal), shape: BoxShape.circle, border: r.medal == 3 ? Border.all(color: kMuted) : null)),
              const SizedBox(width: 8),
              Text(medalName(r.medal), style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
              const SizedBox(width: 14),
              Expanded(
                child: Text(
                  r.personalBest
                      ? (r.previous == null ? 'İlk bitiriş!' : 'Yeni rekor! ${fmtTime(r.previous! - r.time)} sn daha hızlı')
                      : 'Rekorun ${fmtTime(r.previous!)} sn',
                  style: TextStyle(color: r.personalBest ? kAccent : kMuted, fontWeight: FontWeight.w700),
                ),
              ),
            ]),
            const SizedBox(height: 6),
            Text('${r.deaths} düşüş · Altın ${fmtTime(lv.medals[0])} · Gümüş ${fmtTime(lv.medals[1])} · Bronz ${fmtTime(lv.medals[2])} sn',
                style: const TextStyle(color: kMuted)),
            const SizedBox(height: 16),
            if (hasNext) FilledButton(onPressed: () => Navigator.pop(ctx, 'next'), child: const Text('Sonraki bölüm')),
            const SizedBox(height: 8),
            Row(children: [
              Expanded(child: OutlinedButton(onPressed: () => Navigator.pop(ctx, 'again'), child: const Text('Tekrar dene'))),
              const SizedBox(width: 8),
              Expanded(child: OutlinedButton(onPressed: () => Navigator.pop(ctx, 'exit'), child: const Text('Bölümler'))),
            ]),
            TextButton.icon(
              onPressed: () {
                Clipboard.setData(ClipboardData(text: share));
                ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Sonuç kopyalandı. Arkadaşına meydan oku!')));
              },
              icon: const Icon(Icons.copy),
              label: const Text('Sonucu kopyala'),
            ),
          ]),
        ),
      ),
    );
    _sheetOpen = false;
    if (!mounted) return;
    switch (choice) {
      case 'next':
        setState(() => _level++);
        _start();
      case 'again':
        _start();
      default:
        Navigator.pop(context);
    }
  }

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, result) {
        if (!didPop) _showPause();
      },
      child: Scaffold(
        backgroundColor: kBg,
        body: Stack(children: [
          Positioned.fill(child: WebViewWidget(controller: _web)),
          if (!_ready)
            const Positioned.fill(
              child: ColoredBox(
                color: kBg,
                child: Center(
                  child: Column(mainAxisSize: MainAxisSize.min, children: [
                    CircularProgressIndicator(),
                    SizedBox(height: 14),
                    Text('Dünya oluşturuluyor…', style: TextStyle(color: kMuted)),
                  ]),
                ),
              ),
            ),
        ]),
      ),
    );
  }
}
