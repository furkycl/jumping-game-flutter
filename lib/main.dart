import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'app_state.dart';
import 'screens/home_screen.dart';

const kAccent = Color(0xFFFF5A3C);
const kGold = Color(0xFFFFC83D);
const kSilver = Color(0xFFC9D3DE);
const kBronze = Color(0xFFD98A4E);
const kBg = Color(0xFF0B0F16);
const kCard = Color(0xFF151C28);
const kMuted = Color(0xFFA3B0C2);

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  SystemChrome.setSystemUIOverlayStyle(SystemUiOverlayStyle.light);
  final state = AppState();
  await state.load();
  runApp(KasabaApp(state: state));
}

/// Uygulama durumunu ağaca dağıtır (ek paket gerektirmez).
class AppScope extends InheritedNotifier<AppState> {
  const AppScope({super.key, required AppState state, required super.child}) : super(notifier: state);
  static AppState of(BuildContext context) => context.dependOnInheritedWidgetOfExactType<AppScope>()!.notifier!;
  static AppState read(BuildContext context) => context.getInheritedWidgetOfExactType<AppScope>()!.notifier!;
}

class KasabaApp extends StatelessWidget {
  final AppState state;
  const KasabaApp({super.key, required this.state});

  @override
  Widget build(BuildContext context) {
    final scheme = ColorScheme.fromSeed(seedColor: kAccent, brightness: Brightness.dark, surface: kCard);
    return AppScope(
      state: state,
      child: MaterialApp(
        title: 'Kasaba Parkuru',
        debugShowCheckedModeBanner: false,
        theme: ThemeData(
          useMaterial3: true,
          colorScheme: scheme,
          scaffoldBackgroundColor: kBg,
          filledButtonTheme: FilledButtonThemeData(
            style: FilledButton.styleFrom(
              backgroundColor: kAccent,
              foregroundColor: Colors.white,
              minimumSize: const Size(64, 52),
              textStyle: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800),
            ),
          ),
        ),
        home: const HomeScreen(),
      ),
    );
  }
}

Color medalColor(int m) => switch (m) { 0 => kGold, 1 => kSilver, 2 => kBronze, _ => Colors.transparent };
String medalName(int m) => switch (m) { 0 => 'Altın', 1 => 'Gümüş', 2 => 'Bronz', _ => 'Madalyasız' };
String fmtTime(double s) => s.toStringAsFixed(2).replaceAll('.', ',');
