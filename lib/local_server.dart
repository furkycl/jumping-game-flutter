import 'dart:io';

import 'package:flutter/services.dart';

/// Oyunu assets/game klasöründen 127.0.0.1 üzerinde sunar.
/// Sabit bir köken (origin) sayesinde localStorage kalıcı olur ve web sürümüyle aynı kod çalışır.
class LocalGameServer {
  LocalGameServer({this.port = 47123, AssetBundle? bundle}) : _bundle = bundle ?? rootBundle;

  final int port;
  final AssetBundle _bundle;
  HttpServer? _server;

  Uri get url => Uri.parse('http://127.0.0.1:${_server!.port}/index.html');

  static const _types = {
    'html': 'text/html; charset=utf-8',
    'js': 'text/javascript; charset=utf-8',
    'css': 'text/css; charset=utf-8',
    'json': 'application/json',
    'png': 'image/png',
    'jpg': 'image/jpeg',
    'svg': 'image/svg+xml',
    'webp': 'image/webp',
    'mp3': 'audio/mpeg',
    'ogg': 'audio/ogg',
    'wasm': 'application/wasm',
  };

  static String contentTypeFor(String path) {
    final dot = path.lastIndexOf('.');
    final ext = dot < 0 ? '' : path.substring(dot + 1).toLowerCase();
    return _types[ext] ?? 'application/octet-stream';
  }

  /// İstek yolunu asset anahtarına çevirir; klasör dışına çıkmaya çalışan yolları reddeder.
  static String? assetKeyFor(String requestPath) {
    var p = Uri.decodeComponent(requestPath);
    if (p.isEmpty || p == '/') p = '/index.html';
    if (p.contains('..') || p.contains('\\')) return null;
    return 'assets/game$p';
  }

  Future<void> start() async {
    try {
      _server = await HttpServer.bind(InternetAddress.loopbackIPv4, port);
    } on SocketException {
      // Sabit port doluysa rastgele bir port kullan (kayıtlar bu oturumda geçici olur).
      _server = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
    }
    _server!.listen(_handle);
  }

  Future<void> _handle(HttpRequest req) async {
    final res = req.response;
    final key = assetKeyFor(req.uri.path);
    if (req.method != 'GET' || key == null) {
      res.statusCode = HttpStatus.notFound;
      await res.close();
      return;
    }
    try {
      final data = await _bundle.load(key);
      res.headers.set(HttpHeaders.contentTypeHeader, contentTypeFor(key));
      res.headers.set(HttpHeaders.cacheControlHeader, 'no-cache');
      res.add(data.buffer.asUint8List(data.offsetInBytes, data.lengthInBytes));
    } catch (_) {
      res.statusCode = HttpStatus.notFound;
    }
    await res.close();
  }

  Future<void> stop() async => _server?.close(force: true);
}
