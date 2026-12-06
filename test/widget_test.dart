import 'package:flutter_test/flutter_test.dart';
import 'package:kasaba_parkuru/app_state.dart';
import 'package:kasaba_parkuru/levels_meta.dart';

void main() {
  test('36 parkur ve madalya sıralaması tutarlı', () {
    expect(kLevels.length, 41);
    for (final l in kLevels) {
      expect(l.medals[0] < l.medals[1] && l.medals[1] < l.medals[2], isTrue);
    }
    expect(medalOf(0, kLevels[0].medals[0]), 0);
    expect(medalOf(0, 999), 3);
  });
}
